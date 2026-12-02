# 跨设备适配、尺寸类与安全区（Adaptive Layout）

- **加载条件**：设计多端响应式断点、宽屏分栏（Split View / Sidebar）、键鼠悬停兼容、四边 Safe Area 避让或底部悬浮栏动态让位时读取。
- **跳过条件**：仅调整单一卡片内部细节或静态色彩对比时跳过。

---

## 1. 按尺寸类（Size Classes）重构宽屏布局 `[MUST]` + `[CONTEXTUAL]`

**停止把所有桌面端 Web App 强塞进手机窄条居中（禁止 `1440px` 大屏中间孤零零一条窄列表）** `[MUST]`。依据可用视口宽度与内容形态分流 `[CONTEXTUAL]`：

- **纯阅读 / 单列长文流**：使用 `.readable-column`（`max-width: var(--readable-max, 42rem)` ≈ `672px`）限制最佳可读行宽。
- **多区 / 主从工作台（`>=900px`）**：`.app-shell` 展开左侧粘性 `248px` `.app-sidebar`，隐去移动悬浮顶栏/底栏，内容区按内容结构采用双列对比或单列纵排（详见 [composition-and-lists.md](composition-and-lists.md)）。
- **主从列表与详情 Split View（`>=1120px`）**：列表与右侧详情 Inspector 同屏并排，**仅在此类宽屏左右分栏时**为当前激活的列表行保留 `.is-selected` 选中背景；**移动端窄屏单列索引列表严禁长期高亮第一行** `[MUST]`（因为用户点开的是跳转/弹窗，常驻灰底会误导“当前已打开”）。

---

## 2. 触控优先与键鼠精细指针双模适配 `[MUST]` + `[DEFAULT]`

- **触控基准** `[MUST]`：移动端与平板交互热区 **≥`44×44px`**；**严禁依赖鼠标 `hover` 才显露关键功能或操作按钮**。
- **精细指针隔离与键盘可达性** `[DEFAULT]`：
  - 使用 `@media (hover: hover) and (pointer: fine)` 包裹 `:hover` 行高亮，防止触控点击后黏滞 hover 态；
  - 完整保留键盘 `Tab` 顺序、`2px` `:focus-visible` 焦点环、`Escape` 关闭浮层及图表/分段方向键控制；桌面高密度工具微件可适当收紧至 `28–36px`。

---

## 3. 四边 Safe Area、横屏刘海与动态底部避让 `[MUST]`

- **viewport 与防横向溢出**：HTML 声明 `viewport-fit=cover`；主容器使用 `100dvh` 兼容动态地址栏，使用 **`overflow-x: clip`**（禁止 `overflow-x: hidden`，否则破坏 `position: sticky` Sidebar 与吸顶交互）。
- **四边安全区（尤其手机横屏 `844×390`）**：刘海/灵动岛在横屏时位于左右两侧，所有页面左右边距必须取 `max(var(--page-pad), env(safe-area-inset-left))` 与 `right`，切勿只处理底部 Home Bar。
- **动态底部悬浮避让（取代固定写死像素）**：使用 `IOSUIKit.initChromeObservers` 内的 `ResizeObserver` 实时测量 `.js-bottom-floating` 占高并写入 `--floating-bottom-h`，主内容与 `.secondary-band` 底部留白取 `calc(var(--floating-bottom-h, 82px) + 38px)`，确保最后一条内容在 200% 字号放大下仍完整滚出底栏上方且保留 ≥`24px` 余量。
- **折叠与双屏渐进增强** `[CONTEXTUAL]`：外屏宽高比偏短宽时将主导航迁至侧边；支持 `@media (horizontal-viewport-segments: 2)` 时使用 `env(viewport-segment-*)` 避开中轴折痕。

- **验收方法**：实测 `320 / 375 / 393 / 430 / 768 / 1024 / 1440` 宽度及 `844×390` 横屏渲染，`document.documentElement.scrollWidth <= window.innerWidth` 全通过；滚动至页面最底端核对末行距悬浮底栏 ≥`24px` 余量，并核对移动端单列列表无常驻选中高亮。
- **参考来源**：[HIG Layout](https://developer.apple.com/design/human-interface-guidelines/layout#Size-classes) · [HIG Split views](https://developer.apple.com/design/human-interface-guidelines/split-views) · [HIG Pointing devices](https://developer.apple.com/design/human-interface-guidelines/pointing-devices) · [WWDC25/356](https://developer.apple.com/videos/play/wwdc2025/356/)
