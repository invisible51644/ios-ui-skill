/*
 * iOS UI Skill v3.2.0-candidate — Universal Press Feedback (ios-press-feedback.js)
 * MIT License — Zero external dependencies.
 *
 * Extends window.IOSUIKit (load after ios-ui-kit.js) with:
 *   setupPressable(el, options)   — differentiated press state for rows, buttons,
 *                                   segmented items, week-calendar days and tabs.
 *   setupGlassPress(lens, opts)   — physical deformation of a Liquid Glass container
 *                                   itself (geometry-driven refraction refresh),
 *                                   or local-only activation for multi-tab bars.
 *   initPressFeedback(root)       — idempotent auto-binding for known selectors.
 *
 * Design contract:
 * - Content-layer controls (rows, buttons, segmented, calendar) change fill or
 *   brightness only. They never scale as a whole and never glassify.
 * - Press state is entered synchronously on pointerdown, held for as long as the
 *   pointer stays down, and released on pointerup / pointercancel / slide-out /
 *   scroll takeover / window blur. No stuck states, no double business triggers.
 * - The transient press fill is distinct from persistent selection: selection
 *   (aria-selected / aria-pressed / .is-selected) only changes on commit.
 */
(function (global) {
  "use strict";

  var pressRegistry = new WeakMap();
  var glassRegistry = new WeakMap();

  function reducedMotionActive() {
    var attr = document.documentElement.getAttribute("data-reduced-motion");
    if (attr === "true") return true;
    return Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function isDisabled(el) {
    return Boolean(el.disabled) || el.getAttribute("aria-disabled") === "true";
  }

  /* Small spring integrator shared by the glass deformation controller.
     Semi-implicit Euler with fixed substeps; returns true once settled. */
  function createSpring(options) {
    var opts = options || {};
    var spring = {
      value: opts.value || 0,
      velocity: 0,
      target: opts.value || 0,
      stiffness: opts.stiffness || 320,
      damping: opts.damping || 26,
      setTarget: function (t, stiffness, damping) {
        spring.target = t;
        if (stiffness) spring.stiffness = stiffness;
        if (damping) spring.damping = damping;
      },
      snap: function (v) {
        spring.value = v;
        spring.velocity = 0;
        spring.target = v;
      },
      step: function (dt) {
        var remaining = Math.min(dt, 0.1);
        var h = 1 / 240;
        while (remaining > 0) {
          var step = Math.min(h, remaining);
          var accel = spring.stiffness * (spring.target - spring.value) - spring.damping * spring.velocity;
          spring.velocity += accel * step;
          spring.value += spring.velocity * step;
          remaining -= step;
        }
        if (Math.abs(spring.value - spring.target) < 0.0015 && Math.abs(spring.velocity) < 0.02) {
          spring.value = spring.target;
          spring.velocity = 0;
          return true;
        }
        return false;
      }
    };
    return spring;
  }

  /**
   * Universal press-state manager for one interactive element.
   *
   * options:
   *   pressedClass        class toggled while pressed (default "is-pressed")
   *   cancelDistance      px of slack around the element before slide-out cancels
   *   scrollCancelDistance vertical px that marks a touch as scroll intent
   *   onPressStart(ev)    fired synchronously when the press visual engages
   *   onCommit(ev)        fired once for a committed press. When provided, the
   *                       native click is suppressed so business logic cannot
   *                       double-fire. When omitted, the manager is visual-only
   *                       and the native click flows (except after a cancel).
   *   onPressEnd(commit, ev)
   */
  function setupPressable(el, options) {
    if (!el) return null;
    if (pressRegistry.has(el)) return pressRegistry.get(el);
    var opts = options || {};
    var pressedClass = opts.pressedClass || "is-pressed";
    var slop = typeof opts.cancelDistance === "number" ? opts.cancelDistance : 10;
    var scrollDist = typeof opts.scrollCancelDistance === "number" ? opts.scrollCancelDistance : 8;

    var pointerId = null;
    var startX = 0;
    var startY = 0;
    var slideCancelled = false;
    var scrollCancelled = false;
    var suppressClick = false;
    var keyboardKey = null;
    var keyTimer = 0;

    function setPressed(on) {
      el.classList.toggle(pressedClass, on);
      if (on) el.setAttribute("data-pressing", "true");
      else el.removeAttribute("data-pressing");
    }

    function inside(x, y, pad) {
      var r = el.getBoundingClientRect();
      return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
    }

    var suppressTimer = 0;
    function armSuppressClick() {
      /* A cancelled release outside the element may never produce a click
         on this element; expire the suppression so it cannot eat the next
         legitimate click. */
      suppressClick = true;
      clearTimeout(suppressTimer);
      suppressTimer = setTimeout(function () { suppressClick = false; }, 350);
    }

    function endPress(commit, ev) {
      if (pointerId === null && !keyboardKey) return;
      pointerId = null;
      keyboardKey = null;
      clearTimeout(keyTimer);
      setPressed(false);
      if (commit && typeof opts.onCommit === "function") {
        armSuppressClick();
        opts.onCommit(ev);
      } else if (!commit) {
        armSuppressClick();
      }
      if (typeof opts.onPressEnd === "function") opts.onPressEnd(commit, ev);
    }

    function onClickCapture(e) {
      if (!suppressClick) return;
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    }

    function onPointerDown(e) {
      if (pointerId !== null || keyboardKey) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (isDisabled(el)) return;
      suppressClick = false;
      clearTimeout(suppressTimer);
      pointerId = e.pointerId;
      slideCancelled = false;
      scrollCancelled = false;
      startX = e.clientX;
      startY = e.clientY;
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointers */ }
      setPressed(true);
      if (typeof opts.onPressStart === "function") opts.onPressStart(e);
    }

    function onPointerMove(e) {
      if (e.pointerId !== pointerId || scrollCancelled) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      var touchLike = e.pointerType !== "mouse";
      if (touchLike && Math.abs(dy) > scrollDist && Math.abs(dy) > Math.abs(dx) * 1.2) {
        /* Vertical scroll intent: terminal cancel, matching native highlight loss. */
        scrollCancelled = true;
        setPressed(false);
        return;
      }
      if (!inside(e.clientX, e.clientY, slop)) {
        if (!slideCancelled) {
          slideCancelled = true;
          setPressed(false);
        }
      } else if (slideCancelled) {
        slideCancelled = false;
        setPressed(true);
      }
    }

    function onPointerUp(e) {
      if (e.pointerId !== pointerId) return;
      var commit = !scrollCancelled && !slideCancelled && inside(e.clientX, e.clientY, slop);
      try { el.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
      endPress(commit, e);
    }

    function onPointerCancel(e) {
      if (pointerId !== null && e.pointerId !== pointerId) return;
      endPress(false, e);
    }

    function onScroll() {
      if (pointerId !== null) {
        scrollCancelled = true;
        endPress(false, null);
      }
    }

    function onBlur() {
      if (pointerId !== null || keyboardKey) endPress(false, null);
    }

    function onKeyDown(e) {
      if (isDisabled(el)) return;
      var isSpace = e.key === " " || e.key === "Spacebar";
      var isEnter = e.key === "Enter";
      if (!isSpace && !isEnter) return;
      if (e.repeat) return;
      if (isSpace) e.preventDefault();
      keyboardKey = isSpace ? "space" : "enter";
      setPressed(true);
      if (typeof opts.onPressStart === "function") opts.onPressStart(e);
      if (isEnter) {
        /* Native button activation fires on Enter keydown; commit now and let
           the visual linger briefly so the press is perceptible. */
        var commitNow = typeof opts.onCommit === "function";
        if (commitNow) {
          armSuppressClick();
          opts.onCommit(e);
        }
        if (typeof opts.onPressEnd === "function") opts.onPressEnd(true, e);
        clearTimeout(keyTimer);
        keyTimer = setTimeout(function () {
          keyboardKey = null;
          setPressed(false);
        }, reducedMotionActive() ? 90 : 140);
      }
    }

    function onKeyUp(e) {
      var isSpace = e.key === " " || e.key === "Spacebar";
      if (!isSpace || keyboardKey !== "space") return;
      e.preventDefault();
      var commit = document.activeElement === el;
      endPress(commit, e);
    }

    el.addEventListener("click", onClickCapture, true);
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerCancel);
    el.addEventListener("lostpointercapture", onPointerCancel);
    el.addEventListener("keydown", onKeyDown);
    el.addEventListener("keyup", onKeyUp);
    global.addEventListener("scroll", onScroll, { capture: true, passive: true });
    global.addEventListener("blur", onBlur);

    var controller = {
      get pressed() { return el.classList.contains(pressedClass); },
      cancel: function () { endPress(false, null); },
      destroy: function () {
        endPress(false, null);
        el.removeEventListener("click", onClickCapture, true);
        el.removeEventListener("pointerdown", onPointerDown);
        el.removeEventListener("pointermove", onPointerMove);
        el.removeEventListener("pointerup", onPointerUp);
        el.removeEventListener("pointercancel", onPointerCancel);
        el.removeEventListener("lostpointercapture", onPointerCancel);
        el.removeEventListener("keydown", onKeyDown);
        el.removeEventListener("keyup", onKeyUp);
        global.removeEventListener("scroll", onScroll, { capture: true });
        global.removeEventListener("blur", onBlur);
        pressRegistry.delete(el);
      }
    };
    pressRegistry.set(el, controller);
    return controller;
  }

  /**
   * Physical press deformation for a standalone Liquid Glass container
   * (orb, short capsule, floating player, island).
   *
   * The container itself expands and brightens from the inside while held.
   * Expansion animates the real layout size, so the shared shape geometry,
   * edge highlights and WebGL refraction are recomputed every frame — the
   * glass is never a scaled static bitmap. Foreground motion stays with the
   * existing dual-layer tactile controller, whose timing differs on purpose.
   *
   * options:
   *   button     press target (default: first <button> inside the lens)
   *   local      true for multi-tab bars: no container deformation, each tab
   *              gets a local press activation instead
   *   expandX / expandY   fractional growth at full press (defaults by shape)
   *   glow       interior brightening strength 0..1 (default 0.38)
   */
  function setupGlassPress(lens, options) {
    if (!lens) return null;
    if (glassRegistry.has(lens)) return glassRegistry.get(lens);
    var opts = options || {};

    if (opts.local) {
      var tabs = Array.prototype.slice.call(lens.querySelectorAll(opts.localSelector || ".tab-btn"));
      var tabCtrls = tabs.map(function (tab) { return setupPressable(tab, opts.pressable || {}); });
      var localCtrl = {
        local: true,
        destroy: function () {
          tabCtrls.forEach(function (c) { if (c) c.destroy(); });
          glassRegistry.delete(lens);
        }
      };
      glassRegistry.set(lens, localCtrl);
      return localCtrl;
    }

    var button = opts.button || lens.querySelector("button") || lens;
    var rect = lens.getBoundingClientRect();
    var baseW = rect.width;
    var baseH = rect.height;
    var isCircle = opts.shape === "circle" || lens.classList.contains("lg-lens--circle") || Math.abs(baseW - baseH) < 1;
    var expandX = typeof opts.expandX === "number" ? opts.expandX : (isCircle ? 0.075 : 0.05);
    var expandY = typeof opts.expandY === "number" ? opts.expandY : (isCircle ? 0.075 : 0.09);
    var glowStrength = typeof opts.glow === "number" ? opts.glow : 0.38;

    /* A fixed-size shell keeps surrounding layout stable while the lens
       itself changes size around its own center. */
    var shell = null;
    if (opts.shell !== false && lens.parentNode) {
      shell = document.createElement("div");
      shell.className = "glass-press-shell";
      shell.style.width = baseW + "px";
      shell.style.height = baseH + "px";
      lens.parentNode.insertBefore(shell, lens);
      shell.appendChild(lens);
      lens.classList.add("glass-press-lens");
    }

    var glow = lens.querySelector(".glass-press-glow");
    if (!glow) {
      glow = document.createElement("span");
      glow.className = "glass-press-glow";
      glow.setAttribute("aria-hidden", "true");
      lens.appendChild(glow);
    }

    var spring = createSpring({ stiffness: 560, damping: 34 });
    var rafId = 0;
    var lastT = 0;
    var destroyed = false;

    function apply() {
      var e = spring.value;
      var reduced = reducedMotionActive();
      if (!reduced) {
        lens.style.width = (baseW * (1 + expandX * e)).toFixed(2) + "px";
        lens.style.height = (baseH * (1 + expandY * e)).toFixed(2) + "px";
      }
      glow.style.opacity = (glowStrength * Math.max(0, Math.min(1, e))).toFixed(3);
      lens.style.setProperty("--glass-press", e.toFixed(3));
      lens.setAttribute("data-glass-press", e > 0.02 ? "active" : "idle");
    }

    function frame(t) {
      rafId = 0;
      if (destroyed) return;
      var dt = lastT ? (t - lastT) / 1000 : 1 / 60;
      lastT = t;
      var settled = spring.step(dt);
      apply();
      if (!settled) rafId = requestAnimationFrame(frame);
      else lastT = 0;
    }

    function kick() {
      if (!rafId && !destroyed) rafId = requestAnimationFrame(frame);
    }

    var pressable = setupPressable(button, {
      onPressStart: function () {
        spring.setTarget(1, 560, 34);
        kick();
      },
      onPressEnd: function () {
        /* Softer, slightly underdamped release: the contour overshoots a
           touch past rest while the interior glow fades on its own curve. */
        spring.setTarget(0, 300, 19);
        kick();
      }
    });

    apply();

    var controller = {
      get expand() { return spring.value; },
      shell: shell,
      destroy: function () {
        destroyed = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (pressable) pressable.destroy();
        lens.style.width = "";
        lens.style.height = "";
        lens.style.removeProperty("--glass-press");
        lens.removeAttribute("data-glass-press");
        if (glow && glow.parentNode === lens) lens.removeChild(glow);
        if (shell && shell.parentNode) {
          shell.parentNode.insertBefore(lens, shell);
          shell.parentNode.removeChild(shell);
          lens.classList.remove("glass-press-lens");
        }
        glassRegistry.delete(lens);
      }
    };
    glassRegistry.set(lens, controller);
    return controller;
  }

  /**
   * Idempotent auto-binding for the standard interactive selectors.
   * Glass containers opt in with [data-glass-press]; multi-tab bars add
   * [data-glass-press-local] to keep activation local to the touched tab.
   */
  function initPressFeedback(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll(
      ".ios-row--clickable, .ios-btn, .segmented__btn, .week-cal__day, .week-cal__step, .week-cal__today-btn, .tab-btn, .sidebar-nav-btn, .ios-chip, [data-pressable]"
    ).forEach(function (el) { setupPressable(el); });
    scope.querySelectorAll("[data-glass-press]").forEach(function (el) {
      setupGlassPress(el, { local: el.hasAttribute("data-glass-press-local") });
    });
  }

  global.IOSPressFeedback = {
    setupPressable: setupPressable,
    setupGlassPress: setupGlassPress,
    initPressFeedback: initPressFeedback,
    createSpring: createSpring,
    reducedMotionActive: reducedMotionActive
  };

  if (global.IOSUIKit) {
    global.IOSUIKit.setupPressable = setupPressable;
    global.IOSUIKit.setupGlassPress = setupGlassPress;
    global.IOSUIKit.initPressFeedback = initPressFeedback;
  }
})(window);
