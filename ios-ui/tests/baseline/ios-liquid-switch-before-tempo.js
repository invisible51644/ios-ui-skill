/*
 * iOS UI Skill v3.2.0-candidate — Liquid Glass Elastic Switch (ios-liquid-switch.js)
 * MIT License — Zero external dependencies.
 *
 * IOSUIKit.setupLiquidSwitch(el, options) upgrades a
 * <button class="ios-switch" role="switch" aria-checked="..."> into a
 * continuous-state liquid glass switch:
 *
 *   Idle      white solid knob, green/gray track
 *   Pressed   knob expands into a larger transparent glass capsule
 *   Dragging  glass follows the pointer 1:1 (Pointer Events + capture),
 *             track color and refraction track the real position
 *   Settling  spring physics with velocity-aware target choice, light
 *             overshoot and velocity squash
 *   Restoring glass contracts back into the white solid knob
 *   Cancelled gesture cancel returns to the pre-gesture boolean
 *
 * The business layer only ever sees true/false (aria-checked + change event).
 * The render layer keeps continuous position, velocity, morph and material
 * state, and every animation is interruptible (re-grab mid-flight works).
 * A plain tap always presents the full glass morph, even on a fast release.
 *
 * The glass capsule reuses IOSShapes geometry (pill) and the IOSLiquidGlass
 * WebGL engine, inheriting its small-size highlight policy. Load order:
 * ios-shapes.js, liquid-glass.js, ios-ui-kit.js, then this file.
 * Without WebGL the capsule degrades to the engine's CSS fallback; with
 * prefers-reduced-transparency it degrades to a growing solid knob.
 */
(function (global) {
  "use strict";

  var registry = new WeakMap();
  var counter = 0;

  function reducedMotionActive() {
    var attr = document.documentElement.getAttribute("data-reduced-motion");
    if (attr === "true") return true;
    return Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function createSpring(stiffness, damping) {
    return {
      value: 0, velocity: 0, target: 0, stiffness: stiffness, damping: damping,
      posEps: 0.002, velEps: 0.02,
      step: function (dt) {
        var remaining = Math.min(dt, 0.1);
        var h = 1 / 240;
        while (remaining > 0) {
          var s = Math.min(h, remaining);
          var accel = this.stiffness * (this.target - this.value) - this.damping * this.velocity;
          this.velocity += accel * s;
          this.value += this.velocity * s;
          remaining -= s;
        }
        return Math.abs(this.value - this.target) < this.posEps && Math.abs(this.velocity) < this.velEps;
      }
    };
  }

  function parseColor(text) {
    if (!text) return null;
    var m = text.match(/rgba?\(([^)]+)\)/);
    if (m) {
      var p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return { r: p[0] || 0, g: p[1] || 0, b: p[2] || 0, a: p.length > 3 ? p[3] : 1 };
    }
    m = text.match(/color\(display-p3\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/);
    if (m) {
      return { r: Number(m[1]) * 255, g: Number(m[2]) * 255, b: Number(m[3]) * 255, a: m[4] ? Number(m[4]) : 1 };
    }
    return null;
  }

  function lerpColor(c1, c2, t) {
    var r = Math.round(c1.r + (c2.r - c1.r) * t);
    var g = Math.round(c1.g + (c2.g - c1.g) * t);
    var b = Math.round(c1.b + (c2.b - c1.b) * t);
    var a = c1.a + (c2.a - c1.a) * t;
    return "rgba(" + r + "," + g + "," + b + "," + a.toFixed(3) + ")";
  }

  function setupLiquidSwitch(el, options) {
    if (!el) return null;
    if (registry.has(el)) return registry.get(el);
    var opts = options || {};
    counter += 1;
    var uid = counter;

    var trackH = el.clientHeight || 31;
    var trackW = el.clientWidth || 51;
    var inset = 2;
    var knobSize = trackH - inset * 2;
    var travel = Math.max(0, trackW - knobSize - inset * 2);
    // Absolute visual envelope, shared by drag, spring and velocity stretch.
    var elasticLimit = clamp(opts.maxElasticOffset == null ? 4 : opts.maxElasticOffset, 0, 4);
    var overflowX = 10, overflowY = 6;
    function rubber(v) {
      if (!elasticLimit) return clamp(v, 0, travel);
      if(v<0)return -elasticLimit*(1-Math.exp(v/elasticLimit));
      if(v>travel)return travel+elasticLimit*(1-Math.exp(-(v-travel)/elasticLimit));
      return v;
    }
    function boundPosition() {
      x=clamp(x,-elasticLimit,travel+elasticLimit);
      if(xSpring){xSpring.value=clamp(xSpring.value,-elasticLimit,travel+elasticLimit);
        if((xSpring.value<=-elasticLimit&&xSpring.velocity<0)||(xSpring.value>=travel+elasticLimit&&xSpring.velocity>0))xSpring.velocity*=-0.2;}
    }
    var glassW = opts.glassWidth || Math.round(knobSize * 1.56);
    var glassH = opts.glassHeight || trackH + 6;

    /* ---- DOM: track (sampled by the glass), solid knob, glass capsule ---- */
    el.classList.add("ios-switch--liquid");
    el.setAttribute("data-liquid-switch", "true");
    el.style.touchAction = "none";

    var track = document.createElement("span");
    track.className = "ios-switch__track";
    track.setAttribute("aria-hidden", "true");
    el.insertBefore(track, el.firstChild);

    var knob = el.querySelector(".ios-switch__knob");
    if (!knob) {
      knob = document.createElement("span");
      knob.className = "ios-switch__knob";
      knob.setAttribute("aria-hidden", "true");
      el.appendChild(knob);
    }

    var glass = document.createElement("span");
    glass.className = "lg-lens ios-switch__glass";
    glass.id = "ios-switch-glass-" + uid;
    glass.setAttribute("aria-hidden", "true");
    glass.setAttribute("data-glass-ignore", "");
    var canvas = document.createElement("canvas");
    canvas.id = "ios-switch-glass-" + uid + "-cv";
    canvas.setAttribute("aria-hidden", "true");
    var glassContent = document.createElement("span");
    glassContent.className = "lg-content";
    glass.appendChild(canvas);
    glass.appendChild(glassContent);
    el.appendChild(glass);

    /* ---- State ---- */
    var value = el.getAttribute("aria-checked") === "true";
    var phase = "idle";
    var x = value ? travel : 0;
    var velocity = 0;
    var morphSpring = createSpring(680, 40);
    morphSpring.value = 0;
    var xSpring = createSpring(330, 23);
    xSpring.value = x;
    xSpring.target = x;
    xSpring.posEps = 0.35; /* px */
    xSpring.velEps = 14; /* px/s */
    var pointerId = null;
    var cancelledPointerId = null;
    var startClientX = 0,startClientY = 0,pointerInverse = null;
    var startX = 0;
    var dragged = false;
    var gestureStartValue = value;
    var gestureStartAt = 0;
    var pendingToggle = false;
    var kbActive = false;
    var lastHandledAt = 0;
    var samples = [];
    var rafId = 0;
    var lastT = 0;
    var destroyed = false;
    var material = "css";
    var shapeCtrl = null;
    var lastTrackColor = "";
    var opticalController = null;
    var lastRebuildNums = null;
    var lastMoveAt = 0;
    var frameParity = 0;

    function readColors() {
      var probe = document.createElement("span");
      probe.style.cssText = "position:absolute;width:0;height:0;visibility:hidden";
      el.appendChild(probe);
      probe.style.background = "var(--switch-off)";
      var off = parseColor(getComputedStyle(probe).backgroundColor) || { r: 120, g: 120, b: 128, a: 0.24 };
      probe.style.background = "var(--switch-on)";
      var on = parseColor(getComputedStyle(probe).backgroundColor) || { r: 52, g: 199, b: 89, a: 1 };
      el.removeChild(probe);
      return { off: off, on: on };
    }
    var colors = readColors();

    /* Give the capsule a real size before binding so shared geometry exists
       on the first optical frame. */
    glass.style.width = knobSize + "px";
    glass.style.height = knobSize + "px";
    glass.style.transform = "translate3d(" + (inset + x) + "px," + inset + "px,0)";

    /* ---- Glass engine mount (pill geometry + continuous optical branch) ---- */
    if (global.IOSShapes && global.IOSLiquidGlass) {
      shapeCtrl = global.IOSShapes.bind(glass, { kind: "pill" });
      opticalController = global.IOSLiquidGlass.mount(glass.id, canvas.id, "__SWITCH_DIAG_" + uid, null, "continuous", {
        role: "navigation", shapeController: shapeCtrl, localScene: global.IOSLiquidGlass.createLocalScene(el, [track, knob])
      });
      var diag = global["__SWITCH_DIAG_" + uid];
      material = diag && diag.mode === "webgl" ? "webgl"
        : diag && diag.mode === "reduced-transparency" ? "solid" : "css";
    }
    el.setAttribute("data-switch-material", material);
    if (material === "solid") glass.style.display = "none";

    function isDisabled() {
      return Boolean(el.disabled) || el.getAttribute("aria-disabled") === "true";
    }

    function setPhase(next) {
      phase = next;
      el.setAttribute("data-switch-phase", next);
    }

    function commitTo(nextValue) {
      if (nextValue === value) return;
      value = nextValue;
      el.setAttribute("aria-checked", String(value));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      if (typeof opts.onChange === "function") opts.onChange(value, controller);
    }

    function startSettle(targetValue, initialVelocity) {
      commitTo(targetValue);
      xSpring.target = targetValue ? travel : 0;
      xSpring.value = x;
      xSpring.velocity = clamp(initialVelocity || 0,-Math.max(600,travel*35),Math.max(600,travel*35));
      if (reducedMotionActive()) {
        xSpring.stiffness = 330;
        xSpring.damping = 38; /* overdamped: zero overshoot */
        xSpring.velocity = 0;
      } else {
        xSpring.stiffness = 330;
        xSpring.damping = 23;
      }
      morphSpring.target = 1;
      setPhase("settling");
      kick();
    }

    function releaseDecision() {
      if (!dragged) {
        /* Tap: guarantee the glass morph is actually presented before the
           knob travels, even when the finger left almost immediately. */
        if (morphSpring.value < 0.92) {
          pendingToggle = true;
          return;
        }
        var dir = gestureStartValue ? -1 : 1;
        startSettle(!gestureStartValue, dir * Math.max(140, travel * 2.2));
        return;
      }
      var targetValue;
      if (Math.abs(velocity) > 360) targetValue = velocity > 0;
      else targetValue = (x + velocity * 0.12) > travel / 2;
      startSettle(targetValue, velocity);
    }

    function cancelGesture() {
      pendingToggle = false;
      startSettle(gestureStartValue, velocity * 0.4);
    }

    /* ---- Rendering ---- */
    function render() {
      boundPosition();
      var morph = clamp(morphSpring.value, 0, 1.08);
      var morphVis = clamp(morph, 0, 1);
      var frac = travel > 0 ? clamp(x / travel, 0, 1) : (value ? 1 : 0);

      var trackNums = {
        r: colors.off.r + (colors.on.r - colors.off.r) * frac,
        g: colors.off.g + (colors.on.g - colors.off.g) * frac,
        b: colors.off.b + (colors.on.b - colors.off.b) * frac,
        a: colors.off.a + (colors.on.a - colors.off.a) * frac
      };
      var trackColor = "rgba(" + Math.round(trackNums.r) + "," + Math.round(trackNums.g) + "," + Math.round(trackNums.b) + "," + trackNums.a.toFixed(3) + ")";
      if (trackColor !== lastTrackColor) {
        track.style.backgroundColor = trackColor;
        lastTrackColor = trackColor;
      }

      var cx = inset + knobSize / 2 + x;
      if (material === "solid") {
        var kw = knobSize * (1 + 0.22 * morphVis);
        knob.style.width = kw.toFixed(2) + "px";
        knob.style.height = knobSize + "px";
        knob.style.transform = "translate3d(" + (cx - kw / 2).toFixed(2) + "px," + inset + "px,0)";
        knob.style.backgroundColor = "#FFFFFF";
        knob.style.opacity = "1";
      } else {
        var ks = knobSize * (1 - 0.10 * morphVis);
        knob.style.width = ks.toFixed(2) + "px";
        knob.style.height = ks.toFixed(2) + "px";
        knob.style.transform = "translate3d(" + (cx - ks / 2).toFixed(2) + "px," + ((trackH - ks) / 2).toFixed(2) + "px,0)";
        /* Fade through background alpha (not element opacity) so the scene
           rasterizer blends the knob away under the glass identically. */
        knob.style.backgroundColor = "rgba(255,255,255," + (1 - morphVis).toFixed(3) + ")";
        knob.style.boxShadow = "0 3px 8px rgba(0,0,0," + (0.16 * (1 - morphVis)).toFixed(3) + "), 0 1px 1px rgba(0,0,0," + (0.08 * (1 - morphVis)).toFixed(3) + ")";
        knob.style.opacity = "1";

        var stretch = clamp(Math.abs(velocity) * 0.00032, 0, 0.16);
        var gw = (knobSize + (glassW - knobSize) * morph) * (1 + stretch);
        var gh = (knobSize + (glassH - knobSize) * morph) * (1 - stretch * 0.55);
        gw=Math.min(gw,2*Math.min(cx+overflowX,trackW+overflowX-cx));
        gh=Math.min(gh,trackH+overflowY*2);
        glass.style.width = gw.toFixed(2) + "px";
        glass.style.height = gh.toFixed(2) + "px";
        glass.style.transform = "translate3d(" + (cx - gw / 2).toFixed(2) + "px," + ((trackH - gh) / 2).toFixed(2) + "px,0)";
        glass.style.visibility = morph > 0.01 ? "visible" : "hidden";
        glass.classList.toggle("is-glass-active", morph > 0.01);
        /* Shared geometry follows the size change through the shape
           binding's own ResizeObserver, which also notifies the optical
           engine; no duplicate per-frame geometry rebuild here. */
      }

      // After painting the real track and fading knob, refresh only their
      // local texture; neither geometry motion nor a drag rebuilds the page.
      var sourceKey=[trackColor,knob.style.backgroundColor,knob.style.transform,knob.style.width,knob.style.height].join('|');
      if(material==='webgl'&&opticalController&&sourceKey!==lastRebuildNums){
        lastRebuildNums=sourceKey;opticalController.invalidate();
      }
      el.style.setProperty("--sw-x", x.toFixed(2));
      el.style.setProperty("--sw-frac", frac.toFixed(3));
      el.style.setProperty("--sw-morph", morphVis.toFixed(3));
    }

    function frame(t) {
      rafId = 0;
      if (destroyed) return;
      var dt = lastT ? (t - lastT) / 1000 : 1 / 60;
      lastT = t;
      frameParity += 1;

      morphSpring.step(dt);
      if (pendingToggle && morphSpring.value >= 0.92) {
        pendingToggle = false;
        var dir = gestureStartValue ? -1 : 1;
        startSettle(!gestureStartValue, dir * Math.max(140, travel * 2.2));
      }

      if (phase === "settling") {
        var settled = xSpring.step(dt);
        x = xSpring.value;
        velocity = xSpring.velocity;
        if (settled) {
          x = xSpring.target;
          velocity = 0;
          morphSpring.target = 0;
          morphSpring.stiffness = 240;
          morphSpring.damping = 27;
          setPhase("restoring");
        }
      } else if (phase === "restoring") {
        if (morphSpring.value <= 0.02 && Math.abs(morphSpring.velocity) < 0.05) {
          morphSpring.value = 0;
          morphSpring.velocity = 0;
          setPhase("idle");
        }
      } else if (phase === "pressed" || phase === "dragging") {
        morphSpring.target = 1;
        morphSpring.stiffness = 680;
        morphSpring.damping = 40;
      }

      render();

      var active = phase !== "idle" || Math.abs(morphSpring.value - morphSpring.target) > 0.002;
      if (active) rafId = requestAnimationFrame(frame);
      else lastT = 0;
    }

    function kick() {
      if (!rafId && !destroyed) rafId = requestAnimationFrame(frame);
    }

    /* ---- Pointer gesture ---- */
    function beginGesture(clientX, evTime, clientY) {
      if (pendingToggle) {
        pendingToggle = false;
        commitTo(!gestureStartValue);
      }
      var tNow = typeof evTime === "number" ? evTime : performance.now();
      gestureStartValue = value;
      gestureStartAt = tNow;
      lastMoveAt = tNow;
      startClientX = clientX;startClientY=clientY||0;
      // Invert the accumulated 2D linear transform for pointer vectors.
      // Translation and scrolling cancel; canvas optics remain root-local.
      var matrix=new DOMMatrix();
      for(var node=el;node;node=node.parentElement){var tr=getComputedStyle(node).transform;
        if(tr!=='none')matrix=new DOMMatrix(tr).multiply(matrix);}
      pointerInverse=matrix.inverse();
      startX = x;
      dragged = false;
      velocity = velocity * 0.25; /* re-grab keeps a little continuity */
      samples = [{ t: tNow, x: x }];
      morphSpring.target = 1;
      morphSpring.stiffness = 680;
      morphSpring.damping = 40;
      setPhase("pressed");
      kick();
    }

    function onPointerDown(e) {
      if (pointerId !== null || kbActive) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (isDisabled()) return;
      cancelledPointerId = null;
      pointerId = e.pointerId;
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointers */ }
      beginGesture(e.clientX, e.timeStamp, e.clientY);
    }

    function onPointerMove(e) {
      if (e.pointerId !== pointerId) return;
      var evTime = typeof e.timeStamp === "number" ? e.timeStamp : performance.now();
      var dx=e.clientX-startClientX,dy=e.clientY-startClientY;
      var localDX=pointerInverse?pointerInverse.a*dx+pointerInverse.c*dy:dx;
      var raw = startX + localDX;
      if (Math.abs(e.clientX - startClientX) > 3) {
        dragged = true;
        if (phase === "pressed") setPhase("dragging");
      }
      x = rubber(raw);
      lastMoveAt = evTime;
      velocity = clamp(currentVelocity(evTime),-Math.max(600,travel*35),Math.max(600,travel*35));
      kick();
    }

    function currentVelocity(evTime) {
      /* Velocity decays with dwell time: samples older than the window do
         not count, so releasing after a mid-drag pause decides by position.
         Drop stationary leading samples from initial press-hold so a hold-then-
         flick still measures the actual motion velocity. */
      var now = typeof evTime === "number" ? evTime : performance.now();
      samples.push({ t: now, x: x });
      while (samples.length > 2 && now - samples[0].t > 100) samples.shift();
      while (samples.length > 2 && Math.abs(samples[1].x - samples[0].x) < 0.01) samples.shift();
      if (samples.length < 2) return 0;
      var first = samples[0];
      var dt = now - first.t;
      if (dt > 200) return 0;
      return ((x - first.x) / Math.max(1, dt)) * 1000;
    }

    function onPointerUp(e) {
      if (e.pointerId === cancelledPointerId) {
        cancelledPointerId = null;
        lastHandledAt = performance.now();
        return;
      }
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      var evTime = typeof e.timeStamp === "number" ? e.timeStamp : performance.now();
      if (evTime - lastMoveAt > 120) velocity = 0;
      lastHandledAt = performance.now();
      try { el.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
      releaseDecision();
    }

    function onPointerCancel(e) {
      /* lostpointercapture also fires after a normal pointerup; with no
         active gesture it must not cancel a pending tap morph. */
      if (pointerId === null || e.pointerId !== pointerId) return;
      cancelledPointerId = pointerId;
      pointerId = null;
      lastHandledAt = performance.now();
      if (phase === "pressed" || phase === "dragging") cancelGesture();
    }

    function onClickCapture(e) {
      e.preventDefault();
      e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      /* A click with no preceding handled gesture (assistive tech, scripted
         .click()) still toggles, with the full morph. */
      if (performance.now() - lastHandledAt > 350 && pointerId === null && !kbActive && !isDisabled()) {
        gestureStartValue = value;
        gestureStartAt = performance.now();
        dragged = false;
        velocity = 0;
        morphSpring.target = 1;
        setPhase("pressed");
        pendingToggle = true;
        kick();
      }
    }

    function onKeyDown(e) {
      if (isDisabled()) return;
      var isSpace = e.key === " " || e.key === "Spacebar";
      if (isSpace) {
        e.preventDefault();
        if (e.repeat || kbActive) return;
        kbActive = true;
        beginGesture(0);
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        if (e.repeat) return;
        gestureStartValue = value;
        gestureStartAt = performance.now();
        dragged = false;
        velocity = 0;
        morphSpring.target = 1;
        setPhase("pressed");
        pendingToggle = true;
        lastHandledAt = performance.now();
        kick();
        return;
      }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        gestureStartValue = value;
        gestureStartAt = performance.now();
        morphSpring.target = 1;
        setPhase("pressed");
        var targetValue = e.key === "ArrowRight";
        var dir = targetValue ? 1 : -1;
        pendingToggle = false;
        /* Show the morph first, then travel: reuse the tap guarantee. */
        var waitMorph = function () {
          if (morphSpring.value >= 0.85) startSettle(targetValue, dir * Math.max(120, travel * 1.8));
          else requestAnimationFrame(waitMorph);
        };
        kick();
        waitMorph();
      }
    }

    function onKeyUp(e) {
      var isSpace = e.key === " " || e.key === "Spacebar";
      if (!isSpace || !kbActive) return;
      e.preventDefault();
      kbActive = false;
      lastHandledAt = performance.now();
      if (document.activeElement === el) releaseDecision();
      else cancelGesture();
    }

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerCancel);
    el.addEventListener("lostpointercapture", onPointerCancel);
    el.addEventListener("click", onClickCapture, true);
    el.addEventListener("keydown", onKeyDown);
    el.addEventListener("keyup", onKeyUp);

    var themeObserver = null;
    if (typeof MutationObserver === "function") {
      themeObserver = new MutationObserver(function () {
        colors = readColors();
        lastTrackColor = "";lastRebuildNums=null;
        render();
      });
      themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    }

    setPhase("idle");
    render();

    var controller = {
      get value() { return value; },
      get state() {
        return { phase: phase, x: x, velocity: velocity, morph: clamp(morphSpring.value, 0, 1), value: value, material: material, travel:travel, elasticLimit:elasticLimit, bounds:{left:-overflowX,right:trackW+overflowX,top:-overflowY,bottom:trackH+overflowY} };
      },
      setChecked: function (next, setOpts) {
        var animate = !setOpts || setOpts.animate !== false;
        if (!animate) {
          commitTo(Boolean(next));
          x = value ? travel : 0;
          velocity = 0;
          pendingToggle = false;
          pointerId = null;
          kbActive = false;
          lastT = 0;
          xSpring.value = x;
          xSpring.target = x;
          xSpring.velocity = 0;
          morphSpring.value = 0;
          morphSpring.target = 0;
          morphSpring.velocity = 0;
          setPhase("idle");
          render();
          return;
        }
        gestureStartValue = value;
        gestureStartAt = performance.now();
        morphSpring.target = 1;
        setPhase("pressed");
        var targetValue = Boolean(next);
        var dir = targetValue ? 1 : -1;
        var waitMorph = function () {
          if (destroyed) return;
          if (morphSpring.value >= 0.85) startSettle(targetValue, dir * Math.max(120, travel * 1.8));
          else requestAnimationFrame(waitMorph);
        };
        kick();
        waitMorph();
      },
      toggle: function () { controller.setChecked(!value); },
      refreshColors: function () { colors = readColors(); lastTrackColor = ""; lastRebuildNums=null; render(); },
      destroy: function () {
        destroyed = true;
        if (rafId) cancelAnimationFrame(rafId);
        el.removeEventListener("pointerdown", onPointerDown);
        el.removeEventListener("pointermove", onPointerMove);
        el.removeEventListener("pointerup", onPointerUp);
        el.removeEventListener("pointercancel", onPointerCancel);
        el.removeEventListener("lostpointercapture", onPointerCancel);
        el.removeEventListener("click", onClickCapture, true);
        el.removeEventListener("keydown", onKeyDown);
        el.removeEventListener("keyup", onKeyUp);
        if (themeObserver) themeObserver.disconnect();
        if (opticalController) opticalController.destroy();
        if (shapeCtrl) shapeCtrl.destroy();
        if (glass.parentNode === el) el.removeChild(glass);
        if (track.parentNode === el) el.removeChild(track);
        knob.style.cssText = "";
        el.classList.remove("ios-switch--liquid");
        el.removeAttribute("data-liquid-switch");
        el.removeAttribute("data-switch-phase");
        el.removeAttribute("data-switch-material");
        el.style.removeProperty("--sw-x");
        el.style.removeProperty("--sw-frac");
        el.style.removeProperty("--sw-morph");
        registry.delete(el);
      }
    };
    registry.set(el, controller);
    return controller;
  }

  function initLiquidSwitches(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var controllers = [];
    scope.querySelectorAll(".ios-switch").forEach(function (el) {
      var c = setupLiquidSwitch(el);
      if (c) controllers.push(c);
    });
    return controllers;
  }

  global.IOSLiquidSwitch = {
    setupLiquidSwitch: setupLiquidSwitch,
    initLiquidSwitches: initLiquidSwitches
  };

  if (global.IOSUIKit) {
    global.IOSUIKit.setupLiquidSwitch = setupLiquidSwitch;
    global.IOSUIKit.initLiquidSwitches = initLiquidSwitches;
  }
})(window);
