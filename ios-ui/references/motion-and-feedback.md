# Physical-feel interaction motion, unified press feedback, and gestures (Motion & Feedback)

- **Load condition**: read when writing list/button press feedback, glass container press deformation, Liquid Glass switch motion, two-layer tactile shape switching, sliding indicator backing, page/overlay transitions, Pointer gestures, or Undo feedback.
- **Skip condition**: skip for purely static layout audits or when there is no interaction motion at all.

---

## 1. Unified press feedback (`ios-press-feedback.js`: `initPressFeedback` / `setupPressable`) `[DEFAULT]` + `[MUST]`

Load order: `ios-ui-kit.js` → `ios-press-feedback.js`. At initialization, after dynamic controls (such as the week calendar) finish rendering, call `IOSUIKit.initPressFeedback(root)` (idempotent, safe to call repeatedly).

- **Layered feedback contract** `[MUST]`:
  - **Content-layer controls** (`.ios-row--clickable`, `.ios-btn`, `.segmented__btn`, `.week-cal__day`, `.week-cal__step`, `.week-cal__today-btn`, `.tab-btn`, `.sidebar-nav-btn`, `.ios-chip`, `[data-pressable]`): a press changes only the background fill or brightness (`.is-pressed` / `data-pressing="true"`); **never scale the whole block, never glassify it**.
  - **Transient press and persistent selection are separate**: when the segmented control and week calendar press an unselected item, they show only a transient press fill; the selection backing (`--seg-idx` / `--day-col`) and `aria-selected` / `aria-pressed` change only on release and commit; pressing a selected item only slightly deepens the backing's brightness.
- **Gesture boundaries and no-stuck-state guarantee**:
  - `pointerdown` enters the pressed state synchronously and holds it until release;
  - when the pointer slides outside the element beyond `cancelDistance` (default `10px`), the press visuals cancel, and sliding back can re-enter;
  - when vertical touch displacement exceeds `scrollCancelDistance` (default `8px`, and predominantly vertical) or page scrolling is triggered, this press is permanently cancelled and the subsequent accidental `click` is suppressed;
  - `pointercancel`, `lostpointercapture`, and `window blur` all reset immediately, and rapid consecutive clicks each trigger the business action only once;
  - for per-element customization use `IOSUIKit.setupPressable(el, { onPressStart, onCommit, onPressEnd, cancelDistance, scrollCancelDistance })`: when `onCommit` is provided, the native `click` is automatically blocked to prevent double firing; when omitted, it is a pure visual enhancement.

---

## 2. Glass container press deformation (`IOSUIKit.setupGlassPress`) `[DEFAULT]` + `[MUST]`

Standalone floating Liquid Glass containers (round buttons, short capsules, floating islands) have press feedback completely different from content-layer controls: **the container itself physically expands on press and brightens from the inside out**, and refraction is recomputed against the real size in real time (never use `transform: scale()` to enlarge a static texture).

- **Integration method and initialization order**:
  - Mark standalone glass containers with `data-glass-press`; mark the multi-column bottom Tab Bar with `data-glass-press data-glass-press-local` (only the touched `.tab-btn` is activated locally, without expanding the whole tab bar).
  - Call `IOSUIKit.initPressFeedback()` or `IOSUIKit.setupGlassPress(lens, options)` **before** `IOSLiquidGlass.mount(...)`, so the fixed-size placeholder shell `.glass-press-shell` and the inner brightening layer `.glass-press-glow` are in place before the first frame mounts, and the surrounding layout does not jitter.
  - Supported parameters: `button` (the trigger target, defaulting to the first `<button>` in the container), `local` (local mode for multi-column bottom bars), `expandX / expandY` (default `0.075 / 0.075` for round buttons and `0.05 / 0.09` for capsules), `glow` (inner brightening strength, default `0.38`).
- **Physics curve**: a press uses a high-stiffness spring (`stiffness: 560, damping: 34`) to expand quickly and hold; on release it switches to a slightly underdamped spring (`stiffness: 300, damping: 19`) for an elastic rebound. When `prefers-reduced-motion: reduce` or `data-reduced-motion="true"` is enabled, size expansion is skipped and only restrained inner brightening remains.
- **Coordination with the two-layer tactile foreground**: glass container deformation is handled by `setupGlassPress`; the shrink and shape replacement of the icon/foreground inside the container can still be driven independently at the same time by `IOSUIKit.setupTactileButton`, producing a hierarchy difference where the container expands outward and the foreground contracts inward.

---

## 3. Liquid Glass spring switch motion (`ios-liquid-switch.js`) `[DEFAULT]`

Load order: `ios-shapes.js` → `liquid-glass.js` → `ios-ui-kit.js` → `ios-liquid-switch.js`; call `IOSUIKit.setupLiquidSwitch(el, options)` or `IOSUIKit.initLiquidSwitches(root)`.

- **Press-and-hold / drag sequence**: at rest a solid white circular knob → on press it expands into a transparent WebGL glass capsule taller than the track (`IOSShapes` `pill` + `IOSLiquidGlass` `continuous`) → 1:1 dragging and continuous track color blending → on release a velocity-projected spring settle → it contracts back into the solid circular knob.
- **Key engineering constraints**:
  - a quick tap commits the logic and track color on release; within 200ms the displacement, slight glass deformation, and restoration run in parallel, without waiting for the full morph;
  - consecutive rapid toggles take over immediately from the current actual pose; the previous logic is already committed, no additional waiting task is appended, and the `change` count matches the actual toggles;
  - a flick computes instantaneous velocity from event timestamps and projects the settle; if the drag pauses mid-way for more than `120ms`, velocity decays to zero and it settles by position; `pointercancel` returns to the pre-gesture state and suppresses that pointer's subsequent leftover `click`;
  - under `prefers-reduced-motion`, switching uses a zero-initial-velocity overdamped spring, guaranteeing no overshoot.

---

## 4. Two-layer tactile press and shape switching (`IOSUIKit.setupTactileButton`) `[DEFAULT]` + `[MUST]`

**Do not apply `button:active { transform: scale(0.95) }` to an entire standalone icon toggle button** `[DEFAULT]` (that pattern binds the background and icon into one scaled unit and lacks iOS physical layering); long list rows (`.ios-row`) **must never shrink as a whole**; change only the background fill color `[MUST]`.

- **DOM contract** (complete styles and state machine are built into [assets/ios-ui-kit.css](assets/ios-ui-kit.css) and [assets/ios-ui-kit.js](assets/ios-ui-kit.js)):
  ```html
  <button type="button" class="tactile-icon-btn" aria-label="收藏">
    <span class="tactile-halo" aria-hidden="true"></span>
    <span class="tactile-fg"><!-- 图标或图文前景 --></span>
  </button>
  ```
- **Five-phase physical state machine (`data-press-phase`: `idle → pressed → morphing → fading → idle`)**:
  1. **Press (`pressed`)**: clear leftover timers; the temporary optical backing `.tactile-halo` expands from `scale(0.48), opacity: 0` to `scale(1.08), opacity: 1` (`170ms cubic-bezier(0.22, 1, 0.36, 1)` / `140ms`); the foreground `.tactile-fg` contracts inward to `scale(0.76)` (`150ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`).
  2. **Slide-out cancel (`cancelPress`)**: when the finger slides off the button beyond the `>8px` tolerance, or `pointercancel` / mouse leave fires, it rebounds smoothly and no business action is triggered.
  3. **Release shape replacement (`morphing`)**: first run `onConfirm` immediately while `.tactile-fg` is still at `scale(0.76)` (`transition: none`) to complete the semantic icon/state replacement; after a double `requestAnimationFrame`, the new icon springs back to `scale(1)` on an elastic curve (`340ms cubic-bezier(0.32, 1.32, 0.58, 1)`).
  4. **Independent dissipation (`fading → idle`)**: after a `55ms` delay, `.tactile-halo` continues expanding independently and more slowly, dissipating to `scale(1.18), opacity: 0` (`440ms ease-out`).
- **Two prohibitions and interruptibility** `[MUST]`:
  - `.tactile-halo` uses only a radial gradient and an extremely thin inner stroke (`--tactile-halo-bg`); **never use `backdrop-filter` on `.tactile-halo` inside a glass tab bar** (otherwise it triggers glass on glass);
  - every press/release/cancel must clear `fadeTimer` and `idleTimer` first, so rapid repeated taps can interrupt immediately without flicker; when `prefers-reduced-motion: reduce` or `data-reduced-motion="true"` is enabled, the scale spring is skipped and only a `120ms` subtle opacity feedback remains.

---

## 5. Continuous sliding backing controls and interruptibility `[DEFAULT]`

- Applies to `.segmented__thumb` (`--seg-idx`), `.week-cal__thumb-slot` (`--day-col`), `.tabbar-indicator` (`--tab-idx`), `.legend-rail__thumb` (`--legend-idx`).
- **Compositor-only transition**: uniformly use `transform: translateX(calc(var(--idx) * 100%))` together with `transition: transform 280ms cubic-bezier(0.32, 0.72, 0, 1)`. When the user quickly changes selection mid-transition, the CSS transition turns smoothly from the current interpolated coordinate toward the new target; the jarring split of “the old backing going dark and the new backing flickering and jumping” never occurs.

---

## 6. Spring physics model and zero delay for high-frequency interactions `[DEFAULT]` + `[MUST]`

- **100% damping as the default starting point** `[DEFAULT]`: page entrances, Sheet presentation, drop-down menus, and standard content feedback stay crisp and direct (`--ease-ios-nav: cubic-bezier(0.32, 0.72, 0, 1)` or `--ease-ios-smooth`), without adding irrelevant bounce that steals the scene.
- **Slight terminal overshoot (`--ease-ios-elastic` / underdamped spring)** `[CONTEXTUAL]`: only for endings with gesture initial velocity (Liquid Glass switch settle), standalone glass container rebound on release, or two-layer tactile icon rebound.
- **Reverse wind-up Bezier curves forbidden** `[MUST]`: never use curves with a negative `Y1`, such as `cubic-bezier(0.68, -0.55, 0.265, 1.55)` (the element first retreats in reverse, then shoots out, violating physical momentum).
- **Spatial symmetry (Object Permanence)** `[DEFAULT]`: a Sheet rising from the bottom settles back to the bottom; a Popover expanded from a button anchor collapses back to that anchor.
- **Zero delay for high-frequency, low-novelty interactions** `[DEFAULT]`: desktop context/toolbar menus, keyboard shortcuts (`Alt+1..5` / `⌘K`), and high-frequency list clicks **enter at `0ms` directly** or with a light transition ≤`160ms`; never let animation lock out subsequent clicks.

---

## 7. Pointer gestures, state feedback, and accessibility fallback `[MUST]` + `[DEFAULT]`

1. **10px hysteresis threshold + 1:1 tracking** `[DEFAULT]`: drag/scrub gestures respond with `1:1` relative displacement after reaching the threshold; horizontal gesture containers set `touch-action: pan-y` (to avoid killing vertical page scrolling), the Liquid Glass switch sets `touch-action: none`, and interactive buttons set `touch-action: manipulation`.
2. **Gestures must not be the only channel** `[MUST]`: all swipe-to-delete, long-press menus, pull-down dismissal, or switch dragging must retain a clickable/keyboard (`Space` / `Enter` / arrow keys / `Escape`) alternative channel.
3. **Undo over blocking confirmation** `[DEFAULT]`: reversible operations such as deleting a single record execute directly and show the `.undo-bar` undo bar (**avoid time-limited Toasts that disappear automatically after 2 seconds for conveying important operation results**); only irreversible global resets use a confirmation Dialog.
4. **Loading and accessibility** `[MUST]`: asynchronous waits provide in-place feedback on the triggering control and set `aria-live="polite"`; fully preserve `@media (prefers-reduced-motion: reduce)`.

- **Verification method**: run [press-feedback.html](../tests/press-feedback.html) to verify all 48 interaction and shape checks; enable `prefers-reduced-motion: reduce` to verify transitions shorten to ≤`140ms` and the Liquid Glass switch has no overshoot; rapidly click the settings row, `.tactile-icon-btn`, segmented control, week calendar, and switch in succession to confirm they can be interrupted at any time with no stuck states or state mismatch.
- **References**: [HIG Motion](https://developer.apple.com/design/human-interface-guidelines/motion) · [HIG Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures) · [HIG Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback) · [WWDC18/803](https://developer.apple.com/videos/play/wwdc2018/803/)


### Switch boundary and sampling-specific fixes

Effective travel stays continuous 1:1; out-of-bounds damping must have both increasing resistance and a maximum elastic displacement. The controller constrains the position and full outline on every visible frame during dragging, spring snapping, velocity stretching, and recovery; it must not constrain only the target value after release. The existing glass expansion, sense of velocity, and interruptible rebound are retained; for the specific geometric limits see [controls.md](controls.md#switch-local-optics-and-bounded-spring-fixes). High-frequency switch animation refreshes only its own local optical source and does not trigger a full-page repaint.
