---
name: ios-ui
description: "Build, refine, and audit iOS/iPadOS-style HTML and Web UI with expressive refractive Liquid Glass, continuous shapes, local color hierarchy, tactile controls, and optional scroll-driven navigation. Includes reusable zero-dependency assets."
license: MIT
metadata:
  version: "3.2.0-candidate"
  status: "candidate"
  revision: "switch-tempo-crystal.1"
  baseline: "v3.1.0-rc.1 optics and interactions; Web approximations informed by Apple HIG"
  author: ios-ui contributors
---

# iOS UI

用于构建、精修、审计 iOS / iPadOS 风格 Web UI 和交互原型。保留高通透、明显折射的 Liquid Glass 与双层触控反馈；根据产品内容选择构图，不套某个苹果应用的页面模板。原生平台优先使用系统组件，本包中的 Web 轮廓与动态是近似实现。

## 规则等级

- `[MUST]`：语义、可访问性、工程一致性与光学保护约束。
- `[DEFAULT]`：默认审美与实现偏好，可由用户或项目设计系统覆盖。
- `[CONTEXTUAL]`：按任务、密度、尺寸与使用情境判断，不自动扩展为全局规则。

## 核心决策

1. **内容与表达** `[DEFAULT]`：首先显示用户所在位置、当前任务与决策所需的信息。应用内工具页面默认不加品牌字标、英文眉标、营销口号、装饰性副标题或复述标题的说明。品牌识别、首次使用指引、复杂数据解释确有价值时保留。概览建立焦点，索引方便扫读，详情承接需要下钻的内容；邮件、交易、健康等列表可按任务保留有价值的预览信息。
2. **形体随用途与尺寸变化** `[DEFAULT]`：圆形动作、长胶囊、连续曲率容器、紧凑圆角矩形分别选型，不给全站固定一个大圆角。自适应圆角决定尺寸，连续曲率决定角部过渡，同心内偏移决定嵌套关系。
   - **分组列表**：普通行式分组按实际可见条目数与高度选形——单项默认胶囊，多项用有上限的大圆角连续矩形；动态增删、隐藏、换行与字体变化后重新测量，复用 `IOSShapes.bindListGroup / bindListGroups`。
   - **普通内容卡片**：复用 `IOSShapes.bindCards / bindCard`（`.band-card` / `[data-ios-card]`），按实测尺寸与角色（`surface` / `compact`）采用饱满连续曲率，嵌套卡片曲率自动收敛于父级之下；**不按条目数胶囊化**。
   - **同级操作秩序**：同级并排按钮默认用 `.ios-action-row`（等宽等高）或 `.ios-action-stack`（等宽堆叠）；筛选标签 `.ios-chip-row > .ios-chip` 保留按内容宽度的例外。
   - **同一玻璃组件的背景、裁切、折射、高光和有效点击轮廓必须一致** `[MUST]`。
3. **局部色彩主次** `[DEFAULT]`：语义正确不等于必须着色。先用字重、灰度、形状、位置与文本区分状态；在一个共同扫视区域，选择当前最值得注意的信号，减少“状态 + 涨跌 + 分类 + CTA”重复抢色。普通选中默认中性底托，例行成功默认中性。错误、危险、健康系列、多类别图表与有意义标签按需保留颜色 `[CONTEXTUAL]`。不机械限制全页颜色数量，不仅靠颜色传递信息 `[MUST]`。
4. **双层空间** `[MUST]`：滚动内容使用语义实体表面，放入 `#glass-scene`；悬浮控制层使用玻璃，放在场景外或标 `data-glass-ignore`。避免内容玻璃化和玻璃叠玻璃。布局由内容结构决定，不强制网格、灰底章节、无图标索引或固定标题构图。
5. **保护液态玻璃** `[DEFAULT]`：优先复用随附 WebGL 引擎，保留明显折射、色散、体积明暗与高 DPI 抗锯齿。小圆片和短胶囊按尺寸、曲率、材质、背景亮度收敛镜面峰值与覆盖范围；大型底栏的光学强度不随之统一下降。正常路径禁止用半透明描边毛玻璃冒充真实折射 `[MUST]`。CSS 模糊只作为无 WebGL 降级，降低透明度时退回实体。
6. **前景可读性** `[MUST]`：背景文字可辨认本身不是缺陷。先判断前景是否实际受干扰，再对标记的局部前景自适应亮暗、对比度或保护性底色。禁止为此全局加不透明度、降低折射幅度或抹掉背景形变。像素检测是辅助，仍需检查最坏滚动帧。
7. **交互、按压反馈与导航** `[DEFAULT]`：
   - **统一按压反馈**：加载 `ios-press-feedback.js` 并调用 `IOSUIKit.initPressFeedback()`（或单元素 `setupPressable`）。内容层控件（列表行、按钮、分段项、周历日格、标签）按压仅改变填充或亮度，不整体缩放、不玻璃化；暂态按压填充与持久选中态分离，滑出、纵向滚动接管或取消时不误触发点击。
   - **玻璃容器按压形变**：独立玻璃圆钮与短胶囊标记 `data-glass-press` 并由 `IOSUIKit.setupGlassPress()` 驱动——容器自身在固定 `.glass-press-shell` 内真实膨胀并内部提亮，折射随共享几何同步刷新，松手弹性恢复；多栏 Tab Bar 加 `data-glass-press-local` 仅局部激活当前项，不膨胀整条底栏。
   - **液态玻璃开关**：加载 `ios-liquid-switch.js` 并调用 `IOSUIKit.setupLiquidSwitch` / `initLiquidSwitches` 升级 `.ios-switch`，轻点时松手立即提交状态/轨道颜色，以200ms时间轴并行完成紧凑玻璃形变、位移及恢复，不等待完整膨胀；持续按压/拖动时保留完整膨胀、1:1跟手、混色、弹性落位与恢复，业务层仍只面对 `aria-checked` 与 `change`。**开关必须使用局部光学场景，按表面 → 轨道 → 渐隐圆钮顺序采样，禁止穿透不透明 Sheet/Modal 回采全局消息。拖动中心与膨胀/拉伸后的完整轮廓分别限界，不能仅用线性越界阻尼。**
   - **保留双层触控与可选滚动导航**：保留 `setupTactileButton`、可中断滑动底托和深浅色适配。滚动最小化适合长内容与沉浸浏览 `[CONTEXTUAL]`；启用后处理方向滞后、微滚动、反向展开、焦点、降低动态、边缘渐隐与安全区 `[MUST]`。
8. **细节服务信息** `[DEFAULT]`：比较图标的视觉分量而非只统一外框尺寸；设置行用 `.ios-row__content` 承接换行文字、`.ios-row__trailing` 承接尾部值/chevron/开关，尾部沿内容边缘稳定对齐；单个直接开关兼容自动尾推。Chevron 表达下钻，分隔线对齐内容起点，数字与单位分清层级。按地区格式化单位和日期，图表刻度表达真实范围与精度。参考页只是例子，不把其行高、图标颜色或分隔线布局推广至所有产品。

## 功能性图标纪律 `[MUST]`

- **任何功能性 UI 图标严禁使用 Emoji、彩色 Unicode 表情、颜文字或临时文字符号代替。** 包括引用/回复、拷贝、删除、关闭、搜索、导航、状态配件与菜单操作；不得因资源缺失而回退到 Emoji 或文本箭头。
- 使用可靠的高质量 SVG 或其他矢量实现，优先遵循 SF Symbols 的几何、语义、光学重量与基线纪律；这不授权打包 Apple 专有矢量。优先复用 [ios-icons.js](references/assets/ios-icons.js) 的 MIT 图标；缺少时补充并检验高质量矢量，资源缺失应报错而不是悄悄替换。同一组件协调视觉尺寸、线宽、对齐与填充风格。
- Emoji 仅用于消息正文、表情回应或用户自定义头像等内容语义；在 DOM 中用 `data-ios-content="emoji"` 或明确的 reaction 数据属性标识，不能把此例外用在功能图标槽。
- **上下文菜单是独立组件，不得用普通设置列表/卡片直接充当。** 使用 [ios-context-menu.js](references/assets/ios-context-menu.js) 与专用 CSS；大圆角连续曲率、真实作用域采样、语义组分隔、协调图标与文字起点、填充式按压、红色破坏性操作、可中断出现/退出、边缘避让、长按取消和键盘入口。来自不透明 Sheet/Modal 的菜单只采样该面板，不穿透底层页面。

## 按需加载

只读当前任务涉及的参考；技术资产优先复用，定制或排障才展开源码。标准脚本加载顺序：`ios-shapes.js` → `liquid-glass.js` → `ios-ui-kit.js` → `ios-press-feedback.js` → `ios-liquid-switch.js`（可选可读性模块置于首次 `mount` 前，滚动导航置于 `mount` 后）。

| 任务 | 参考与实现 |
|---|---|
| 功能矢量图标、Emoji 边界与图标审计 | [controls.md](references/controls.md) → [ios-icons.js](references/assets/ios-icons.js) |
| 原生风格上下文菜单、分组、长按与面板采样 | [overlays-and-menus.md](references/overlays-and-menus.md) → [ios-context-menu.js](references/assets/ios-context-menu.js) / [CSS](references/assets/ios-context-menu.css) |
| 初次接线、脚本顺序、初始化顺序、复制资产 | [assets/README.md](references/assets/README.md) |
| 自适应形体、连续曲率、同心嵌套、分组列表与普通卡片 | [shapes.md](references/shapes.md) → [ios-shapes.js](references/assets/ios-shapes.js) |
| 光学挂载、边缘高光、背景采样与降级 | [liquid-glass.md](references/liquid-glass.md) → [liquid-glass.js](references/liquid-glass.js) |
| 前景干扰、局部自适应 | [glass-readability.md](references/glass-readability.md) → [ios-glass-readability.js](references/assets/ios-glass-readability.js) |
| 滚动收缩与展开 | [scroll-chrome.md](references/scroll-chrome.md) → [ios-scroll-chrome.js](references/assets/ios-scroll-chrome.js) |
| 色彩、字重、单位与产品文案 | [color-and-typography.md](references/color-and-typography.md)、[product-expression.md](references/product-expression.md) |
| 构图与列表 | [composition-and-lists.md](references/composition-and-lists.md) |
| 图标、等宽按钮组、分段器、周历、液态玻璃开关、滑块 | [controls.md](references/controls.md) → [ios-liquid-switch.js](references/assets/ios-liquid-switch.js) |
| 材质与滚动边缘隔离 | [materials.md](references/materials.md) |
| 统一按压反馈、玻璃容器形变、双层触控、可中断动效与手势 | [motion-and-feedback.md](references/motion-and-feedback.md) → [ios-press-feedback.js](references/assets/ios-press-feedback.js) |
| 导航与搜索、浮层、多端、图表 | [navigation-and-search.md](references/navigation-and-search.md)、[overlays-and-menus.md](references/overlays-and-menus.md)、[adaptive-layout.md](references/adaptive-layout.md)、[data-visualization.md](references/data-visualization.md) |
| 研究依据与 Web 近似边界 | [sources-v3.2.md](references/sources-v3.2.md) |

## 验证与交付

`[MUST]` 不凭类名、API 存在或编译成功宣称视觉通过。使用 [独立组件页](tests/index.html) 对照真实截图与交互：

- [上下文菜单回归](tests/context-menu.html) 与 [聊天接入演示](tests/chat-context-demo.html)：功能图标零 Emoji/符号回退、内容 Emoji 保留、长按/移动/取消/右键/键盘、分组与红色危险项、200% 字体/边缘避让、可中断开合、深浅色及 Sheet/原生 Modal 遮挡像素。
- [开关节奏与材质对照](tests/switch-tempo.html)：轻点即时提交、200ms并行收尾、连续反向接管；长按/慢拖/回弹保留。使用开关专属 `switch-crystal` 光学预设，核对深浅色开/关与轨道外真实表面颜色，不改变其它玻璃默认值。
- [真实应用开关回归](tests/switch-application.html)：普通页面、不透明 Sheet、原生 Modal、嵌套滚动与 CSS 旋转缩放；遮挡层后高饱和文字/图案变色不得改变滑块像素，本地轨道图案变化必须改变折射。检查两端越界 50/200px 与屏幕另一端、速度反向/回弹/取消的连续几何界限、不同文字长度及 200% 字体尾部对齐、深浅色和 CDP 触控。原有组件测试继续运行，不能以旧 48 项代替真实应用检查。
- [按压反馈与液态玻璃开关](tests/press-feedback.html) 检查设置行按压/滑出/滚屏取消/连点、按钮填充恢复、分段与周历按压不抢跑选中、液态玻璃开关轻点/长按/慢拖/甩动/反向/取消/连点/键盘、独立玻璃圆钮与短胶囊膨胀提亮与实时折射、Tab Bar 局部激活、普通卡片及嵌套卡片连续曲率、等宽并列按钮与降低动态模式。
- [分组列表](tests/list-groups.html) 检查 1/2/3/6 项及动态增删/隐藏/换行/字体变化；单项胶囊、多项圆角封顶，内容卡片不随之胶囊化。连续轮廓及同心间距、动态尺寸、四角裁切和点击命中一致；小圆片浅/深/彩色背景下 4× 放大无双圈与颗粒。
- WebGL 挂载后 `data-lg-mode="webgl"`，背景与 `backdrop-filter` 清除，彩色图形穿过时可见折射；检查无 WebGL、降低透明度与增强对比度路径。
- 局部色彩有主次且多色数据不被误清理；最坏背景帧前景正文 ≥4.5:1，核心图标/大字 ≥3:1。自动估计不等于完整可访问性认证。
- 启用滚动模块时微滚动不抖、反向展开、点击/键盘可达、降低动态无弹簧，底部末项可滚出且有 ≥24px 间距；关闭模块后恢复静态导航。
- 按产品覆盖手机/平板/桌面、横屏、安全区与 200% 文本；保留焦点、读屏名称和无手势替代入口。

包自身的验证结果见 [VALIDATION.md](VALIDATION.md)。未在物理 iPhone Safari 验证的内容明确标记待真机验收。分发保留相对路径与 MIT 头部，不包含苹果专有字体或 SF Symbols。只修改用户指定目标，不自动安装、发布或改动历史应用。
