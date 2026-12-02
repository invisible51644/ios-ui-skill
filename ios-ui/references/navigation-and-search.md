# 导航架构、原生风格 Chrome 与搜索（Navigation & Search）

- **加载条件**：设计或实现底部悬浮 Tab Bar、顶部悬浮 Toolbar（含圆形玻璃动作球与 Large Title 收起）、桌面 Sidebar、页面下钻或搜索交互时读取。
- **跳过条件**：无导航栏与搜索功能的独立局部卡片或表单弹窗可跳过。

---

## 1. 三类原生导航拓扑 `[CONTEXTUAL]`

按产品信息广度与深度选型，不强行塞入多余假 Tab 或无意义浮球：

1. **Tab Bar（扁平多区）**：`2–5` 个平级顶级功能区，各 Tab 保持独立滚动与状态，**绝不将“分享/新建/刷新”操作按钮伪装成 Tab** `[MUST]`。
2. **Hierarchical Stack + Top Toolbar（层级下钻）**：主列表 → 详情页逐级推进，左上角使用 `<` 返回图标（不写多余“Back”字样，不给返回箭头套圆圈线框）。
3. **Split View + Sidebar（宽屏多栏）**：Regular 宽屏（`>= 900px`）自动切换左侧粘性 `Sidebar`（≤2 级树），隐去移动端顶部/底部悬浮玻璃栏。

---

## 2. 已验证的原生风格悬浮导航组件（可直接复用资产） `[DEFAULT]`

[assets/ios-ui-kit.css](assets/ios-ui-kit.css) 与 [assets/ios-ui-kit.js](assets/ios-ui-kit.js) 已沉淀以下通过多视口实测的原生风格组件：

### 2.1 紧凑悬浮底部胶囊 Tab Bar（WebGL Liquid Glass）
- **尺寸比例**：外框宽度 `min(calc(100% - 40px), 348px)`（避免过宽贴边），高度 `58px`，内边距 `4px`，圆角 `29px`（`"rounded"` 光学引擎）。
- **内部交互**：`IOSUIKit.initSlidingTabBar` 驱动连续滑动胶囊指示器 `.tabbar-indicator`（`--tab-idx`）+ 双层触控 `.tab-btn`；激活项使用 `--sys-blue`（图标与标签同色），竖屏上下排布、标签简短清晰（绝不做无标签纯图标 Tab Bar）。
- **Accessory / Prominent Tab** `[CONTEXTUAL]`：如需持久附属条（如媒体 MiniPlayer）可在底栏上方挂接并随滚动最小化；最右侧可按任务设独立搜索或核心动作入口；创建按钮仍是动作，不伪装成导航Tab。绝不把单页一次性动作塞进全局 Accessory 槽 `[MUST]`。

### 2.2 三区浮动顶栏、Large Title 收起与圆形玻璃动作球
- **三区网格（`.ios-toolbar`）**：`Leading`（返回 / 视图动作；品牌仅在有识别价值时）、`Center`（`.tb-title` 紧凑标题）、`Trailing`（操作按钮/菜单入口）。
- **Large Title 动态收起与 Scroll Edge**：通过 `IOSUIKit.initChromeObservers` 监听标题哨兵 `#titleSentinel` 与滚动阈值：首屏 `34px`（`2.125rem`）大标题滚出视口后，`body.is-title-collapsed` 平滑显露顶栏 `17px Semibold` 居中标题；页面下滚后 `body.is-scrolled` 淡入 `.scroll-edge-top` 顶部隔离遮罩，避免滚动正文干扰顶栏控件。
- **圆形动作球（`.lg-lens--circle`）** `[CONTEXTUAL]`：当移动视图确实需要高频悬浮动作（如全局快速新建 `+`、视图工具菜单 `···`、或沉浸画布上的单点控制）时，置于 `.tb-trailing` 并挂载 `IOSLiquidGlass.mount(..., "circle")`，自动获得 `3×–4×` 超采样 WebGL 折射与矢量 `.lg-orb-rim` 高光环；**禁止强迫所有无需求页面在右上角永久固定一颗无用主题切换球**（主题默认跟随 `prefers-color-scheme`，除非用户主动要求切换预览）。

### 2.3 Toolbar 分组与混排铁律 `[MUST]`
1. 相关高频图标共享同一胶囊底，整栏建议 **≤3 个胶囊组**；
2. **严禁将纯文本按钮（如 `选择` / `编辑`）与图标按钮放进同一个胶囊底**；多个文本按钮各自独立成胶囊；
3. 整个 Toolbar 至多 **1 个 `.is-prominent` 着色主操作**，置于 Trailing 尾端；Window 标题简短，二级下钻页不用 Brand Logo 霸占居中标题位。

---

## 3. 搜索（Search）四定位与软键盘避让 `[CONTEXTUAL]` + `[MUST]`

| 放置策略 | 适用场景 | 交互细节 |
|---|---|---|
| **底部 Toolbar 搜索** | 无 Tab Bar 的单手列表应用（邮件/备忘录） | 同栏 >2 个其他按钮时收起为放大镜，点击展开并随软键盘抬升 |
| **顶部 Toolbar 搜索** | 底部已被卡栈或播控区占用 | 置于顶栏；桌面 Split View 放在顶栏右侧或 Sidebar 顶部 |
| **Tab Bar 专用 Search Tab** | 多板块全局检索 | 探索型用标准 Tab；直达型用右侧 `Prominent` 独立按钮 |
| **内容区 Inline 搜索** | **仅筛选当前列表**或存在多独立列表（如记录索引页 `.search-bar-wrap`） | 紧贴目标列表顶部排布，清晰传达局部作用域 |

- **组件四要素** `[DEFAULT]`：放大镜图标 + 表意占位符 + 输入后显示的清除按钮 `.search-clear`（`×`）+ 聚焦后显示的取消按钮 `.search-cancel`；无结果时**必须回显搜索词并给出清楚条件提示**，禁止整页白屏 `[MUST]`。
- **软键盘避让** `[MUST]`：底部固定搜索或悬浮底栏必须通过 `window.visualViewport` 同步 `--kb-offset`（已内置于 `IOSUIKit.initChromeObservers`），防止手机虚拟键盘遮死输入框。

- **验收方法**：检查所有顶/底栏按钮热区 `≥44×44px`；滚动核验 Large Title 收起与 Scroll Edge 介入；在 `900px` 断点验证移动悬浮栏与桌面 Sidebar 无缝切换；测试 Inline 搜索无结果空态与键盘焦点可达性。
- **参考来源**：[HIG Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars) · [HIG Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) · [HIG Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)

## 4. 可选滚动形变 `[CONTEXTUAL]`

长内容与沉浸浏览可启用 [scroll-chrome.md](scroll-chrome.md) 的独立模块；静态导航仍为合法默认。它处理实际宽度、前景重组、方向防抖、反向展开、焦点与安全区，不替换原有滑动Tab与双层触控实现。
