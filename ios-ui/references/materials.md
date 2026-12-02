# 材质层级、Liquid Glass 默认立场与降级策略（Materials）

- **加载条件**：页面包含悬浮导航栏（Tab Bar / Toolbar）、悬浮动作球、Popover/Sheet 材质或滚动边缘隔离时读取。
- **跳过条件**：纯实色静态内容页且无任何悬浮控制层时跳过；挂载或调试 WebGL 折射引擎需再读 [liquid-glass.md](liquid-glass.md)。

---

## 1. 个人默认设计立场：高表现力 Liquid Glass `[DEFAULT]`

- **默认追求真实光学表现力**：本 Skill 首先服务于作者个人审美立场——悬浮控制层默认追求**高通透、明显真实折射、光学厚度明暗（`roll`）、轻度色散及光滑方向性镜面高光**的 WebGL Liquid Glass（直接挂载 [liquid-glass.js](liquid-glass.js) 与 [assets/ios-ui-kit.css](assets/ios-ui-kit.css)），允许用户主动覆盖，但**绝不主动退回平庸半透明毛玻璃**。
- **严禁借规范或克制之名降级** `[MUST]`：禁止以“设计克制”、“Regular 材质保护”或“Apple HIG 官方建议”为由，将本该使用真实光学折射的悬浮控制层降级为 `rgba(..., 0.78)` + CSS `backdrop-filter` 普通毛玻璃。内容区域可以克制，但悬浮光学材质与交互动效必须具有真实技术表现力。
- **可读性保护的正确手段**：背景文字可辨认本身不是缺陷；仅当前景实际受到干扰时，通过 **滞后自适应前景（`.is-dark-bg` / `.is-light-bg`）**、**边缘曲率与中心明暗微调**以及必要的 **局部前景保护 / `Scroll Edge Effect` 隔离层**核验对比度（见 [glass-readability.md](glass-readability.md)）（正文 ≥4.5:1，大字与核心图标 ≥3:1），而不是把玻璃调厚调糊变成塑料磨砂板。

---

## 2. 两套材质系统与绝对边界 `[MUST]`

- **Liquid Glass（仅限悬浮 UI 控制层）**：Tab Bar、Top/Bottom Toolbar、悬浮动作按钮（`.lg-lens--circle`）、Popover、Sheet Chrome 等悬浮交互层。
- **Standard Surfaces（内容层专用）**：页面主画布、列表行（含 `Inset-Grouped`）、次级章节卡片与数据区只使用实色语义表面，**内容层禁止使用 Liquid Glass 或 `backdrop-filter`**。
- **严禁玻璃叠玻璃（Glass on Glass）**：位于 `.lg-lens` 悬浮栏内部的按钮、Tab 指示底托（`.tabbar-indicator`）与按压光环（`.tactile-halo`）必须使用纯透明/半透明矢量渐变填充或实色过渡，**严禁再嵌套第二层 `backdrop-filter` 或第二层 WebGL 画布**。

---

## 3. HIG Regular / Clear 情境与 Scroll Edge `[CONTEXTUAL]`

- **`Regular` vs `Clear` 语义校准**：在文字或图表密集穿行的底栏与工具球上，通过 `liquid-glass.js` 的中心柔和散射（`clarity` 渐变）与自适应前景维持可读性；当底部为大面积照片/视频等富媒体且前景粗重明亮时，可结合保护性暗化渐变（scrim）保留背后画面细节。同一控制栏内不混用两种视觉密度。
- **Scroll Edge Effect（仅分离悬浮 UI 与滚动内容）**：仅当可滚动正文或图表会从固定顶部工具栏下方穿过时启用 `.scroll-edge-top`；静态无遮挡页面不将其作为装饰性渐隐。可选风格包括 `automatic`（多控件/密集正文）、`soft`（轻量渐进过渡）或 `hard`（桌面/分栏硬边缘对齐），同一视图保持单一风格。

---

## 4. 兼容性与无障碍降级路径 `[MUST]`

CSS `backdrop-filter` **仅作为明确的兼容性降级路径**，不得宣称为 Liquid Glass：

| 运行环境 / 媒体查询 | 实际渲染路径 | 必须满足条件 |
|---|---|---|
| **WebGL 1 正常挂载** | `<canvas>` 实时折射（`.lg-lens.is-lg-ready`） | **必须清除**宿主 `background`、`border-color` 与 `backdrop-filter: none`，否则降级底会遮死 WebGL 画布 |
| **无 WebGL / 着色器失败** | `.lg-lens` 默认 CSS `backdrop-filter: blur(20px) saturate(175%)` + `--lg-fallback` | `html.lg-fallback` 保留清晰轮廓与对比度 |
| **不支持 `backdrop-filter`** | `@supports not (backdrop-filter: ...)` 退回实体 `--lg-solid` | 不依赖透明背景维持可读性 |
| **降低透明度 (`prefers-reduced-transparency: reduce`)** | 强制 `!important` 退回 `--lg-solid` + `0.5px` 分隔描边 | 同步 `display: none !important` 隐藏 `<canvas>`、`.lg-orb-rim` 并移除 `.scroll-edge-top` 模糊 |
| **增强对比度 (`prefers-contrast: more`)** | 追加 `outline: 1.5px solid var(--lg-ink)` | 提高边界可辨识度 |

---

## 5. 玻璃退化反模式清单（禁止复现） `[MUST]`

1. **假毛玻璃冒充 Liquid Glass**：仅使用 `rgba(28, 28, 30, 0.78)` + CSS `backdrop-filter: blur(20px)` 即宣称完成液态玻璃（零背景折射、零方向性曲率高光）。
2. **挂载后未清掉降级底**：`liquid-glass.js` 挂载成功添加 `.is-lg-ready`（或实例 `readyClass`）后，宿主未设置 `background: transparent; backdrop-filter: none;` 导致画布被遮盖或双重模糊。
3. **以可读性为名毁掉光学通透度**：整体调高 `bodyTint` 不透明度或拉满全盘模糊权重，导致穿过玻璃的图形轮廓与折射弯折完全消失。
4. **低精度圆片颗粒感与双光圈**：对 `44×44` 圆形玻璃球使用 `dpr <= 2` + 8-bit `u_mapTex` + CSS `border-radius: 50%` 裁剪，或在叠合 SVG `.lg-orb-rim` 时仍保留 WebGL 亚像素尖锐 `lip` 产生重边。

- **验收方法**：用真实彩色图表/图文滚过玻璃区域截图核对边缘弯折与高光，再分别验证 `reduced-transparency` 与 `no-webgl` 两条降级路径。
- **参考来源**：[HIG Materials](https://developer.apple.com/design/human-interface-guidelines/materials) · [HIG Scroll views](https://developer.apple.com/design/human-interface-guidelines/scroll-views#Scroll-edge-effects) · [WWDC25/219](https://developer.apple.com/videos/play/wwdc2025/219/)

小尺寸高光校准只影响小圆片与短胶囊的镜面项及SVG峰值/覆盖，不统一削弱大型玻璃；材质与尺寸策略见 [liquid-glass.md](liquid-glass.md)。背景形变保持明显，不能以“克制”替代前景干扰判断。
