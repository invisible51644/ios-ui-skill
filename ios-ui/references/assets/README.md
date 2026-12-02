# Reusable Assets Guide

This directory provides **zero-dependency, MIT-licensed** general-purpose iOS web UI component implementations distilled from accepted prototypes, so that new projects can copy them directly or call them inline instead of rewriting the state machine and optical material details from scratch each time.

---

## 1. File list, load conditions, and licenses

| File | License | Load condition | Core interfaces and responsibilities |
|---|---|---|---|
| [`ios-ui-kit.css`](./ios-ui-kit.css) | MIT | **Required** | Semantic tokens, Liquid Glass host and rim, two-layer touch, sliding backing control, ordinary cards and grouped lists, equal-width action row `.ios-action-row`, press feedback, liquid glass switch and overlay styles |
| [`ios-shapes.js`](./ios-shapes.js) | MIT | Load when using continuous-curvature cards, grouped-list adaptation, `continuous` glass, or the liquid glass switch (**must precede `liquid-glass.js`**) | `window.IOSShapes`: `geometry`, `inset`, `bind`, `get`, `adaptiveRadius`, `bindListGroup` / `bindListGroups`, `bindCard` / `bindCards` |
| [`../liquid-glass.js`](../liquid-glass.js) | MIT | Load when the page contains any Liquid Glass floating control or the liquid glass switch | `window.IOSLiquidGlass`: WebGL 1 real-time DOM raster refraction engine, high-DPI disc, same-source continuous shape rendering, `mount`, `rebuild` |
| [`ios-ui-kit.js`](./ios-ui-kit.js) | MIT | **Required** (interactive apps) | `window.IOSUIKit` base controllers: `setupTactileButton`, `initSegmentedControl`, `initSlidingTabBar`, `createWeekCalendar`, `initChromeObservers`, `createIconRegistry` |
| [`ios-press-feedback.js`](./ios-press-feedback.js) | MIT | Load when the page contains clickable rows, buttons, segmented controls, the week calendar, standalone glass containers, or a Tab Bar (**must follow `ios-ui-kit.js`**) | Extends `window.IOSUIKit` (and exposes `window.IOSPressFeedback`): `setupPressable`, `setupGlassPress`, `initPressFeedback` |
| [`ios-liquid-switch.js`](./ios-liquid-switch.js) | MIT | Load when the page contains `.ios-switch` toggles and the liquid glass spring interaction is enabled (**must follow `ios-shapes.js`, `liquid-glass.js`, and `ios-ui-kit.js`**) | Extends `window.IOSUIKit` (and exposes `window.IOSLiquidSwitch`): `setupLiquidSwitch`, `initLiquidSwitches` |
| [`ios-glass-readability.js`](./ios-glass-readability.js) | MIT | Load on demand when real foreground/background interference exists (**must precede the first `IOSLiquidGlass.mount`**) | Samples and applies protective compensation only to local foregrounds marked `[data-lg-readable]` |
| [`ios-scroll-chrome.js`](./ios-scroll-chrome.js) | MIT | Load on demand when immersive browsing of long content requires scroll collapse of the tab bar (static navigation does not need it) | `window.IOSScrollChrome.attach`: direction lag, spring width deformation, reverse expansion, and focus restoration |

> **License boundary**: None of the assets contain Apple proprietary font files, SF Symbols export sets, or specific product business data. When using inline paths from `@phosphor-icons/core` or `lucide`, the corresponding MIT / ISC copyright notice must be retained in the source.

---

## 2. Script load order and initialization order

To make the shared geometry, the glass deformation wrapper (`.glass-press-shell`), and the WebGL engine's first-frame size exactly consistent, load and initialize in the following order:

1. **Script load order**:
   1. `ios-shapes.js`
   2. `ios-glass-readability.js` (optional, only when local foreground readability compensation is needed)
   3. `liquid-glass.js`
   4. `ios-ui-kit.js`
   5. `ios-press-feedback.js`
   6. `ios-liquid-switch.js`
   7. `ios-scroll-chrome.js` (optional, only when scroll minimization is enabled)
2. **Runtime initialization order**:
   1. **Shape binding**: `IOSShapes.bindListGroups()` and `IOSShapes.bindCards()` (establish the continuous-curvature outlines of ordinary cards and grouped lists first).
   2. **Dynamic control generation**: for example `IOSUIKit.createWeekCalendar(...)` (generate the DOM first, then bind press feedback).
   3. **Unified press and glass-container deformation**: `IOSUIKit.initPressFeedback()` (idempotently scans the known interactive selectors and wraps a fixed `.glass-press-shell` around standalone `[data-glass-press]` glass containers; adding `data-glass-press-local` to a multi-column tab bar activates only the local area).
   4. **Component controllers and liquid glass switches**: `initChromeObservers`, `initSegmentedControl`, `initSlidingTabBar`, `setupTactileButton`, `IOSUIKit.initLiquidSwitches()` (or `setupLiquidSwitch(el, { onChange })` one at a time).
   5. **WebGL glass mount**: `IOSLiquidGlass.mount(...)` (mount after `.glass-press-shell` and `IOSShapes.bind` are ready, so that press deformation and `ResizeObserver` refresh refraction in sync).

---

## 3. Minimal integration skeleton

```html
<link rel="stylesheet" href="references/assets/ios-ui-kit.css" />
<!-- 单文件离线交付时直接内联上述 CSS 与下方所需 JS 即可 -->

<div id="glass-scene" class="app-shell">
  <div id="titleSentinel" aria-hidden="true"></div>
  <main class="main-column">
    <div class="app-content view-panel--padded">
      <!-- 普通内容卡片（由 IOSShapes.bindCards 绑定连续曲率） -->
      <section class="band-card">
        <h2>概览</h2>
        <div class="ios-action-row">
          <button type="button" class="ios-btn ios-btn--prominent">开始</button>
          <button type="button" class="ios-btn ios-btn--neutral">稍后</button>
        </div>
      </section>

      <!-- 行式分组列表（由 IOSShapes.bindListGroups 绑定）与液态玻璃开关 -->
      <div class="inset-group">
        <div class="ios-row">
          <span>飞行模式</span>
          <button type="button" class="ios-switch" role="switch" aria-checked="false" aria-label="飞行模式"></button>
        </div>
        <button type="button" class="ios-row ios-row--clickable">
          <span>通用</span><span aria-hidden="true">›</span>
        </button>
      </div>
    </div>
  </main>
</div>

<!-- 顶部浮动工具栏（需置于 #glass-scene 外部并标 data-glass-ignore） -->
<header class="mobile-chrome-top" data-glass-ignore>
  <nav class="ios-toolbar">
    <div class="tb-leading"><!-- 返回或视图动作；品牌仅在确有需要时 --></div>
    <div class="tb-center"><div class="tb-title">页面标题</div></div>
    <div class="tb-trailing">
      <div id="topActionGlass" class="lg-lens lg-lens--circle" data-glass-press data-glass-ignore>
        <canvas id="topActionCanvas" aria-hidden="true"></canvas>
        <!-- mount(..., "circle") 会自动注入同心 SVG 高光轮廓 .lg-orb-rim -->
        <div class="lg-content">
          <button type="button" id="topActionBtn" class="tb-orb-btn tactile-icon-btn" aria-label="新建">
            <span class="tactile-halo" aria-hidden="true"></span>
            <span class="tactile-fg">+</span>
          </button>
        </div>
      </div>
    </div>
  </nav>
</header>

<!-- 底部悬浮紧凑胶囊 Tab Bar（多栏底栏标 data-glass-press-local，仅局部激活不膨胀整栏） -->
<div class="mobile-tabbar-wrap js-bottom-floating" data-glass-ignore>
  <nav id="tabbarGlass" class="ios-tabbar lg-lens lg-lens--rounded" role="tablist" data-glass-press data-glass-press-local data-glass-ignore>
    <canvas id="tabbarCanvas" aria-hidden="true"></canvas>
    <div class="lg-content">
      <div class="ios-tabbar-grid" style="--tab-count: 3;">
        <span class="tabbar-indicator" style="--tab-idx: 0;" aria-hidden="true"></span>
        <button type="button" class="tab-btn tactile-icon-btn" role="tab" data-nav="home" aria-selected="true">
          <span class="tactile-halo" aria-hidden="true"></span>
          <span class="tactile-fg"><span class="tab-btn__label">首页</span></span>
        </button>
        <!-- 其余 Tab ... -->
      </div>
    </div>
  </nav>
</div>

<script src="references/assets/ios-shapes.js"></script>
<script src="references/liquid-glass.js"></script>
<script src="references/assets/ios-ui-kit.js"></script>
<script src="references/assets/ios-press-feedback.js"></script>
<script src="references/assets/ios-liquid-switch.js"></script>
<script>
  // 1. 形体：分组列表与普通卡片各自绑定，互不混淆
  IOSShapes.bindListGroups();
  IOSShapes.bindCards();

  // 2. 统一按压反馈与玻璃容器按压形变（幂等）
  IOSUIKit.initPressFeedback();

  // 3. 基础组件与液态玻璃开关
  IOSUIKit.initChromeObservers({
    titleSentinel: "#titleSentinel",
    dockSelector: ".js-bottom-floating",
    onRebuildGlass: function () { window.IOSLiquidGlass?.rebuild(); }
  });
  IOSUIKit.initSlidingTabBar(document.getElementById("tabbarGlass"), function (nav) { /* switch view */ });
  IOSUIKit.setupTactileButton(document.getElementById("topActionBtn"), function () { /* action */ });
  IOSUIKit.initLiquidSwitches(); // 或逐个 IOSUIKit.setupLiquidSwitch(el, { onChange(val) {} })

  // 4. 挂载 WebGL Liquid Glass（须在 setupGlassPress/initPressFeedback 之后）
  IOSLiquidGlass.mount("tabbarGlass", "tabbarCanvas", "__TABBAR_DIAG", "lg-tabbar-ready", "rounded");
  IOSLiquidGlass.mount("topActionGlass", "topActionCanvas", "__ACTION_DIAG", "lg-action-ready", "circle");
</script>
```

---

## 4. New interface calls and component usage rules

### 4.1 Ordinary cards and grouped lists (`ios-shapes.js`)
- **Grouped lists**: Row-style settings/form groups use `.inset-group > .ios-row`; call `IOSShapes.bindListGroups(root)` or `bindListGroup(el)`. A single ordinary item becomes a capsule automatically, and multiple items use continuous corner radius with an upper bound; the scan does not include `.band-card`.
- **Ordinary content cards**: Content cards use `.band-card` (compact cards add `.band-card--compact` and `data-ios-card="compact"`); call `IOSShapes.bindCards(root)` or `bindCard(el, options)`. The radius is selected from the measured size and the card's role, and nested cards automatically converge below the parent card's curvature; cards are not turned into capsules based on item count. See [shapes.md](../shapes.md) for details.

### 4.2 Unified press feedback and glass-container deformation (`ios-press-feedback.js`)
- `IOSUIKit.initPressFeedback(root)`: idempotently binds `.ios-row--clickable`, `.ios-btn`, `.segmented__btn`, `.week-cal__day`, `.week-cal__step`, `.week-cal__today-btn`, `.tab-btn`, `.sidebar-nav-btn`, `.ios-chip`, `[data-pressable]`, and `[data-glass-press]` (if `[data-glass-press-local]` is also present, local mode is enabled).
- `IOSUIKit.setupPressable(el, options)`: supports `pressedClass`, `cancelDistance` (default `10`px), `scrollCancelDistance` (default `8`px), `onPressStart`, `onCommit`, `onPressEnd`; when `onCommit` is provided, the native `click` is suppressed automatically to prevent double firing, and when it is omitted the feedback is purely visual and the native `click` fires as normal.
- `IOSUIKit.setupGlassPress(lens, options)`: for a standalone glass container (circular button, short capsule, floating island), automatically wraps a fixed-size `.glass-press-shell` and injects `.glass-press-glow`; while pressed, the animation drives the real layout size so that the shared geometry and WebGL refraction update in sync; supports `button`, `local`, `expandX`, `expandY`, `glow`, `shell`. See [motion-and-feedback.md](../motion-and-feedback.md) for details.

### 4.3 Liquid glass spring switch (`ios-liquid-switch.js`)
- `IOSUIKit.setupLiquidSwitch(el, options)` / `IOSUIKit.initLiquidSwitches(root)`: upgrades `<button type="button" class="ios-switch" role="switch" aria-checked="false|true">` into a continuous-state liquid glass switch.
- The returned controller exposes read-only `value` and `state` (`{ phase, x, velocity, morph, value, material }`), plus `setChecked(next, { animate })`, `toggle()`, `refreshColors()`, and `destroy()`.
- The business layer only needs to listen for the native `change` event or pass `options.onChange(value, ctrl)`; without WebGL it falls back to CSS glass automatically, and when `prefers-reduced-transparency` is enabled it falls back to an inflated solid circular control. See [controls.md](../controls.md) for details.

---

## 5. Customization points

1. **Define a separate brand color when branding is needed**: Override `--brand-accent` and the domain semantic colors in product styles; do not bind them unconditionally to `--sys-blue` / `--link-fg`.
2. **Asynchronous redraw**: After a view switch, an SVG chart redraw, or a light/dark theme change, call `window.IOSLiquidGlass.rebuild()` to refresh the glass sampling scene; the liquid glass switch automatically listens for changes to `html[data-theme]` and refreshes its track color.
3. **Do not force the template**: `ios-ui-kit.css` provides the base component classes; whether to enable `.secondary-band`, the single-column `.band-cards-grid--stack`, or the two-column `.band-cards-grid` is decided by the specific page content structure.
4. **Runnable examples**: The standalone verification pages for all components are under [`tests/`](../../tests/index.html); press feedback, the liquid glass switch, card curvature, and the equal-width action row are covered in [`tests/press-feedback.html`](../../tests/press-feedback.html).


## v3.2.0 switch application-scenario fix (switch-local-optics.1)

Update `liquid-glass.js`, `ios-liquid-switch.js`, and `ios-ui-kit.css` together, keeping the existing load order; replacing only the demo HTML in an older version will not fix the components. `setupLiquidSwitch` already passes `createLocalScene` automatically, and business code continues to call the original API. The controller returned by a local optics mount is used only for invalidate/destroy; the page does not need to maintain an additional global sampling source.

List text uses `.ios-row__content`, and the trailing area uses `.ios-row__trailing`; see [control specifications](../controls.md). New [real-application regression page](../../tests/switch-application.html) and [automated check module](../../tests/switch-application-check.mjs) were added; all existing press, list, optics, and scroll tests are retained and rerun.


### Rerunning the real-application check and screen recording

First read the local ego-browser instructions, create or select the TaskSpace for the current task, and get its numeric ID. Then run:

```sh
node tests/switch-application-runner.mjs --space 6 --original --record --ffmpeg /path/to/ffmpeg
```

The `6` above is an example ID; replace it with the current task ID. By default the runner starts and reclaims its own local server on port 8764; if a server is already running, pass `--base http://127.0.0.1:8763`. `--original` reruns all 48/39/65 legacy items and keeps their original assertions; `--record` captures real browser viewport frames at a fixed interval, covering the entire touch input sequence, and encodes them as MP4 with the original timestamps, which requires a local ffmpeg. The runner reuses the page owned by the caller, who ends the TaskSpace after checking the results. Results and screenshots are in `tests/evidence/`; existing recordings and history are not overwritten. The runner is a test tool; the product assets do not introduce a dependency on it.


## Functional icons and native-style context menus

New `ios-icons.js` (zero-dependency inline vector registry with a function-slot audit), `ios-context-menu.js`, and `ios-context-menu.css` (standalone components that do not reuse the settings card). Icon assets retain the Lucide MIT license; a missing icon raises an error directly, with no Emoji fallback. After a control declares `data-ios-icon`, call `IOSIcons.render()`; before delivery, run `IOSIcons.audit()` and actually compare the optical weight.

For menu wiring see [overlays-and-menus.md](../overlays-and-menus.md#reusable-context-menu-context-menu-icons1). Sampling must target the content surface that is actually visible at the moment; the `sceneRoot` scoped path provides the correct background/text draw order, panel isolation, and destruction, and does not modify ordinary navigation or the visuals of switches that are already fixed. After a menu change, rerun [context-menu-check.mjs](../../tests/context-menu-check.mjs) and the existing regressions.


Test tooling: first select the current TaskSpace according to the local ego-browser instructions, then run `node tests/context-menu-runner.mjs --space 7 --full` (replace 7 with the current ID). It owns and reclaims the local server on 8764 by default; if a server is already running, use `--base http://127.0.0.1:8763`. `--full` also reruns the menu, chat integration, legacy press/list/optics, and 389 switch-application regressions, with all original assertions retained. The caller ends the TaskSpace after checking the evidence. The product assets themselves do not depend on the browser test tooling.


## Switch tempo / translucency revision

Update `ios-liquid-switch.js` and `liquid-glass.js` together and keep the original calling API. The switch automatically requests its dedicated `switch-crystal` preset; do not change that preset's blur/clarity/tint values into global defaults. A light tap adds a `tapping` phase, and the 200ms timeline is immediately interruptible; press-and-hold and drag still use the full spring path. Adding `?before=1` to the comparison page [switch-tempo.html](../../tests/switch-tempo.html) loads the retained legacy switch component for a real material A/B. The related check modules are [switch-tempo-check.mjs](../../tests/switch-tempo-check.mjs) and [switch-material-check.mjs](../../tests/switch-material-check.mjs).

Test rerun: after selecting the current TaskSpace according to the ego-browser instructions, run `node tests/switch-tempo-runner.mjs --space 7 --full` (replace 7 with the current ID); if a server is already running, use `--base http://127.0.0.1:8763`. The focused results record actual rAF end times and material A/B pixels; `--full` also runs the original interaction, layout, optics, panel sampling, and context menu regressions.
