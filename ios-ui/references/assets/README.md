# 可复用技术资产接入说明（Reusable Assets Guide）

本目录提供从已验收原型中提炼的**零依赖、MIT 许可**通用 iOS Web UI 组件实现，供新项目直接复制或内联调用，避免每次从头重写状态机与光学材质细节。

---

## 1. 文件清单、加载条件与许可证

| 文件 | 许可 | 加载条件 | 核心接口与职责 |
|---|---|---|---|
| [`ios-ui-kit.css`](./ios-ui-kit.css) | MIT | **必选** | 语义令牌、Liquid Glass 宿主与圆环、双层触控、滑动底托控件、普通卡片与分组列表、等宽操作组 `.ios-action-row`、按压反馈、液态玻璃开关与浮层样式 |
| [`ios-shapes.js`](./ios-shapes.js) | MIT | 使用连续曲率卡片、分组列表自适应、`continuous` 玻璃或液态玻璃开关时加载（**须置于 `liquid-glass.js` 之前**） | `window.IOSShapes`：`geometry`、`inset`、`bind`、`get`、`adaptiveRadius`、`bindListGroup` / `bindListGroups`、`bindCard` / `bindCards` |
| [`../liquid-glass.js`](../liquid-glass.js) | MIT | 页面包含任何 Liquid Glass 悬浮控件或液态玻璃开关时加载 | `window.IOSLiquidGlass`：WebGL 1 实时 DOM 光栅折射引擎、高 DPI 圆片、同源连续形体渲染、`mount`、`rebuild` |
| [`ios-ui-kit.js`](./ios-ui-kit.js) | MIT | **必选**（交互应用） | `window.IOSUIKit` 基础控制器：`setupTactileButton`、`initSegmentedControl`、`initSlidingTabBar`、`createWeekCalendar`、`initChromeObservers`、`createIconRegistry` |
| [`ios-press-feedback.js`](./ios-press-feedback.js) | MIT | 含可点击行、按钮、分段器、周历、独立玻璃容器或 Tab Bar 时加载（**须置于 `ios-ui-kit.js` 之后**） | 扩展 `window.IOSUIKit`（并暴露 `window.IOSPressFeedback`）：`setupPressable`、`setupGlassPress`、`initPressFeedback` |
| [`ios-liquid-switch.js`](./ios-liquid-switch.js) | MIT | 页面包含 `.ios-switch` 开关且启用液态玻璃弹性交互时加载（**须置于 `ios-shapes.js`、`liquid-glass.js`、`ios-ui-kit.js` 之后**） | 扩展 `window.IOSUIKit`（并暴露 `window.IOSLiquidSwitch`）：`setupLiquidSwitch`、`initLiquidSwitches` |
| [`ios-glass-readability.js`](./ios-glass-readability.js) | MIT | 存在实际前景背景干扰时按需加载（**须置于首次 `IOSLiquidGlass.mount` 之前**） | 仅对标记 `[data-lg-readable]` 的局部前景做采样与保护性补偿 |
| [`ios-scroll-chrome.js`](./ios-scroll-chrome.js) | MIT | 长内容沉浸浏览需滚动收缩底栏时按需加载（静态导航不需要） | `window.IOSScrollChrome.attach`：方向滞后、弹簧宽度形变、反向展开与焦点恢复 |

> **许可证边界**：全部资产均不含 Apple 专有字体文件、SF Symbols 导出集或特定产品业务数据。使用 `@phosphor-icons/core` 或 `lucide` 内联路径时，须在源码保留对应 MIT / ISC 版权声明。

---

## 2. 脚本加载顺序与初始化顺序

为了确保共享几何、玻璃形变包裹层（`.glass-press-shell`）与 WebGL 引擎首帧尺寸完全一致，按以下顺序加载与初始化：

1. **脚本加载顺序**：
   1. `ios-shapes.js`
   2. `ios-glass-readability.js`（可选，仅在需要局部前景可读性补偿时）
   3. `liquid-glass.js`
   4. `ios-ui-kit.js`
   5. `ios-press-feedback.js`
   6. `ios-liquid-switch.js`
   7. `ios-scroll-chrome.js`（可选，仅在启用滚动最小化时）
2. **运行时初始化顺序**：
   1. **形体绑定**：`IOSShapes.bindListGroups()` 与 `IOSShapes.bindCards()`（先建立普通卡片与分组列表的连续曲率轮廓）。
   2. **动态控件生成**：如 `IOSUIKit.createWeekCalendar(...)`（先生成 DOM 再绑定按压反馈）。
   3. **统一按压与玻璃容器形变**：`IOSUIKit.initPressFeedback()`（幂等扫描已知交互选择器，并为 `[data-glass-press]` 独立玻璃容器包裹固定 `.glass-press-shell`；多栏底栏加 `data-glass-press-local` 仅局部激活）。
   4. **组件控制器与液态玻璃开关**：`initChromeObservers`、`initSegmentedControl`、`initSlidingTabBar`、`setupTactileButton`、`IOSUIKit.initLiquidSwitches()`（或逐个 `setupLiquidSwitch(el, { onChange })`）。
   5. **WebGL 玻璃挂载**：`IOSLiquidGlass.mount(...)`（在 `.glass-press-shell` 与 `IOSShapes.bind` 就绪后挂载，使按压形变与 `ResizeObserver` 同步刷新折射）。

---

## 3. 最小接入骨架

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

## 4. 新增接口调用与组件使用规范

### 4.1 普通卡片与分组列表（`ios-shapes.js`）
- **分组列表**：行式设置/表单分组使用 `.inset-group > .ios-row`，调用 `IOSShapes.bindListGroups(root)` 或 `bindListGroup(el)`。普通单项自动胶囊，多项使用有上限的连续圆角；该扫描不包含 `.band-card`。
- **普通内容卡片**：内容卡片使用 `.band-card`（紧凑卡片加 `.band-card--compact` 与 `data-ios-card="compact"`），调用 `IOSShapes.bindCards(root)` 或 `bindCard(el, options)`。半径随实测尺寸与角色选择，嵌套卡片自动收敛于父卡片曲率之下；不按条目数胶囊化。详见 [shapes.md](../shapes.md)。

### 4.2 统一按压反馈与玻璃容器形变（`ios-press-feedback.js`）
- `IOSUIKit.initPressFeedback(root)`：幂等绑定 `.ios-row--clickable`、`.ios-btn`、`.segmented__btn`、`.week-cal__day`、`.week-cal__step`、`.week-cal__today-btn`、`.tab-btn`、`.sidebar-nav-btn`、`.ios-chip`、`[data-pressable]`，以及 `[data-glass-press]`（若同时带 `[data-glass-press-local]` 则启用局部模式）。
- `IOSUIKit.setupPressable(el, options)`：支持 `pressedClass`、`cancelDistance`（默认 `10`px）、`scrollCancelDistance`（默认 `8`px）、`onPressStart`、`onCommit`、`onPressEnd`；提供 `onCommit` 时会自动抑制原生 `click` 防止双触发，省略时为纯视觉反馈由原生 `click` 正常触发。
- `IOSUIKit.setupGlassPress(lens, options)`：对独立玻璃容器（圆钮、短胶囊、悬浮岛）自动包裹固定尺寸 `.glass-press-shell` 并注入 `.glass-press-glow`，按压时动画驱动真实布局尺寸使共享几何与 WebGL 折射同步更新；支持 `button`、`local`、`expandX`、`expandY`、`glow`、`shell`。详见 [motion-and-feedback.md](../motion-and-feedback.md)。

### 4.3 液态玻璃弹性开关（`ios-liquid-switch.js`）
- `IOSUIKit.setupLiquidSwitch(el, options)` / `IOSUIKit.initLiquidSwitches(root)`：将 `<button type="button" class="ios-switch" role="switch" aria-checked="false|true">` 升级为连续状态液态玻璃开关。
- 返回控制器含只读 `value`、`state`（`{ phase, x, velocity, morph, value, material }`），以及 `setChecked(next, { animate })`、`toggle()`、`refreshColors()`、`destroy()`。
- 业务层只需监听原生 `change` 事件或传入 `options.onChange(value, ctrl)`；无 WebGL 时自动降级为 CSS 玻璃，开启 `prefers-reduced-transparency` 时降级为膨胀实心圆钮。详见 [controls.md](../controls.md)。

---

## 5. 定制要点

1. **需要品牌时定义独立品牌色**：在业务样式覆盖 `--brand-accent` 与领域语义色，勿将其与 `--sys-blue` / `--link-fg` 无条件绑定。
2. **异步重绘**：视图切换、SVG 图表重绘或深浅主题切换后，调用 `window.IOSLiquidGlass.rebuild()` 刷新玻璃采样场景；液态玻璃开关会自动监听 `html[data-theme]` 变化并刷新轨道色。
3. **不强套模板**：`ios-ui-kit.css` 提供基础组件类；是否启用 `.secondary-band`、单列 `.band-cards-grid--stack` 或双列 `.band-cards-grid` 由具体页面内容结构决定。
4. **可运行示例**：全部组件的独立验证页在 [`tests/`](../../tests/index.html)，其中按压反馈、液态玻璃开关、卡片曲率与等宽操作组见 [`tests/press-feedback.html`](../../tests/press-feedback.html)。


## v3.2.0 开关应用场景修复（switch-local-optics.1）

同时更新 `liquid-glass.js`、`ios-liquid-switch.js` 和 `ios-ui-kit.css`，保留原有加载顺序；旧版仅替换演示 HTML 不会修复组件。`setupLiquidSwitch` 已自动传入 `createLocalScene`，业务代码继续调用原 API。局部光学挂载返回的 controller 仅用于 invalidate/destroy，不需要页面额外维护全局采样源。

列表文字用 `.ios-row__content`、尾部用 `.ios-row__trailing`；参见 [控件规范](../controls.md)。新增 [真实应用回归页](../../tests/switch-application.html) 与 [自动检查模块](../../tests/switch-application-check.mjs)；旧按压、列表、光学、滚动测试全部保留并重跑。


### 重跑真实应用检查与录屏

先读取本机 ego-browser 的使用说明并创建/选择当前任务的 TaskSpace，获取数字 ID。然后运行：

```sh
node tests/switch-application-runner.mjs --space 6 --original --record --ffmpeg /path/to/ffmpeg
```

上面的 `6` 是示例 ID，替换为当前任务 ID。runner 默认自行启动并回收 8764 端口的本地服务；已有服务可传 `--base http://127.0.0.1:8763`。`--original` 重跑全部旧 48/39/65 项，保留其原断言；`--record` 连续定时采集真实浏览器视口帧，覆盖完整触控输入过程，按原时间戳编码为 MP4，需本机 ffmpeg。runner 复用调用者拥有的页面，调用者检查完结果后结束该 TaskSpace。结果及截图在 `tests/evidence/`，原有录屏与历史记录不覆盖。该 runner 是测试工具，产品资产不引入依赖。


## 功能图标与原生风格上下文菜单

新增 `ios-icons.js`（零依赖内联矢量注册表与功能槽审计）、`ios-context-menu.js` 和 `ios-context-menu.css`（独立组件，不复用设置卡片）。图标资产保留 Lucide MIT 许可；缺失图标直接报错，无 Emoji 回退。控件声明 `data-ios-icon` 后调用 `IOSIcons.render()`，交付前运行 `IOSIcons.audit()` 并实际比较光学分量。

菜单接线见 [overlays-and-menus.md](../overlays-and-menus.md#可复用上下文菜单context-menu-icons1)。采样须为当前实际可见内容表面；`sceneRoot` 作用域路径提供正确的背景/文字绘制顺序、面板隔离与销毁，不修改普通导航或已修好的开关视觉。菜单变更后重跑 [context-menu-check.mjs](../../tests/context-menu-check.mjs) 及原有回归。


测试工具：先按本机 ego-browser 指引选择当前 TaskSpace，再运行 `node tests/context-menu-runner.mjs --space 7 --full`（7 替换为当前 ID）。默认拥有并回收 8764 本地服务；已有服务可用 `--base http://127.0.0.1:8763`。`--full` 同时重跑菜单、聊天接入、旧按压/列表/光学与 389 项开关应用回归，全部原断言保留。调用者检查证据后结束 TaskSpace。产品资产本身不依赖浏览器测试工具。


## 开关节奏/通透性修订

同时更新 `ios-liquid-switch.js` 与 `liquid-glass.js`，保持原调用 API。开关自动请求专属 `switch-crystal`；不要把该预设的 blur/clarity/tint 数值改为全局默认。轻点增加 `tapping` 阶段，200ms时间轴立即可打断，长按和拖动仍走完整弹簧路径。对照页 [switch-tempo.html](../../tests/switch-tempo.html) 加 `?before=1` 可加载保留的旧开关组件，用于真实材质 A/B。相关检查模块为 [switch-tempo-check.mjs](../../tests/switch-tempo-check.mjs) 和 [switch-material-check.mjs](../../tests/switch-material-check.mjs)。

测试重跑：按 ego-browser 指引选择当前 TaskSpace 后执行 `node tests/switch-tempo-runner.mjs --space 7 --full`（7 换为当前ID）；已有服务可用 `--base http://127.0.0.1:8763`。专项结果记录实际 rAF 结束时间与材质 A/B 像素，`--full` 继续运行原交互、布局、光学、面板采样及上下文菜单回归。
