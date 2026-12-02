# 数据可视化、图表交互与诚实空态（Data Visualization）

- **加载条件**：页面包含趋势柱/折线/面积图、分段比例条、时间轴散点、圆环/进度条、摘要 KPI 或触控滑读（Scrubbing）交互时读取。
- **跳过条件**：纯常规列表、设置表单或媒体播控且无数据图表时跳过。

---

## 1. 先选形式与诚实空态 `[DEFAULT]` + `[MUST]`

- **何时用图表 vs 纯数字/列表** `[DEFAULT]`：用图表揭示随时间变化的趋势、对比或结构占比；仅有 2–3 个静态指标时直接排大号数字 + 结论；需精确逐行查找明细时使用可排序列表/索引。
- **摘要先行 + 渐进披露** `[DEFAULT]`：主画布先给出一句话结论或核心大号数字（加 `.num-tabular`），再呈主图表；通过 `.segmented` 切换时间粒度或维度，不把全部维度同时硬挤进一张图。
- **无数据时诚实展示空态** `[MUST]`：当用户切换至暂无记录的历史日期、未来日期或无匹配筛选结果时，必须诚实显示明确空态说明（并可提供如 `回到今日` / `清空筛选` 恢复操作），**严禁为填满图表或卡片而静默伪造假数据或回退展示其他日期的数据冒充当天数据**。

---

## 2. 轴尺诚实、比例控制与交互式比例图例 `[MUST]` + `[CONTEXTUAL]`

1. **优先常见可读图表** `[DEFAULT]`：首选柱状图、折线/面积图、时间窗口图与线性比例条；避免装饰性 3D 饼图或复杂雷达图。
2. **轴尺比例诚实** `[MUST]`：
   - **柱状图 Y 轴必须从 `0` 开始**，禁止截断基线制造虚假视觉落差；
   - 仅关注窄幅波动的连续折线图可使用动态域（Dynamic Domain），但必须显式标注上下限刻度值；
   - 弱化辅助网格线与坐标轴颜色，保证数据主体视觉权重最高。
3. **比例彩条 + 交互图例底座（`.legend-rail-group`）** `[CONTEXTUAL]`：当需要展示多阶段/多分类占比（且可能按分类高亮主图）时，采用顶部紧凑比例彩条 `.legend-ratio-bar` + 下方细竖线分隔的连续图例底座 `.legend-rail`；仅在用户激活单项筛选时淡入滑动底托 `.legend-rail__thumb` 并弱化主图其余类别，**保留每项真实数值与占比，不拆成 4 个独立边框大按钮**。
4. **单列宽幅图表尺寸约束** `[CONTEXTUAL]`：在桌面端单列纵向章节中展示宽幅走势/时相图时，应设置合理 `max-width`（如 `520px`–`680px`），防止在 `1440px` 宽屏被无节制横向拉伸变形。

---

## 3. 触控滑读防遮挡、多通道编码与读屏等价 `[MUST]` + `[DEFAULT]`

- **顶部固定读数（防拇指遮挡）** `[DEFAULT]`：按住图表左右滑读（Scrubbing）时，将高亮时间点与实时数值固定展示在**图表上方独立读数区**（加 `aria-live="polite"` 与 `tabular-nums` 防数字抖动），不要把 Tooltip 浮标放在手指正下方。
- **非色盲单依赖与区域色义** `[MUST]`：尊重地区色彩惯例；堆叠柱段间保留 `1–2px` 间隙或亮度分层，多系列折线配合点形或线型差异与清晰图例。
- **屏幕阅读器与键盘等价** `[MUST]`：所有 `<svg>` / `<canvas>` 图表必须提供完整文字结论 + 语义化隐藏数据表（`.sr-only` `<table>`）或支持键盘 `ArrowLeft` / `ArrowRight` 逐点播报（注意：内联主图 `<svg>` 使用 `path/circle/rect/line` 原生属性可自动被 `liquid-glass.js` 采样折射）。

- **验收方法**：核查柱状图零基线比例；切换无数据日期确认显示诚实空态；窄屏拖动与键盘左右键核验顶部读数区不遮挡曲线且数字不跳动；核验桌面端图幅不过度拉扁变形，并验证读屏隐藏 `<table>` 完整。
- **参考来源**：[HIG Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data) · [HIG Charts](https://developer.apple.com/design/human-interface-guidelines/charts) · [HIG Color#Inclusive-color](https://developer.apple.com/design/human-interface-guidelines/color#Inclusive-color)
