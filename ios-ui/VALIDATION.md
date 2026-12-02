# 验证范围与证据

> **分发说明（安装包）**：本文引用的 `tests/evidence/`、`tests/baseline/`、`tests/*.mjs` 与 `scripts/` 仅存在于完整开发工作区，不随 `ios-ui-skill-v3.3.0-candidate-minimal.zip` 安装包分发。在安装包内这些引用点为空，属设计内行为，不影响 Skill 运行；如需复跑证据与自动化检查，请改用完整开发包 `ios-ui-skill-v3.3.0-candidate-switch-tempo-crystal.zip`。

## 2026-12-02 · english-edition.1（语言层更新）

- `SKILL.md` 与 16 份面向 Agent 的 `references/*.md` 已译为英文；`[MUST]` / `[DEFAULT]` / `[CONTEXTUAL]` 数量、代码块、行内代码、链接路径与数值经脚本逐文件比对一致。
- 所有非 Markdown 运行资产（175 文件）与 v3.2.0-candidate 逐字节一致；光学、几何、物理与默认参数未改动。
- 因此下文的 757/757 浏览器结果仍适用于本版本；本轮未重复运行浏览器套件，只做翻译一致性、打包完整性与中英文生成对照。
- 中文原文保留在 `docs/zh-CN/` 与标签 `v3.2.0-candidate`，不作为第二个 Skill 分发。

## 2026-12-02 · switch-tempo-crystal.1

- **757/757 项浏览器检查通过**：新增节奏18/18、材质8/8；按压48/48、列表39/39、光学65/65、真实应用开关389/389、菜单180/180、聊天10/10全部复验。见 [本轮逐项记录](tests/evidence/switch-tempo-regression.json)、[专项对照页](tests/switch-tempo.html) 与 [截图证据](tests/evidence/index.html#switch-tempo)。数学13项及分发完整性由 `scripts/validate.py` 另验。
- 快速轻点的状态与实际计算轨道颜色在原生 pointerup 同步提交；200ms并行时间轴在本次393px / DPR2触控仿真中，首个 idle 的 rAF 实测浅色 **224.6ms**、深色 **227.2ms**。记录的是松手到观察到收尾的时间，含绘制/采样帧量化，不是只读取时长常量。紧凑形变、单调位移、6次中途反向即时状态及单次change计数均通过。快速输入按25ms事件时间戳顺序派发，避免自动化协议往返延迟被误算为用户长按；持续按压、慢拖和松手回弹使用独立原生输入。
- 长按/拖动仍保留完整膨胀、连续实际局部折射、1:1跟手、速度投影与弹簧恢复；局部场景隔离、4px中心弹性界限、完整轮廓几何界限和不透明面板遮挡检查均保留。Sharper材质复验发现最终几何帧缓存残留，已将玻璃实际宽高/变换加入小纹理刷新键；独立遮挡像素对照回到0通道差，没有放宽原≤1阈值。
- 材质改为仅开关主动启用的 `switch-crystal`：降低固有tint、取消饱和度增强、窄模糊核，按真实轨道边界平滑收敛轨道外偏折。保留真实纹理、轨道放大/弯曲、软方向性边缘高光；不是提高整体opacity或固定色贴图。深浅色开/关四组A/B的轨道外表面误差都低于旧值65%，且实际黄色细纹变化仍产生>10通道差，详见材质记录。A/B前版使用原组件快照与未启用预设的默认引擎分支。
- 当前聊天独立HTML已同步相同的引擎与开关脚本，**CSS及其它脚本逐字节保持上一包状态**。菜单、图标、列表、形体、可读性资产及原列表/光学/应用/菜单/聊天检查模块与上一完整ZIP字节一致。旧开关和原48项检查全文快照保留在 `tests/baseline/*before-tempo*`；现行48项仅把与新需求冲突的完整轻点形态断言替换为紧凑形态，并让两个中途接管等待识别`tapping`，其它断言和旧历史证据保留。
- [当前聊天连续触控录屏](tests/evidence/chat-switch-tempo-sequence.mp4) 与 [采集记录](tests/evidence/chat-switch-tempo-recording.json)：浅/深色中实际轻点、5次连续反向、开启/关闭长按、慢拖和松手回弹。连续定时采集浏览器视口并按时间戳编码，不是挑选截图拼接。新截图入口在证据页，旧录屏和所有旧测试文件仍保留。
- 验证环境为桌面 Ego Chromium / ANGLE Metal，包含鼠标和CDP触控仿真。**尚未完成物理iPhone Safari验收**；不把桌面录制宣称为真机手感、触摸采样率或持续GPU帧率验证。

## 2026-12-02 · context-menu-icons.1

- **菜单专项 180/180 通过，聊天业务接入 10/10 通过**，见 [完整结果](tests/evidence/context-menu-regression.json)、[菜单回归页](tests/context-menu.html)、[同一聊天接入演示](tests/chat-context-demo.html)。
- 图标：MIT 内联 SVG 家族（27 个操作符号）、24×24 viewBox / 协调线宽与对齐；未知资源与含文本的自定义 SVG 明确报错，功能槽 Emoji/符号会被审计发现，消息与表情回应合法保留。当前聊天还验证了引用后聚焦输入、选定文本进入剪贴板写入调用、只删除目标消息、Emoji 回应继续工作。剪贴板写入在测试中通过可观察调用替身确认，不声称读取了系统剪贴板。
- 菜单：独立连续曲率与真实 WebGL；图标/标签列一致、仅按语义组分隔、红色危险项、实际按住填充且不缩放、外部点击不穿透、键盘方向/首尾/Escape 与焦点返回、480ms 长按/移动/触控取消、开合可中断、屏幕四边避让、200% 字体和降低动态。正常路径局部采样，不以普通设置卡片或 CSS 毛玻璃冒充。
- 光学：页面菜单随实际可见背景变色；不透明 Sheet / 原生 Modal 的菜单不受后方高饱和页面变色影响（最大通道差 ≤1）。同一个作用域内，后画的不透明 positioned sibling 也覆盖前面的蓝色文字。入场动画结束强制提交最终光学帧，避免亚像素门限残留旧帧；没有放宽差值阈值。
- 可读性：危险红色通过 `assessColor` 保留语义色，只有真实合成背景未达到阈值时才加局部保护底；普通背景无常驻白色徽章。旧黑/白自适应策略和非菜单模糊参数保持原样。菜单采用独立更柔和的 scoped blur，不改变既有导航、开关或聊天材质。
- **旧回归全部重跑**：按压 48/48、列表 39/39、光学/滚动 65/65、开关真实应用 389/389。原检查模块、数学断言、历史截图与录屏均保留；新结果分节记录，不覆盖旧历史。
- 实际渲染截图见 [证据页](tests/evidence/index.html#context-menu)：深浅色手机的页面/Sheet/Modal 静止与按压帧，及当前聊天桌面浅色、手机深色菜单截图。新交付的聊天 HTML 保留原样式前缀；只更新图标、菜单接线、上一轮已修正的开关资产和相关业务入口。
- 环境为桌面 Ego Chromium 158 / ANGLE Metal Apple M5；触控为 CDP 仿真，**仍待 iPhone Safari 真机验收**。当前可读取的参考附件是设置列表截图，未把它声称为上下文菜单逐像素匹配依据；此实现依据用户明确的菜单规范。复杂透视、混合、跨域图片、伪元素或 SVG filter 不属于通用 DOM 光栅器保证范围。


## 2026-12-02 · switch-local-optics.1 修复复验

旧 48/48 仅证明组件实验室覆盖的交互，未覆盖独立不透明面板的采样层级或极远越界；不得据此推断真实应用无缺陷。此次保留全部旧检查与证据，增加独立应用场景并重跑。

- **新增 389/389 项真实应用检查通过**：见 [完整结果](tests/evidence/switch-application-results.json)、[应用回归页](tests/switch-application.html)、[检查模块](tests/switch-application-check.mjs)。两主题 × 393px CDP 触控 / 1024px 鼠标 × 普通页面 / 不透明 Sheet / 原生 `dialog.showModal()` / 嵌套滚动与 `translate + rotate(-3deg) + scale(.88)` 父级。
- 先确认测试面板的实际计算背景不透明；后方放高饱和文字与矢量图案。按住待几何收敛后改变被遮挡页面颜色，强制重建全局源并重新采样局部源，滑块合成 Canvas 最大通道差 **≤1**；改变实际轨道中的黄色细纹则产生明显像素差，证明正常路径仍在折射实际局部内容。保留真实 WebGL，不以类名或固定色贴图作为光学通过依据。
- 双端分别超出 50px、200px 及一个视口宽度，逐帧记录拖动、反向、高速甩动、松手回弹和 `touchCancel` / `lostpointercapture`；中心位移始终在 `[-4, travel+4]`，膨胀/拉伸的完整轮廓始终位于轨道左右各 10px、上下各 6px 内。实际 2D 变换下的有效行程保持 1:1，嵌套滚动后局部光学坐标稳定。
- 稳定布局中的连续拖动前后，全局实例 `rasterCount` 不变；局部实例独立更新自己的约 `(51+92)×(31+92)×DPR²` 纹理。导航、字体变化、页面滚动等合法全局刷新不混入这一性能窗口。
- 不同文字长度与 200% 根字号下，开关 / 值 / chevron 尾部边缘保持对齐，393/1024px 无横向溢出；本轮保留原有 320/375/393/430/768/1024/1440 和横屏检查。
- **原检查重新运行且原断言未改**：按压 48/48、列表 39/39、光学/滚动 65/65；明细一起保存在新结果的 `original` 字段。数学与分发校验另运行 `scripts/validate.py`，原 `ios-ui-kit.js` 与三份 v3.1 基线夹具继续按 hash 保护。
- [连续触控录屏](tests/evidence/switch-application-sequence.mp4)：**连续采集 765 帧、约 87.5 秒**，CDP 连续定时采集浏览器视口并按实际采集时间戳编码（非手选关键帧）；覆盖两主题、四场景的轻点/长按/50与200px越界/屏幕另一端/反向甩动/回弹/取消。八段记录的逐帧几何违规均为 0，见 [录屏元数据](tests/evidence/switch-application-recording.json)。这是桌面 Chromium 的触控仿真，不是物理手机录屏。
- [截图与录屏入口](tests/evidence/index.html) 含 16 张应用关键帧（两主题、四场景、按住与 200px 越界）、原有全部截图/录屏及附带聊天 HTML 的临时接入复验截图。附带 HTML 原件和历史应用均未修改。
- 渲染环境：Ego Chromium 158，ANGLE Metal / Apple M5；原结果和新结果分别保留。**物理 iPhone Safari、真实触摸采样率/安全区/GPU 帧率仍待真机验收**；CSS 透视/3D、任意兄弟遮挡或复杂 SVG filter 不在此局部场景近似的验证范围。
- 修复过程中还纠正了局部缓存使用量化动画值而遗漏末帧、隐藏面板几何尚未产生时重复绑定形体的问题；最终检查使用实际 DOM 绘制属性和复用的 pill 形体。未降低颜色差、几何、原交互或基线光学的验收阈值。


候选版本：3.2.0-candidate。验证日期：2026-12-02。

本文件记录组件资产的独立验证，不代表任何具体应用已完成上线验收。

## 自动验证

- `node tests/run-math.mjs`：13 项数学/策略检查全部通过，覆盖自适应半径、连续角部边界、直边连接处曲率趋势、法线内偏移、圆与胶囊、尺寸/材质/曲率/亮度高光策略、大底栏参数保留、局部对比度与线性 sRGB 计算；另覆盖单/多项分组、半径封顶和高单项/空组策略。
- `tests/press-feedback-check.mjs`：**48/48 项检查全部通过**（连续复测稳定，0 失败），在真实 Chromium 156.0.8078.73（Headless CDP + SwiftShader WebGL，393×852 视口）中通过真实 `Input.dispatchMouseEvent` / `dispatchTouchEvent` / `dispatchKeyEvent` 执行。详细逐项结果见 [press-results.json](tests/evidence/press-results.json)。
- `tests/list-groups-check.mjs`：**39/39 项真实浏览器检查全部通过**（本轮全量重跑，含新增的普通卡片连续曲率与等宽操作组检查）。结果见 [list-groups-results.json](tests/evidence/list-groups-results.json)。
- `tests/browser-check.mjs`：**65/65 项回归检查全部通过**（本轮全量重跑，同时保留初版 M5 ANGLE Metal 基线记录于 [browser-results.json](tests/evidence/browser-results.json)，最新全量回归记录汇总于 [press-results.json](tests/evidence/press-results.json)）。覆盖真实 Shader、WebGL 渲染、3× 圆片/derivatives、宿主清除回退底、轮廓命中与 ResizeObserver、局部前景采样、原引擎大底栏 6 帧逐像素对照（最大通道差 ≤1）、无 WebGL/降低透明度/增强对比度、滚动阈值/微滚动/反向/焦点/降低动态/禁用恢复/末行避让/嵌套源、原触控/分段器/周历回归。
- 手机/平板/桌面布局：shapes/color/scroll/regression 页面覆盖 320/375/393/430/768/1024/1440 宽度无横向溢出；scroll 页面覆盖 844×390 横屏；color/scroll/regression 覆盖 393px 宽度 200% 根字号无横向溢出。固定视觉尺寸的 optics 夹具另以 393px 及宽屏截图检查，不把其固定图形比例当作产品文字布局验收。
- `python3 scripts/validate.py`：相对链接与资源完整性、机器路径、全部 JS/MJS 语法、数学检查、基线夹具一致性及原交互实现 `ios-ui-kit.js` 字节未改动校验。
- ZIP 检查使用同脚本的 `--zip <压缩包>`，逐文件对比解压字节与候选源；通过不代表视觉通过。

大底栏像素对照覆盖 **348×58、DPR1、393×852 视口、light/dark 两主题 × scrollY 0/420/840 三背景位置** 共 6 帧；rounded 合成 Canvas 与 v3.1 的每通道差异均保持在零/1 级以内。不能用这一结果证明所有新形体逐帧等同原生。小高光与连续形体是新分支，需要分别看截图。

## 同版本按压反馈、液态玻璃开关与形体专项

- **48 项自动检查通过**（[press-feedback.html](tests/press-feedback.html) / [press-results.json](tests/evidence/press-results.json)）：
  - **设置行与按钮按压**：按下即时进入填充态且不缩放、按住保持、松手单次提交并恢复静止色、滑出取消/滑回恢复/外部松手不触发、触摸纵向滚屏取消、连续快速点击每次仅提交一次且无卡死。
  - **分段器与周历按压与选中分离**：按下未选项仅呈现暂态按压底色而不移动选中底托，松手提交选中；按下已选分段项仅加深底托亮度。
  - **液态玻璃弹性开关**：真实 WebGL 玻璃胶囊挂载、快速轻点仍完整呈现玻璃膨胀形态（`maxMorph > 0.85`）并单次切换、长按持续膨胀超越轨道高度（`h > 31px, w > 27px`）、1:1 拖拽与实时轨道混色、中点前停顿松手回退不触发、快速甩动按速度投影落位、反向拖拽回退、`pointercancel` 回退且不误触发后续 `click`、落位中段重新抓取反转、6 次快速连续切换状态与 `change` 计数严格一致、键盘 `Space` / `ArrowLeft` 完整响应。
  - **玻璃容器按压形变与底栏局部激活**：独立玻璃圆钮（`#orbGlass`）与短胶囊（`#pillGlass`）按压时容器自身真实膨胀、内部提亮并触发实时折射重绘，按住保持激活态，松手弹性回弹至静止尺寸；底部多栏 Tab Bar（`#tabGlass`）仅局部激活当前项，不膨胀整栏。
  - **普通卡片连续曲率与同级等宽操作组**：普通内容卡片采用饱满连续曲率（`r=34px`，非胶囊、非旧版小圆角），嵌套卡片曲率自动收敛于父卡片之下（`r=25.08px < 34px`）；`.ios-action-row` 四枚并列按钮等宽等高（`72.75 × 48px`），`.ios-chip-row` 筛选标签保持按内容宽度例外。
  - **降低动态模式**：`prefers-reduced-motion: reduce` 下开关零过冲切换，内容控件按压过渡缩短至 ≤`140ms`。
- **问题排查口径（区分真实实现缺陷与测试时序）**：
  - *真实实现缺陷修复*：`ios-shapes.js` 的 `cardRadius` 原先使嵌套卡片与父卡片同触 `34px` 上限，已改为按尺寸收敛并约束在父卡片半径之下；`ios-liquid-switch.js` 原先在快速轻点中带有 `170ms` 墙钟截断导致玻璃形态不足、`setChecked(..., { animate: false })` 未清零弹簧速度、`beginGesture` 未提交尚未落位的 `pendingToggle`、`pointercancel` 后遗留 `click` 在重绘耗时超过 `350ms` 时误切换、主线程高频同步 `rebuild()` 导致拖拽/甩动帧率抖动以及降低动态带初速度微过冲，均已逐项修复。
  - *测试时序校准（未降低任何验收阈值）*：SwiftShader 软件渲染下，将按钮松手恢复检查与 Space 键按压形态检查由固定 `sleep` 改为 `waitForFunction` 等待过渡/弹簧状态，并将甩动测试的 3 次 `mouseMoved` 与 `mouseReleased` 合并为同一脉冲派发以还原真实快速甩动输入，所有断言条件保持原样。
- **真实 2× 渲染截图与连续录屏**（全部汇总于 [evidence/index.html](tests/evidence/index.html)）：
  - 液态玻璃开关深浅色 4 关键帧：`switch-light-rest.png` / `pressed` / `drag-mid` / `rebound`（及 `dark` 对应 4 帧）；
  - 玻璃容器静止、圆钮按压与短胶囊按压：`glass-light-rest.png` / `pressed` / `pill-pressed`（及 `dark` 对应 3 帧）；
  - 普通卡片与嵌套卡片：`card-light.png`、`card-dark.png`；
  - 同级等宽并列按钮：`actions-light.png`、`actions-dark.png`；
  - 设置行与分段控件按压：`rows-light-pressed.png`、`segmented-light-pressed.png`（及 `dark` 对应 2 帧）；
  - 连续交互录屏：[press-sequence.mp4](tests/evidence/press-sequence.mp4)（167 帧 H.264，涵盖开关轻点、长按、中段慢拖、玻璃圆钮/短胶囊按压回弹、设置行与分段按压）。

## 同版本分组列表专项

- `tests/list-groups-check.mjs`：39 项真实浏览器检查全部通过。覆盖 1/2/3/6 项、普通卡片非胶囊化与等宽操作组、增删、hidden/display/visibility/class/祖先隐藏、空组恢复、首条可见行分隔线、长文本、200% 字体、回收绑定、观察器无自循环，以及深浅色 320/375/393/430px 实际视口。结果见 [list-groups-results.json](tests/evidence/list-groups-results.json)。
- 像素检查：在连续曲线内、同半径圆弧外的角部取样，浅色分组实际像素 RGB 为 255/255/255，确认没有被普通 border-radius 再裁一次；不只检查 kind 类名。
- 初始 393×852 视口：单项 52px 高、半径 26px 胶囊；2/3/6 项高度 104/156/312px，均为半径 26px 的连续轮廓。200% 字体多项半径封顶 32px；长单项保留为一个语义条目，必要时转连续矩形以避免裁切文字。
- [浅色全页截图](tests/evidence/list-groups-light-mobile.png)与[深色全页截图](tests/evidence/list-groups-dark-mobile.png)在 393×852 桌面 Chromium 手机视口真实渲染，完整页面截图为 393×1416；动态添加与 200% 长文本另有 393×852 截图。采集元数据见 [list-groups-captures.json](tests/evidence/list-groups-captures.json)。这不等于物理 iPhone Safari 测试。

## 目视与运动证据

截图在 `tests/evidence/`，文件名注明主题、组件与倍率。已逐张目视检查：
- 液态玻璃开关静止（纯白实心圆钮）、按下（膨胀透明折射玻璃超越轨道高度）、拖动中段（轨道混色平滑、玻璃折射弯曲轨道边缘）与回弹恢复；
- 独立玻璃圆钮与短胶囊按压时物理膨胀、内部提亮且背后文字折射同步更新；
- 浅色与深色普通内容卡片的饱满连续圆角及内层嵌套卡片的收敛曲率；
- 四枚并列操作按钮等宽等高、设置行与分段器暂态按压填充不抢跑选中态；
- 小圆片与短胶囊三背景 4× 放大无双圈与颗粒，大底栏弯折/色散/体积感保留，滚动 6 个中间帧宽度约 281→219→185→169→162→158px 并收敛至 156px。运动时间戳仅描述此次采样，不能推断真机帧率。

## 明确未验证 / 不能推断

- **待物理 iPhone Safari 真机验收**：真实触摸手感与电容屏采样率、动态地址栏、真实刘海/Home Bar 安全区、键盘避让、GPU 功耗与持续帧率。桌面 Chromium CDP 模拟指针与尺寸仿真不能证明这些项目。
- Firefox、iOS Safari 及无 OES_standard_derivatives 硬件未实测；保留无扩展分支与 CSS/实体回退，但不能宣称跨浏览器光学像素完全一致。
- 未宣称与苹果私有 continuous 曲线、原生 Switch / Tab 动画逐帧匹配。超椭圆 path 为有限采样；16-bit 场是近边界距离近似，CSS/WebGL 采样仍有亚像素差异。
- 局部可读性 after 值是离散采样估计；不能替代真实字形每个像素、读屏、所有背景视频/照片、复杂 SVG/伪元素/祖先裁切的完整可访问性审计。
- 光栅器不是任意 DOM 截图器；复杂旋转、透视、祖先裁切、跨域素材、SVG filter/use 等仍需按场景验证。不把测试页通过等同每个接入应用通过。
- 旧组件交互实现 `ios-ui-kit.js` 按字节保留，检查覆盖常见路径；没有据此声称已穷举所有 Pointer 取消与辅助技术组合。

## 交付需求对应

| 要求 | 当前证据 |
|---|---|
| P0 连续曲率、自适应圆角、同心规则、分组列表与普通卡片 | shapes.md、ios-shapes.js；13 项数学检查、39 项分组检查、卡片与嵌套收敛检查及深浅色截图 |
| P0 局部色彩治理与产品表达 | color-and-typography.md、product-expression.md；color 独立页面与截图 |
| P0 统一按压反馈、玻璃容器形变与液态玻璃开关 | ios-press-feedback.js、ios-liquid-switch.js、controls.md、motion-and-feedback.md；48 项交互检查全部通过、22 张 2× 真实截图与 167 帧连续录屏 |
| P1 小高光来源、尺寸/曲率/材质/亮度策略 | liquid-glass.md 与引擎 highlightPolicy；圆片/短胶囊三背景 4× 对照；大底栏 6 帧逐像素保留 |
| P1 可选滚动收缩、反向、防抖、渐隐与安全区 | scroll-chrome.md、ios-scroll-chrome.js；真实滚动/焦点/降低动态/嵌套源检查与运动帧；物理安全区另待真机 |
| P1 前景自适应且保护通透折射 | glass-readability.md、ios-glass-readability.js；真实局部采样结果与干扰截图；不全局改折射/不透明度 |
| P2 等宽操作组、图标、Chevron、空间、字重、单位与图表 | controls.md、color-and-typography.md、data-visualization.md 与 CSS 工具类；并列按钮截图与条件性原则 |
| 原版保护、渐进加载、文档接入与完整安装包 | 15 文件基线 hash、SKILL 与 assets/README 完整接入指引、UPGRADE 与 CHANGELOG、相对资源与 ZIP 逐字节验证 |
