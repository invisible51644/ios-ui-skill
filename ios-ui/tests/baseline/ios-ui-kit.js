/*
 * iOS UI Skill v3.1.0-rc.1 Reusable Interaction Kit (ios-ui-kit.js)
 * MIT License — Zero external dependencies.
 * Extracted from verified v3.1.0 reference implementation.
 */
(function (global) {
  "use strict";

  var TactileRegistry = new WeakMap();

  function isReducedMotionActive() {
    var attr = document.documentElement.getAttribute("data-reduced-motion");
    if (attr === "true") return true;
    return Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  /**
   * Dual-layer tactile press & morph controller.
   * Requires .tactile-halo (optical material backing) and .tactile-fg (foreground icon/label) children.
   * Supports pointer/keyboard activation, 8px slide-out cancel, interruptible timers, and reduced-motion.
   */
  function setupTactileButton(btn, onConfirm) {
    if (!btn || TactileRegistry.has(btn)) return null;
    var halo = btn.querySelector(".tactile-halo");
    var fg = btn.querySelector(".tactile-fg");
    if (!halo || !fg) return null;

    var ctrl = { phase: "idle", fadeTimer: 0, idleTimer: 0, activePointerId: null };
    TactileRegistry.set(btn, ctrl);

    function setPhase(p) {
      ctrl.phase = p;
      btn.setAttribute("data-press-phase", p);
    }

    function clearTimers() {
      clearTimeout(ctrl.fadeTimer);
      clearTimeout(ctrl.idleTimer);
    }

    function pressDown() {
      clearTimers();
      if (isReducedMotionActive()) {
        setPhase("pressed");
        halo.style.transition = "opacity 120ms ease";
        halo.style.transform = "scale(1)";
        halo.style.opacity = "0.85";
        return;
      }
      setPhase("pressed");
      halo.style.transition = "transform 170ms cubic-bezier(0.22, 1, 0.36, 1), opacity 140ms ease";
      halo.style.transform = "scale(1.08)";
      halo.style.opacity = "1";

      fg.style.transition = "transform 150ms cubic-bezier(0.25, 0.46, 0.45, 0.94)";
      fg.style.transform = "scale(0.76)";
    }

    function cancelPress() {
      clearTimers();
      ctrl.activePointerId = null;
      setPhase("idle");
      fg.style.transition = "transform 220ms cubic-bezier(0.25, 0.46, 0.45, 0.94)";
      fg.style.transform = "scale(1)";
      halo.style.transition = "transform 240ms ease-out, opacity 220ms ease-out";
      halo.style.transform = "scale(1.14)";
      halo.style.opacity = "0";
    }

    function releaseConfirm(ev) {
      clearTimers();
      ctrl.activePointerId = null;
      var confirmFn = typeof onConfirm === "function" ? onConfirm : function () {};

      if (isReducedMotionActive()) {
        setPhase("morphing");
        confirmFn(ev);
        halo.style.opacity = "0";
        fg.style.transform = "scale(1)";
        ctrl.idleTimer = setTimeout(function () { setPhase("idle"); }, 120);
        return;
      }

      /* 1. Morph foreground while compressed at 0.76 */
      setPhase("morphing");
      fg.style.transition = "none";
      fg.style.transform = "scale(0.76)";
      confirmFn(ev);

      /* 2. Spring foreground back on double-rAF */
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          fg.style.transition = "transform 340ms cubic-bezier(0.32, 1.32, 0.58, 1)";
          fg.style.transform = "scale(1)";
        });
      });

      /* 3. Independently and more slowly dissolve optical halo */
      ctrl.fadeTimer = setTimeout(function () {
        setPhase("fading");
        halo.style.transition = "transform 440ms ease-out, opacity 440ms ease-out";
        halo.style.transform = "scale(1.18)";
        halo.style.opacity = "0";
      }, 55);

      ctrl.idleTimer = setTimeout(function () { setPhase("idle"); }, 500);
    }

    setPhase("idle");

    btn.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      ctrl.activePointerId = e.pointerId;
      pressDown();
    });

    btn.addEventListener("pointerup", function (e) {
      if (ctrl.activePointerId !== e.pointerId) return;
      var r = btn.getBoundingClientRect();
      var inside =
        e.clientX >= r.left - 8 && e.clientX <= r.right + 8 &&
        e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8;
      if (inside) releaseConfirm(e);
      else cancelPress();
    });

    btn.addEventListener("pointercancel", cancelPress);
    btn.addEventListener("pointerleave", function (e) {
      if (ctrl.activePointerId === e.pointerId && e.pointerType === "mouse") cancelPress();
    });

    btn.addEventListener("keydown", function (e) {
      if (e.key === " " || e.key === "Enter") {
        if (e.repeat) return;
        e.preventDefault();
        pressDown();
      }
    });

    btn.addEventListener("keyup", function (e) {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        releaseConfirm(e);
      }
    });

    return {
      destroy: function () {
        clearTimers();
        TactileRegistry.delete(btn);
      }
    };
  }

  /**
   * Continuous sliding-thumb segmented control (.segmented).
   * Updates --seg-idx and aria-selected on click or ArrowLeft/ArrowRight.
   */
  function initSegmentedControl(el, onChange) {
    if (!el) return null;
    var btns = Array.prototype.slice.call(el.querySelectorAll(".segmented__btn"));
    if (!btns.length) return null;
    el.style.setProperty("--seg-count", String(btns.length));

    function setIndex(idx, notify) {
      var clamped = Math.max(0, Math.min(btns.length - 1, idx));
      el.style.setProperty("--seg-idx", String(clamped));
      btns.forEach(function (b, i) {
        b.setAttribute("aria-selected", String(i === clamped));
      });
      if (notify && typeof onChange === "function") {
        onChange(btns[clamped].dataset.segValue || String(clamped), clamped, btns[clamped]);
      }
    }

    var initialIdx = btns.findIndex(function (b) { return b.getAttribute("aria-selected") === "true"; });
    setIndex(initialIdx >= 0 ? initialIdx : 0, false);

    el.addEventListener("click", function (e) {
      var target = e.target.closest(".segmented__btn");
      if (!target) return;
      var idx = btns.indexOf(target);
      if (idx >= 0) setIndex(idx, true);
    });

    el.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      var cur = btns.findIndex(function (b) { return b.getAttribute("aria-selected") === "true"; });
      var next = e.key === "ArrowRight" ? (cur + 1) % btns.length : (cur - 1 + btns.length) % btns.length;
      e.preventDefault();
      setIndex(next, true);
      btns[next].focus();
    });

    return { setIndex: setIndex };
  }

  /**
   * Sliding-indicator compact Tab Bar (.ios-tabbar).
   * Automatically upgrades .tab-btn elements containing .tactile-halo + .tactile-fg.
   */
  function initSlidingTabBar(navEl, onSelect) {
    if (!navEl) return null;
    var grid = navEl.querySelector(".ios-tabbar-grid");
    var indicator = navEl.querySelector(".tabbar-indicator");
    var btns = Array.prototype.slice.call(navEl.querySelectorAll(".tab-btn"));
    if (!btns.length) return null;
    if (grid) grid.style.setProperty("--tab-count", String(btns.length));

    function setTab(idx, notify) {
      var clamped = Math.max(0, Math.min(btns.length - 1, idx));
      if (indicator) indicator.style.setProperty("--tab-idx", String(clamped));
      btns.forEach(function (b, i) {
        b.setAttribute("aria-selected", String(i === clamped));
      });
      if (notify && typeof onSelect === "function") {
        onSelect(btns[clamped].dataset.nav || String(clamped), clamped, btns[clamped]);
      }
    }

    btns.forEach(function (btn, idx) {
      if (btn.querySelector(".tactile-halo") && btn.querySelector(".tactile-fg")) {
        setupTactileButton(btn, function () { setTab(idx, true); });
      } else {
        btn.addEventListener("click", function () { setTab(idx, true); });
      }
    });

    var activeIdx = btns.findIndex(function (b) { return b.getAttribute("aria-selected") === "true"; });
    setTab(activeIdx >= 0 ? activeIdx : 0, false);

    return { setTab: setTab };
  }

  /**
   * 7-Day Shared-Capsule Week Calendar (Gestalt Common Region + Continuous Sliding Thumb).
   * Options: { weekdayLabels, weeks, weekIdx, selectedKey, todayKey, hasData, onSelectDay, onStepWeek, onToday, labels }
   */
  function createWeekCalendar(container, options) {
    if (!container) return null;
    var opts = options || {};
    var WDS = opts.weekdayLabels || ["一", "二", "三", "四", "五", "六", "日"];
    var labels = Object.assign({
      today: "回到今日",
      prevWeek: "上一周",
      nextWeek: "下一周",
      groupLabel: "选择日期",
      noDataSuffix: "（暂无数据）",
      prevIconHtml: "&#8249;",
      nextIconHtml: "&#8250;"
    }, opts.labels || {});

    var state = {
      weeks: opts.weeks || [],
      weekIdx: opts.weekIdx || 0,
      selectedKey: opts.selectedKey || "",
      todayKey: opts.todayKey || "",
      todayWeekIdx: typeof opts.todayWeekIdx === "number" ? opts.todayWeekIdx : (opts.weekIdx || 0)
    };

    container.innerHTML =
      '<div class="week-cal__head">' +
        '<span class="week-cal__range"></span>' +
        '<div class="week-cal__nav">' +
          '<button type="button" class="week-cal__today-btn is-hidden">' + labels.today + '</button>' +
          '<button type="button" class="week-cal__step" data-cal-step="-1" aria-label="' + labels.prevWeek + '">' + labels.prevIconHtml + '</button>' +
          '<button type="button" class="week-cal__step" data-cal-step="1" aria-label="' + labels.nextWeek + '">' + labels.nextIconHtml + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="week-cal__capsule" role="group" aria-label="' + labels.groupLabel + '">' +
        '<div class="week-cal__rail">' +
          '<div class="week-cal__thumb-slot" aria-hidden="true"><div class="week-cal__thumb"></div></div>' +
          WDS.map(function (wd, i) {
            return '<button type="button" class="week-cal__day" data-cal-col="' + i + '" aria-pressed="false">' +
              '<span class="week-cal__wd">' + wd + '</span>' +
              '<span class="week-cal__num num-tabular"></span>' +
              '<span class="week-cal__dot" aria-hidden="true"></span>' +
            '</button>';
          }).join("") +
        '</div>' +
      '</div>';

    var rangeEl = container.querySelector(".week-cal__range");
    var todayBtn = container.querySelector(".week-cal__today-btn");
    var prevBtn = container.querySelector('[data-cal-step="-1"]');
    var nextBtn = container.querySelector('[data-cal-step="1"]');
    var rail = container.querySelector(".week-cal__rail");
    var thumbSlot = container.querySelector(".week-cal__thumb-slot");
    var dayBtns = container.querySelectorAll(".week-cal__day");

    function update(patch) {
      if (patch) Object.assign(state, patch);
      var week = state.weeks[state.weekIdx];
      if (!week) return;

      rangeEl.textContent = week.label || "";
      prevBtn.disabled = state.weekIdx <= 0;
      nextBtn.disabled = state.weekIdx >= state.weeks.length - 1;
      todayBtn.classList.toggle("is-hidden", state.selectedKey === state.todayKey && state.weekIdx === state.todayWeekIdx);

      var activeCol = week.days.findIndex(function (d) { return d.key === state.selectedKey; });
      if (activeCol === -1) {
        thumbSlot.style.opacity = "0";
      } else {
        thumbSlot.style.opacity = "1";
        rail.style.setProperty("--day-col", String(activeCol));
      }

      var hasDataFn = typeof opts.hasData === "function" ? opts.hasData : function () { return true; };
      week.days.forEach(function (d, i) {
        var btn = dayBtns[i];
        if (!btn) return;
        var has = Boolean(hasDataFn(d.key, d));
        btn.dataset.dayKey = d.key;
        btn.setAttribute("aria-label", (d.label || d.num) + (has ? "" : labels.noDataSuffix));
        btn.setAttribute("aria-pressed", String(d.key === state.selectedKey));
        btn.classList.toggle("is-today", Boolean(d.isToday || d.key === state.todayKey));
        btn.classList.toggle("is-future", Boolean(d.future));
        btn.classList.toggle("has-data", has);
        btn.querySelector(".week-cal__num").textContent = d.num;
      });
    }

    dayBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.dataset.dayKey;
        if (!key) return;
        state.selectedKey = key;
        update();
        if (typeof opts.onSelectDay === "function") opts.onSelectDay(key, state.weekIdx);
      });
    });

    prevBtn.addEventListener("click", function () {
      if (state.weekIdx <= 0) return;
      state.weekIdx -= 1;
      update();
      if (typeof opts.onStepWeek === "function") opts.onStepWeek(state.weekIdx, -1);
    });

    nextBtn.addEventListener("click", function () {
      if (state.weekIdx >= state.weeks.length - 1) return;
      state.weekIdx += 1;
      update();
      if (typeof opts.onStepWeek === "function") opts.onStepWeek(state.weekIdx, 1);
    });

    todayBtn.addEventListener("click", function () {
      state.weekIdx = state.todayWeekIdx;
      state.selectedKey = state.todayKey;
      update();
      if (typeof opts.onToday === "function") opts.onToday(state.todayKey, state.todayWeekIdx);
    });

    update();
    return { update: update };
  }

  /**
   * Synchronizes Large Title collapse, scroll-edge state, dynamic bottom floating height,
   * and iOS Safari visualViewport keyboard offset.
   */
  function initChromeObservers(config) {
    var cfg = config || {};
    var sentinel = typeof cfg.titleSentinel === "string"
      ? document.querySelector(cfg.titleSentinel)
      : cfg.titleSentinel;
    if (sentinel && typeof IntersectionObserver === "function") {
      new IntersectionObserver(function (entries) {
        document.body.classList.toggle("is-title-collapsed", !entries[0].isIntersecting);
      }, { threshold: 0 }).observe(sentinel);
    }

    var onScroll = function () {
      document.body.classList.toggle("is-scrolled", global.scrollY > (cfg.scrollThreshold || 8));
    };
    global.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    var dock = document.querySelector(cfg.dockSelector || ".js-bottom-floating");
    if (dock && typeof ResizeObserver === "function") {
      var syncReserve = function () {
        var rect = dock.getBoundingClientRect();
        if (rect.height > 0) {
          var occupied = Math.ceil(global.innerHeight - rect.top);
          document.documentElement.style.setProperty(
            "--floating-bottom-h",
            Math.max(rect.height + 16, occupied) + "px"
          );
        }
      };
      new ResizeObserver(syncReserve).observe(dock);
      global.addEventListener("resize", function () {
        syncReserve();
        if (typeof cfg.onRebuildGlass === "function") cfg.onRebuildGlass();
      }, { passive: true });
      syncReserve();
    }

    if (global.visualViewport) {
      var syncKb = function () {
        var vv = global.visualViewport;
        var kb = Math.max(0, global.innerHeight - vv.height - vv.offsetTop);
        document.documentElement.style.setProperty("--kb-offset", kb + "px");
      };
      global.visualViewport.addEventListener("resize", syncKb, { passive: true });
      global.visualViewport.addEventListener("scroll", syncKb, { passive: true });
    }
  }

  /**
   * Zero-CDN inline MIT/ISC SVG icon registry helper.
   * Usage: const icons = IOSUIKit.createIconRegistry(PHOSPHOR_PATHS); icons.hydrate();
   */
  function createIconRegistry(pathsMap, viewBox) {
    var paths = pathsMap || {};
    var vb = viewBox || "0 0 256 256";
    return {
      iconSVG: function (name, size, extraStyle) {
        var sz = size || 18;
        var d = paths[name] || "";
        return '<svg width="' + sz + '" height="' + sz + '" viewBox="' + vb + '" fill="currentColor"' +
          (extraStyle ? ' style="' + extraStyle + '"' : "") + ' aria-hidden="true">' + d + "</svg>";
      },
      hydrate: function (root) {
        (root || document).querySelectorAll("svg[data-icon]").forEach(function (svg) {
          var d = paths[svg.dataset.icon];
          if (d) svg.innerHTML = d;
        });
      }
    };
  }

  global.IOSUIKit = {
    isReducedMotionActive: isReducedMotionActive,
    setupTactileButton: setupTactileButton,
    initSegmentedControl: initSegmentedControl,
    initSlidingTabBar: initSlidingTabBar,
    createWeekCalendar: createWeekCalendar,
    initChromeObservers: initChromeObservers,
    createIconRegistry: createIconRegistry
  };
})(window);
