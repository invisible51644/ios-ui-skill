# 原生控件语义、集合型控件与图标克制（Controls）

- **加载条件**：实现按钮、等宽操作组、液态玻璃开关、集合型筛选/周历/图例条、滑块、进度条、媒体播控条或引入图标时读取。
- **跳过条件**：纯静态展示文本或无表单/控件交互时跳过。

---

## 1. 集合型控件与格式塔共同区域（Gestalt Common Region） `[DEFAULT]`

**同一互斥集合默认采用共同区域，避免无意义的独立描边碎片。** 属于同一互斥集合或连续序列的选项，优先放入共享的中性底座，用唯一平滑滑动底托表达选中；可独立增删的标签、多选筛选与特殊业务编码不硬套此结构（现成样式与 JS 控制器见 [assets/ios-ui-kit.css](assets/ios-ui-kit.css) 与 [assets/ios-ui-kit.js](assets/ios-ui-kit.js)）：

| 语义场景 | 正确控件形态与复用资产 | 禁止复现的反模式 |
|---|---|---|
| **有限互斥选项卡**<br>（指标、周期、分类筛选、单位、外观等 `2–5` 项） | `.segmented` + `IOSUIKit.initSegmentedControl` + `initPressFeedback`：共享连续中性底座 `--seg-track` 与唯一滑动中性底托 `--seg-thumb`，纯文字或纯图标等宽排布；按压未选项仅提供暂态底色，松手才移动底托；按压已选项仅轻微加深底托亮度 | 多个独立边框胶囊（Chips）；用实心蓝底白字高亮普通分段项；按下未选项时立即把选中底托滑走 |
| **七日连续周历**<br>（跨天数据切换） | `.week-cal__capsule` + `IOSUIKit.createWeekCalendar` + `initPressFeedback`：**完整单胶囊同时包住星期文字、日期数字与底部数据圆点**；唯一滑动圆角底托 `.week-cal__thumb`（`24px`）将星期与日期作为一个整体共同选中，未选项零背景 | 每日套独立小灰方块；只给日期数字套圆圈而把星期标签留在底座外 |
| **比例图例兼可选高亮筛选**<br>（分段结构图例） | `.legend-rail-group`：顶部比例彩条 `.legend-ratio-bar` + 下方细竖线分隔多列图例（保留每项数值与占比）；**仅在激活筛选时**淡入 `.legend-rail.has-filter .legend-rail__thumb` 滑动底托 | 保留 4 个独立带边框大按钮；或为了形式统一删掉图例关键数值 |
| **顶级栏目切换** | 悬浮紧凑 Tab Bar（`.ios-tabbar`，带 `data-glass-press data-glass-press-local` 局部激活）或桌面 Sidebar | 用 Segmented Control 顶替跨页面顶层导航 |

---

## 2. 按钮层级体系与同级等宽操作组 `[DEFAULT]` + `[MUST]`

- **四级样式** `[DEFAULT]`：
  1. **`Prominent`（`.ios-btn--prominent`）**：`--btn-primary-bg` 配 `--btn-primary-fg`，优先突出当前区域真正的主操作，避免同级竞争（**禁止附加蓝色 `box-shadow` 发光阴影**）；
  2. **`Tinted / Soft`（`.ios-btn--soft`）**：低不透明度填充 + `--link-fg`；
  3. **`Gray / Neutral`（`.ios-btn--neutral`）**：中性灰色填充；
  4. **`Plain / Borderless`（`.ios-btn--plain`）**：无底框纯文本按钮或图标按钮。
- **同级操作组秩序（等宽等高 vs 标签例外）** `[DEFAULT]`：
  - **横向并排同级操作**使用 `.ios-action-row`（`grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 10px`），子按钮 `.ios-btn` 自动等宽等高（`min-height: 48px`）、边界齐整；
  - **纵向堆叠主/次操作**使用 `.ios-action-stack`（全宽 `min-height: 48px`）；
  - **筛选/多选标签例外**：`.ios-chip-row > .ios-chip` 保持按内容宽度自适应，不强行拉成等宽。互斥选项仍优先使用 `.segmented`。
- **按压反馈规范** `[DEFAULT]`：加载 `ios-press-feedback.js` 并调用 `IOSUIKit.initPressFeedback()` 后，普通按钮按压仅改变填充色或亮度（如 `--btn-primary-bg-pressed`、`--fill-secondary`），**不整颗缩放、不玻璃化**，松手恢复静止色且仅提交一次点击。
- **白色主 CTA 适用边界** `[CONTEXTUAL]`：在深色画布、高饱和渐变或摄影/视频 Hero 上，实心 `#FFFFFF` 配 `#111111` 文字是合法高对比主 CTA；在纯白 `#FFFFFF` 画布上禁止做无描边仅靠弱投影的白底按钮。
- **危险动作禁令** `[MUST]`：严禁将“删除 / 清空 / 注销”设为实心蓝底或最高权重 `Prominent` 按钮；行内破坏性动作使用 `.ios-btn--destructive-text`。异步提交等待时直接在按钮内切 Spinner + 进行中动词并设 `aria-busy="true"`。

---

## 3. Switch（液态玻璃弹性开关）vs 独立 Toggle Button `[MUST]` + `[DEFAULT]`

- **严格按所在容器选型** `[MUST]`：
  - **列表行内（Settings / 分组表单）** → 使用 **Switch 滑动开关**（`.ios-switch`，`<button type="button" class="ios-switch" role="switch" aria-checked="true|false" aria-label="...">`），开启态用 `--switch-on`；禁止孤立摆在自由空白处或工具栏中。
  - **列表外部（图表辅助线、收藏星标、信息说明、排序开关）** → 使用 **Toggle Button**，绑定 `aria-pressed="true|false"`。
- **液态玻璃弹性开关接入（`ios-liquid-switch.js`）** `[DEFAULT]`：
  - **加载条件与顺序**：页面包含 `.ios-switch` 且需要完整液态玻璃按压/拖拽体验时加载，顺序为 `ios-shapes.js` → `liquid-glass.js` → `ios-ui-kit.js` → `ios-liquid-switch.js`。
  - **调用方法**：批量调用 `IOSUIKit.initLiquidSwitches(root)`，或单控件调用 `const ctrl = IOSUIKit.setupLiquidSwitch(el, { onChange(val, ctrl) {} })`。控制器提供 `ctrl.value`、`ctrl.state`、`ctrl.setChecked(next, { animate })`、`ctrl.toggle()`、`ctrl.refreshColors()`、`ctrl.destroy()`。
  - **六阶段状态机与业务解耦**：内部维护 `idle → pressed → dragging → settling → restoring`（及 `cancelled` 回退），**业务层只需监听 `aria-checked` 与标准 `change` 事件（或 `onChange`）**，始终只见布尔值。
  - **手势、键盘与降级**：快速轻点在松手立即提交布尔值与轨道颜色，以200ms并行位移、紧凑玻璃形变及恢复；不等待完整膨胀；按住保持玻璃超越轨道高度；拖拽 1:1 跟踪并实时混色轨道与刷新折射；甩动按速度投影落位，慢拖停顿回退原态；`pointercancel` 回到手势前状态不触发 `change`；支持 `Space` / `Enter` / `ArrowLeft` / `ArrowRight`。无 WebGL 退回 CSS 玻璃，`prefers-reduced-transparency` 退回膨胀实心圆钮，`prefers-reduced-motion` 切换为过阻尼零过冲。
- **独立图标 Toggle 的默认反馈与形态切换** `[DEFAULT]`：采用 `IOSUIKit.setupTactileButton` 双层光学底托 + 图标描边/实心协同切换（如 `star` → `star-fill`、`info` → `info-fill`、`target` → `target-fill`），严禁仅靠颜色微调区分两态；若放在独立玻璃圆钮/短胶囊内，叠加 `data-glass-press` + `IOSUIKit.setupGlassPress` 实现容器自身膨胀提亮。

---

## 4. 进度条、表单滑块与媒体播控条三分法 `[MUST]`

| 控件类型 | 适用场景 | 视觉与交互结构 | HTML 语义与热区 |
|---|---|---|---|
| **Progress Bar（只读）** | 目标完成度、上传/下载进度 | 连续圆角实线槽道 `.ios-progress`（`6px` 高，**无圆点拇指**） | 原生 `<progress value max>`；严禁套 `<input type="range">` |
| **Form Slider（表单调节）** | 目标设定、音量、亮度、数值区间 | `.ios-range-wrap`：**静止态即带清晰可见圆拇指（`24px`）** | 原生 `<input type="range">` + `≥44px` 透明热区 + `touch-action: pan-y` |
| **Media Scrubber（播控条）** | 音视频播放进度（空间紧凑） | `.ios-range-wrap.is-scrubber`：静止收细隐去圆点；`:hover` / `:active` / `:focus-visible` 显露拇指并加粗轨道 | 同上，并在两侧提供 `tabular-nums` 当前/剩余时间 |

---

## 5. 图标体系与克制准则 `[MUST]` + `[DEFAULT]`

1. **许可与零 CDN 来源** `[MUST]`：使用 MIT/ISC 开源矢量图标库（如 `@phosphor-icons/core` 或 `lucide`），将所需图标路径内联进项目（可用 `IOSUIKit.createIconRegistry` 统一注入）并完整保留许可证声明；**严禁打包或未经授权复制 Apple SF Symbols 专有矢量；严禁使用 Emoji、彩色 Unicode 表情、颜文字或临时文字符号充当功能性图标。缺资源时补充并检验高质量矢量，不得回退；避免粗糙的临时线稿。**。
2. **字重与样式分工** `[DEFAULT]`：
   - 底部导航 Tab / 桌面侧栏使用视觉分量明确的 `-fill` 实心图标；
   - 顶部工具圆球、返回/步进箭头与搜索使用清晰线性或 `-bold` 图标；
   - 详情页头部等**确实需要图标徽章**的场景，优先用饱满图形（非细瘦人体剪影）配中性黑白灰圆形底托，禁止随意给列表每行套五颜六色底块。
3. **无图标克制原则** `[DEFAULT]`：对于高频扫读的原始/历史索引列表，当文字分类本身已足够清晰直白时，**“无图标”往往是最高级干净的方案**，绝不为凑齐“图标+标题”两栏而硬塞装饰图标。
4. **触控热区** `[MUST]`：所有可点击按钮与纯图标动作实测热区 ≥`44×44px`，纯图标按钮必须具备明确 `aria-label`。

- **参考来源**：[HIG Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) · [HIG Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles#iOS-iPadOS) · [HIG Sliders](https://developer.apple.com/design/human-interface-guidelines/sliders) · [HIG Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)

## 6. 图标光学重量与内部空间 `[DEFAULT]` / `[CONTEXTUAL]`

- 同一工具组先统一图标家族、端点与连接方式；22px 外框不保证视觉同重。比较实心面积、内部留白与线宽，对细长形体可小幅放大、对实心块可略缩小。常见 20–24px 线性图标以约 1.7–2px 线宽起步；尺寸、图标家族和前景对比决定最终值，不把此范围当固定规范。
- SVG 保持原 viewBox 比例；箭头、播放三角等允许轻微光学位移，先并排目视而非对每个图标写随机偏移。不要全局加粗 path 或用 text-shadow 伪造重量。
- Chevron 是次要下钻提示，通常小于主图标、灰度更轻；选择确认用勾，展开/收起用方向变化，操作不加装饰 Chevron。保持 RTL 语义；可复用 `.ios-chevron`，需要更大触控区时放在行按钮内。
- 行内建立“前导内容 / 主文字 / 值与配件”的顺序。分隔线由当前行主文字起点对齐（`--row-text-inset`），不因为参考页有图标就写死 68px。多行列表按主文本结构调整，不强求所有场景相同行高。
- 热区 ≥44px 与视觉尺寸分开：小视觉按钮用足够大的外层按钮/标签，圆形玻璃背景不得被拉成长方形；不要伪元素热区侵入相邻操作。触控需求优先于桌面紧凑预设。

验证夹具：[press-feedback.html](../tests/press-feedback.html)、[list-groups.html](../tests/list-groups.html)。


## 开关局部光学与有界弹性修复

`[MUST]` 使用随包 `ios-liquid-switch.js`，不要复制旧 `raw * 0.32` 逻辑或以全页 `IOSLiquidGlass.rebuild()` 驱动开关。控制器自动创建自己的 DOM 局部光学场景，允许放在全局场景之外的 Sheet / 原生 Modal 中，无需业务层搬动面板或消息 DOM。

- 有效行程中滑块位移与本地手指位移 1:1；端点外采用 `L × (1 − exp(−d/L))` 渐增阻力，默认 `L=4 CSS px`，`maxElasticOffset` 只允许在 0–4px 内调整。无论指针移动多远，中心不会超出端点 4px。
- 对 spring 位置、有限速度输入和最终膨胀/速度拉伸轮廓分别限界：默认横向完整轮廓最多超出轨道 10px，纵向最多 6px。达到边界时保留轻微回弹；不能禁用拖动、关闭玻璃膨胀或裁掉整个动画来通过测试。
- 指针向量经过祖先 2D transform 的逆矩阵换算；嵌套滚动与 2D 缩放/旋转不改变本地行程。透视/3D 投影不在此近似模型覆盖范围，需另验。
- `controller.state` 新增 `travel`、`elasticLimit`、`bounds` 供连续交互测试；仍保留 `phase/x/velocity/morph/value/material`。`refreshColors()` 在外部自定义局部样式变化后重采真实背景；`destroy()` 会回收局部光学资源。

## 设置行的稳定尾部区域

`[MUST]` 左侧文字可换行、尾部 accessory 不收缩且始终沿内容尾边对齐。多个尾部值和 chevron 合并在一个 `.ios-row__trailing`，不要依赖文本自然宽度、手写空格或给每行不同 margin。示例：

```html
<div class="ios-row">
  <span class="ios-row__content">接收新消息时保留消息内容预览</span>
  <span class="ios-row__trailing">
    <button class="ios-switch" role="switch" aria-checked="true"
            aria-label="消息内容预览"></button>
  </span>
</div>
<div class="ios-row">
  <span class="ios-row__content">消息保留时间</span>
  <span class="ios-row__trailing"><span>永久</span><span data-ios-icon="chevron-right" aria-hidden="true"></span></span>
</div>
```

CSS 文字区 `flex:1 1 0;min-width:0;overflow-wrap:anywhere`，尾区 `margin-inline-start:auto;flex:0 0 auto`，兼容 RTL。单个直接子开关、`.row-value` / `.ios-row__value` 或 chevron 也自动尾推；新结构优先使用显式 content/trailing，避免给图标或状态误加文本伸缩规则。不能用固定行高裁切动态字体。


## 功能矢量资产与审计 `[MUST]`

`ios-icons.js` 内置同一家族的开源矢量，统一 24×24 viewBox、圆端点/连接与 1.8px 线宽；`reply/copy/delete/forward/more/close/search/check/quote` 等完整覆盖常见操作，不是只修某三个符号。遵循系统符号的语义及光学平衡，不声称这些 SVG 是 SF Symbols。

```js
IOSIcons.svg('reply');                       // 内联字符串；未知名称抛错
button.append(IOSIcons.create('reply'));     // 装饰图标，按钮自己有名称
IOSIcons.render(document);                  // [data-ios-icon="reply"]
const issues = IOSIcons.audit(document);    // 功能图标槽与纯符号按钮
// 新图标须是审核过的 24×24 SVG；不能用文本/Emoji 补洞。
IOSIcons.register('custom-action', vettedSVG);
```

审计拒绝功能图标槽内文本/Emoji、缺失矢量及纯符号功能按钮。它不替代视觉检查：需并排检查尺寸、光学重量、线宽、基线与深浅色对比。消息正文、`data-ios-content="emoji"` 的反应区域、`data-react/data-emoji/data-toggle-react` 按钮是内容例外；用户头像另明确标识内容。普通纯文字操作不要求硬添图标。


## 开关轻点节奏与水晶材质（switch-tempo-crystal.1）

只调整开关，菜单、悬浮岛、导航与玻璃按钮参数不变。

- `tapping` 是独立轻点路径：未拖动且松手前按住不足140ms，松手同步提交 `aria-checked` / `change` 和轨道色。200ms 时间轴中位移采用单调三次 ease-out，轻微玻璃形变与恢复并行，峰值约0.55；不经过“完整膨胀 → 落位 → 收缩”的等待链。实际显示结束会有一个采样帧量化，应记录实测值，不以常量声明时长通过。
- 按下初段先进入轻微形变，超过140ms持续按压自动完整膨胀；超过原有拖动阈值则立即进入完整拖动路径。长按/拖动仍使用既有混色、局部采样、速度投影、弹簧吸附及恢复。再次按压立即接管当前位置和形态，清除当前轻点时间轴；不排队执行，也不使用等待 morph 到0.92的延迟任务。
- Enter、方向键、辅助点击及带动画的 `setChecked` 也采用即时提交路径；按住 Space 仍可呈现完整形态。`setChecked(...,{animate:false})` 和取消/销毁会清理轻点时间轴；`ctrl.state.phase` 增加 `tapping`，其余字段不变。
- 开关 mount 显式传 `opticalPreset:'switch-crystal'`，且仅在 `localScene + continuous` 分支生效：高锐利透射、饱和度1、低中性 tint、较窄的模糊核和柔和方向性高光。绿色/灰色来自实际轨道纹理，不是玻璃固有填充；玻璃 Canvas 仍按几何覆盖，不靠整体 opacity 变透明。
- 根据实际轨道 pill 的边界，把轨道外区域的折射强度平滑收敛，保留轨道内明显的放大/弯曲，并让膨胀部分显示实际周围表面。不是固定色环或预制绿色贴图。局部场景、不透明面板隔离、中心4px弹性及完整轮廓边界保持原约束。

原完整轻点形态断言与新需求冲突，原文件保留在 `tests/baseline/press-feedback-before-tempo.mjs`；现行检查将该断言改为紧凑轻点形态，并让两个等待状态的条件识别新增 tapping 路径；原反向结果、单次 change 计数与完整长按/拖动断言不变。没有删除长按、取消、速度、计数、边界、局部采样或其它组件检查。
