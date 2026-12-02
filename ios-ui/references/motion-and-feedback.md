# 物理感交互动效、统一按压反馈与手势（Motion & Feedback）

- **加载条件**：编写列表/按钮按压反馈、玻璃容器按压形变、液态玻璃开关动效、双层触控形态切换、滑动指示底托、页面/浮层过渡、Pointer 手势或撤销（Undo）反馈时读取。
- **跳过条件**：纯静态排版审计或无任何交互动效时跳过。

---

## 1. 统一按压反馈（`ios-press-feedback.js`：`initPressFeedback` / `setupPressable`） `[DEFAULT]` + `[MUST]`

加载顺序：`ios-ui-kit.js` → `ios-press-feedback.js`。初始化时在动态控件（如周历）渲染完成后调用 `IOSUIKit.initPressFeedback(root)`（幂等，可重复调用）。

- **分层反馈契约** `[MUST]`：
  - **内容层控件**（`.ios-row--clickable`、`.ios-btn`、`.segmented__btn`、`.week-cal__day`、`.week-cal__step`、`.week-cal__today-btn`、`.tab-btn`、`.sidebar-nav-btn`、`.ios-chip`、`[data-pressable]`）：按压仅改变背景填充或亮度（`.is-pressed` / `data-pressing="true"`），**绝不整块缩放，绝不玻璃化**。
  - **暂态按压与持久选中分离**：分段器与周历在按下未选项时只显示暂态按压填充，选中底托（`--seg-idx` / `--day-col`）和 `aria-selected` / `aria-pressed` 仅在松手提交时变更；按下已选项时仅轻微加深底托亮度。
- **手势边界与无卡死保证**：
  - `pointerdown` 同步进入按压态并保持至松手；
  - 指针滑出元素外超过 `cancelDistance`（默认 `10px`）取消按压视觉，滑回可重新进入；
  - 触摸纵向位移超过 `scrollCancelDistance`（默认 `8px` 且纵向为主）或触发页面滚动时永久取消本次按压并抑制后续误触 `click`；
  - `pointercancel`、`lostpointercapture`、`window blur` 均即时复位，连续快速点击每次仅触发一次业务动作；
  - 单元素定制使用 `IOSUIKit.setupPressable(el, { onPressStart, onCommit, onPressEnd, cancelDistance, scrollCancelDistance })`：提供 `onCommit` 时自动屏蔽原生 `click` 防双触发，省略时为纯视觉增强。

---

## 2. 玻璃容器按压形变（`IOSUIKit.setupGlassPress`） `[DEFAULT]` + `[MUST]`

独立悬浮 Liquid Glass 容器（圆钮、短胶囊、悬浮岛）与内容层控件的按压反馈截然不同：**容器自身在按压时发生物理膨胀并由内而外提亮**，且折射随真实尺寸实时重算（绝不用 `transform: scale()` 放大一张静态贴图）。

- **接入方法与初始化顺序**：
  - 独立玻璃容器标 `data-glass-press`；多栏底部 Tab Bar 标 `data-glass-press data-glass-press-local`（仅对触碰的 `.tab-btn` 做局部激活，不膨胀整条底栏）。
  - 在 `IOSLiquidGlass.mount(...)` **之前**调用 `IOSUIKit.initPressFeedback()` 或 `IOSUIKit.setupGlassPress(lens, options)`，使固定尺寸占位壳 `.glass-press-shell` 与内部提亮层 `.glass-press-glow` 在首帧挂载前就位，周边布局不发生抖动。
  - 支持参数：`button`（触发目标，默认容器内第一个 `<button>`）、`local`（多栏底栏局部模式）、`expandX / expandY`（圆钮默认 `0.075 / 0.075`，胶囊默认 `0.05 / 0.09`）、`glow`（内部提亮强度，默认 `0.38`）。
- **物理曲线**：按下使用高刚度弹簧（`stiffness: 560, damping: 34`）快速膨胀并保持；松手切为轻微欠阻尼弹簧（`stiffness: 300, damping: 19`）弹性回弹。开启 `prefers-reduced-motion: reduce` 或 `data-reduced-motion="true"` 时跳过尺寸膨胀，仅保留克制的内部提亮。
- **与前景双层触控协同**：玻璃容器形变由 `setupGlassPress` 负责，容器内图标/前景的微缩与形态替换仍可同时交由 `IOSUIKit.setupTactileButton` 独立驱动，形成容器外扩、前景内收的层次差。

---

## 3. 液态玻璃弹性开关动效（`ios-liquid-switch.js`） `[DEFAULT]`

加载顺序：`ios-shapes.js` → `liquid-glass.js` → `ios-ui-kit.js` → `ios-liquid-switch.js`，调用 `IOSUIKit.setupLiquidSwitch(el, options)` 或 `IOSUIKit.initLiquidSwitches(root)`。

- **长按/拖动态序**：静止实心白圆钮 → 按下膨胀为超出轨道高度的透明 WebGL 玻璃胶囊（`IOSShapes` `pill` + `IOSLiquidGlass` `continuous`）→ 1:1 拖拽与轨道连续混色 → 松手速度投影弹簧落位 → 收缩回实心圆钮。
- **关键工程约束**：
  - 快速轻点松手即提交逻辑和轨道颜色；200ms内并行位移、轻微玻璃形变及恢复，不等待完整 morph；
  - 连续快速切换从当前实际姿态立即接管，上次逻辑已提交，不追加等待任务，`change` 计数与实际切换一致；
  - 甩动按事件时间戳计算瞬时速度并投影落位，中段停顿超过 `120ms` 速度衰减归零按位置落位；`pointercancel` 回到手势前状态并屏蔽该指针后续遗留的 `click`；
  - `prefers-reduced-motion` 下以零初速度过阻尼弹簧切换，保证无过冲。

---

## 4. 双层触控按压与形态切换（`IOSUIKit.setupTactileButton`） `[DEFAULT]` + `[MUST]`

**禁止对独立图标切换按钮整颗做 `button:active { transform: scale(0.95) }`** `[DEFAULT]`（该写法将背景与图标绑死缩放，缺少 iOS 物理层次感）；长列表行（`.ios-row`）**绝对禁止整体缩小**，仅改变背景填充色 `[MUST]`。

- **DOM 契约**（完整样式与状态机已内置于 [assets/ios-ui-kit.css](assets/ios-ui-kit.css) 与 [assets/ios-ui-kit.js](assets/ios-ui-kit.js)）：
  ```html
  <button type="button" class="tactile-icon-btn" aria-label="收藏">
    <span class="tactile-halo" aria-hidden="true"></span>
    <span class="tactile-fg"><!-- 图标或图文前景 --></span>
  </button>
  ```
- **五阶段物理状态机（`data-press-phase`: `idle → pressed → morphing → fading → idle`）**：
  1. **按下 (`pressed`)**：清理残留计时器；临时光学底托 `.tactile-halo` 从 `scale(0.48), opacity: 0` 扩张至 `scale(1.08), opacity: 1`（`170ms cubic-bezier(0.22, 1, 0.36, 1)` / `140ms`）；前景 `.tactile-fg` 向内收缩至 `scale(0.76)`（`150ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`）。
  2. **滑出取消 (`cancelPress`)**：手指滑出按钮外 `>8px` 容差或触发 `pointercancel` / 鼠标移出时，平滑回弹且不触发业务动作。
  3. **松手形态替换 (`morphing`)**：先在 `.tactile-fg` 仍处于 `scale(0.76)`（`transition: none`）时立即执行 `onConfirm` 完成语义图标/状态替换；双 `requestAnimationFrame` 后，新图标以弹性曲线回弹至 `scale(1)`（`340ms cubic-bezier(0.32, 1.32, 0.58, 1)`）。
  4. **独立消散 (`fading → idle`)**：延迟 `55ms` 后，`.tactile-halo` 独立且更缓慢地继续外扩并消散至 `scale(1.18), opacity: 0`（`440ms ease-out`）。
- **两项禁令与可中断性** `[MUST]`：
  - `.tactile-halo` 仅使用径向渐变与极细内描边（`--tactile-halo-bg`），**严禁在玻璃底栏内的 `.tactile-halo` 上使用 `backdrop-filter`**（否则触发玻璃叠玻璃）；
  - 每次按压/松手/取消必先清理 `fadeTimer` 与 `idleTimer`，保证快速连点可即时中断不闪烁；开启 `prefers-reduced-motion: reduce` 或 `data-reduced-motion="true"` 时跳过缩放弹性，仅保留 `120ms` 轻微透明度反馈。

---

## 5. 连续滑动底托控件与可中断性 `[DEFAULT]`

- 适用于 `.segmented__thumb`（`--seg-idx`）、`.week-cal__thumb-slot`（`--day-col`）、`.tabbar-indicator`（`--tab-idx`）、`.legend-rail__thumb`（`--legend-idx`）。
- **纯合成层过渡**：统一采用 `transform: translateX(calc(var(--idx) * 100%))` 配合 `transition: transform 280ms cubic-bezier(0.32, 0.72, 0, 1)`。用户在过渡中途快速改选时，CSS Transition 会从当前插值坐标平滑转向新目标，绝不出现“旧底托熄灭、新底托闪烁跳变”的割裂。

---

## 6. 弹簧物理模型与高频零延迟 `[DEFAULT]` + `[MUST]`

- **100% 阻尼为默认起点** `[DEFAULT]`：页面切入、Sheet 弹出、下拉菜单与标准内容反馈保持干脆直达（`--ease-ios-nav: cubic-bezier(0.32, 0.72, 0, 1)` 或 `--ease-ios-smooth`），不添加无关弹跳抢戏。
- **末尾微过冲（`--ease-ios-elastic` / 欠阻尼弹簧）** `[CONTEXTUAL]`：仅用于带手势初速度收尾（液态玻璃开关落位）、独立玻璃容器松手回弹或双层触控图标回弹。
- **禁止反向蓄力贝塞尔** `[MUST]`：严禁使用 `cubic-bezier(0.68, -0.55, 0.265, 1.55)` 等负 `Y1` 曲线（元素先反向倒退再冲出，违背物理动量）。
- **空间对称性（Object Permanence）** `[DEFAULT]`：底部升起的 Sheet 落回底部，按钮锚点展开的 Popover 收拢回该锚点。
- **高频低新奇度交互零延迟** `[DEFAULT]`：桌面右键/工具栏菜单、快捷键（`Alt+1..5` / `⌘K`）与高频列表点击**入场 `0ms` 直出**或 ≤`160ms` 轻过渡，绝不让动画锁死后续点击。

---

## 7. Pointer 手势、状态反馈与无障碍降级 `[MUST]` + `[DEFAULT]`

1. **10px 滞后阈值 + 1:1 跟踪** `[DEFAULT]`：拖拽/滑读类手势达到阈值后按 `1:1` 相对位移响应；横向手势容器设 `touch-action: pan-y`（防误杀页面纵向滚动），液态玻璃开关设 `touch-action: none`，交互按钮设 `touch-action: manipulation`。
2. **手势不得是唯一通道** `[MUST]`：所有左滑删除、长按菜单、下拉关闭或开关拖拽，必须保留可点击/键盘（`Space` / `Enter` / 方向键 / `Escape`）替代通道。
3. **Undo 优先于阻断确认** `[DEFAULT]`：删除单条记录等可逆操作直接执行并展示 `.undo-bar` 撤销条（**避免 2 秒即自动消失的限时 Toast 传递重要操作结果**）；仅不可逆全局重置使用确认 Dialog。
4. **加载与无障碍** `[MUST]`：异步等待在触发控件上就地反馈并设 `aria-live="polite"`；完整保留 `@media (prefers-reduced-motion: reduce)`。

- **验收方法**：运行 [press-feedback.html](../tests/press-feedback.html) 核验全部 48 项交互与形体检查，开启 `prefers-reduced-motion: reduce` 核验过渡缩短至 ≤`140ms` 且液态玻璃开关无过冲；连续快速点击设置行、`.tactile-icon-btn`、分段器、周历与开关确认可随时中断无卡死或状态错位。
- **参考来源**：[HIG Motion](https://developer.apple.com/design/human-interface-guidelines/motion) · [HIG Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures) · [HIG Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback) · [WWDC18/803](https://developer.apple.com/videos/play/wwdc2018/803/)


### 开关边界与采样专项修复

有效行程保持连续 1:1；越界阻尼必须同时具备渐增阻力与最大弹性位移。控制器在拖动、弹簧吸附、速度拉伸及恢复的每个可见帧约束位置与完整轮廓，不能只约束松手后的目标值。现有玻璃膨胀、速度感和可中断回弹继续保留；具体几何界限见 [controls.md](controls.md#开关局部光学与有界弹性修复)。开关高频动画只刷新自己的局部光学源，不触发全页重绘。
