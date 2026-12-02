# 自适应圆角、连续曲率与同心嵌套

在容器、玻璃边界、普通内容卡片或分组列表需要协调形体时读。只改颜色或文字无需加载源码。

## 选择形体 `[DEFAULT]` / `[CONTEXTUAL]`

| 用途 | 起点 | 调整条件 |
|---|---|---|
| 单一图标动作 | 真圆；视觉尺寸可小于触控区 | 小于 44px 的视觉圆片外设 ≥44px 热区，热区与视觉轮廓关系需显式设计 |
| 长导航、短动作胶囊 | `pill`，半径为短边一半 | 胶囊是圆弧形体，不强制把每个端部做成超椭圆 |
| 普通单项分组 | `pill`，半径约短边一半 | 仅设置/表单等行式分组；过高或文字会被裁切时改连续矩形 |
| 多项分组 | `continuous`，基于行高且半径封顶 | 组内条目纵向增加，不把整个组高度的一半作为半径 |
| 普通内容卡片、面板 | `continuous`，`power=2.5`，`IOSShapes.bindCards` | 按实测尺寸与角色（`surface` / `compact`）选曲率，不按条目数胶囊化；嵌套卡片自动收敛于父卡片之下 |
| 紧凑输入、工具微件 | 较小连续圆角或普通圆角 | 密度、可用空间与对齐优先 |

半径由 `IOSShapes.adaptiveRadius(w,h,role)` 提供可覆盖起点：compact `min(m/2, clamp(.28m,8,18))`，surface `min(m/2,clamp(.20m,12,36))`，sheet `min(m/2,clamp(.13m,24,44))`，navigation/pill `m/2`。数值为 Web CSS px 的默认偏好，不是苹果规格。不要把这些起点变成全项目强制值。

## 可复用实现

```html
<script src="references/assets/ios-shapes.js"></script>
<script>
const outer = document.querySelector('.panel');
IOSShapes.bind(outer, {kind:'continuous', role:'surface'});
// 父元素宽260高180，padding10；子元素宽240高160，border-box。
IOSShapes.bind(outer.querySelector('.panel-inner'), {insetOf:outer, inset:10});
// 销毁时恢复原有内联 clipPath / borderRadius / corner-shape：controller.destroy()
</script>
```

`geometry(width,height,options)` 返回 `points / path / field / radius / power`，可供 SVG `d`、Canvas `Path2D`、命中检测和引擎共用。`bind()` 用 ResizeObserver 更新本地 CSS path 裁切，并发出 `ios-shapechange`。父级要先绑定。`kind:'circle'` 要求正方形；`kind:'pill'` 始终使用圆形端部。`kind:'rounded'` 是普通圆弧。原有 circle 玻璃已有解析抗锯齿，**不要再绑定一层 CSS 圆片裁切**。

连续角部使用局部超椭圆 `qx^n + qy^n = r^n`。`n>2` 的理想曲线在直边连接处曲率趋于零；输出每角 64 段采样路径，WebGL 使用同源场的 16-bit 编码距离近似和解析抗锯齿，**这是有限精度 Web 近似，不是苹果私有轮廓、也不是全域精确欧氏 SDF**。`field()` 在远离边界处的距离只供光学剖面参考；精确像素命中以输出 path 为准。支持 CSS `clip-path:path()` 的现代浏览器可获得同源边界；不支持时 bind 自动采用同源普通圆角几何回退，不能只把 CSS 角部改为 squircle 而不改折射。

## 普通内容卡片连续曲率（`bindCard` / `bindCards`） `[DEFAULT]`

普通内容卡片与分组列表共享同一套连续曲率几何，但**只按实测尺寸与角色选择曲率，绝不按条目数退化为胶囊**，也不沿用旧版偏小圆角：

```html
<div class="band-card">
  <h3>主卡片</h3>
  <div class="band-card" data-ios-card="compact">内嵌紧凑卡片</div>
</div>
<script src="references/assets/ios-shapes.js"></script>
<script>
  IOSShapes.bindCards(); // 幂等扫描 .band-card,[data-ios-card]；单张可用 IOSShapes.bindCard(el, { role })
</script>
```

- **默认尺寸公式**：标准卡片（`role: 'surface'`）采用 `min(m/2, clamp(0.22 * m, 20, 34))`；紧凑卡片（`.band-card--compact` / `data-ios-card="compact"`）采用 `min(m/2, clamp(0.20 * m, 16, 24))`，其中 `m = min(width, height)`。CSS 回退令牌为 `--card-r: 26px`、`--card-r-compact: 20px`。
- **嵌套曲率收敛**：当一张卡片位于另一张 `.band-card` 或 `[data-ios-card]` 内部时，`bindCard` 自动将内层半径约束在父级曲率之下（`min(computed, max(12, parentRadius - 8))`），防止内外层撞顶同一上限。若需要严格四边均匀的法线同心关系，改用 `IOSShapes.bind(child, { insetOf: parent, inset: p })`。
- **响应式更新**：未显式传固定 `radius` 时，`bindCard` 自动通过 `ResizeObserver` 在尺寸变化超过 `0.5px` 时重算曲率；调用 `controller.destroy()` 可完整清理观察器与内联样式。

## 同心关系

`inset(parent,p)` 沿父轮廓法线内移 p，输出新的内轮廓；它与“保持指数不变、r 减 p”不同。后者只能作为普通圆角或视觉不敏感场景的近似。内轮廓不是同一个超椭圆，应保留其返回的 path，不能重新拟合 radius 后声称同心。

偏移接近局部曲率半径会自交。本实现限制 `p < min(.65*r, .9*ρ_min)`（超椭圆最小曲率半径 `ρ_min=r/((n-1)*2^(1/n-.5))`），超出时抛错；改用独立内形体、减少角部内缩，或只对需要呼应的边界使用同心关系。子元素尺寸须等于父元素减去双倍 inset，且四边均匀。复杂非均匀嵌套或单侧 Sheet 底角暂不使用此 helper。

## 轮廓一致性 `[MUST]`

- 连续玻璃使用 `IOSShapes.bind()` 后 `mount(...,'continuous')`；背景、裁切、玻璃 SDF 和高光的法线来自同源几何。不得额外叠不匹配的 border-radius、CSS border 或另一条 SVG 描边。
- 圆形与 rounded 的旧路径保留。若自定义旧 rounded CSS 半径不再是 29，应切到共享形体路径（pill/rounded/continuous 均可先 bind 再 mount continuous），否则旧 shader 仍以 29 计算。
- `clip-path` 影响鼠标命中，并会裁掉外投影与焦点环。把阴影/焦点放在外层 `.ios-shape-shell`；前景内部留出安全空间，200% 文本不靠裁切掩盖溢出。
- 场景光栅器会按已绑定形体裁切本元素背景/位图/SVG；复杂祖先裁切、变换、伪元素仍受现有采样限制。对这类场景要截图对照，不能宣称任意 DOM 都像浏览器截图一样精确。

检查页：[shapes.html](../tests/shapes.html)、[optics.html](../tests/optics.html)、[press-feedback.html](../tests/press-feedback.html)。

## 分组列表随条目自适应 `[DEFAULT]`

用户提供的 General 设置参考体现的是**行式分组的外轮廓**：普通独立单项接近完整胶囊，包含多个条目的分组纵向延伸为饱满的连续曲率矩形。它不是所有卡片都用胶囊的规则，也不要求复制该页面的图标、文字或行高。

```html
<div class="inset-group" id="preferences">
  <button class="ios-row"><span>设置项</span></button>
</div>
<script src="references/assets/ios-shapes.js"></script>
<script>
const group=IOSShapes.bindListGroup(document.querySelector('#preferences'));
// 或 IOSShapes.bindListGroups(root)，只扫描 .inset-group，不扫描普通 .band-card。
// group.update()；group.count / state / geometry；卸载时 group.destroy()。
</script>
```

实现只是现有 `bind / geometry` 的语义控制器，没有第二套绘制或光学引擎。

- 默认选择**直接子级** `:scope > .ios-row`；包装结构可传 `rowSelector`，每个语义条目只选一次。标题、说明、脚本及普通卡片不是条目。`hidden`、`display:none`、`visibility:hidden/collapse`、无实际布局框的行不计入可见条目；禁用或非选中行仍计数，aria-hidden 本身不表示视觉隐藏；计数不按是否滚出视口变化。仅 opacity 淡出的占位行保留布局语义，真正收起使用 hidden/display:none。
- 普通可见单项用 `pill`，`r=min(width,height)/2`。长说明/大字体让其过高时，或胶囊会切到行内文字矩形时，使用 `single-tall` 连续轮廓，保留内容而不是裁掉文字。短文本换行不会仅因多了一个文本行就按“两个条目”计算。
- 两项及以上使用连续轮廓；默认 `r=clamp(可见行高中位数/2,24,32)`，再受短边一半约束。随着条目从 2 增加到 6，通常只增加高度，圆角不随组高无限增大。24–32px 是 Web 起点，不是苹果公开精确值；可传 `minRadius / maxRadius / power / singleMaxAspect` 适配已有设计系统。
- `ResizeObserver` 监听容器与行，`MutationObserver` 监听增删及隐藏/样式变化，字体加载完成与视口改变也会重算；公开 `update()` 适用于直接改 CSS 规则但尺寸未变的场景。观察器合并到一帧，并在 destroy 时解除。visibility 隐藏会保留原布局空位；要真正收起行优先用 hidden/display:none。
- 第一条可见行会重新标记，避免隐藏原第一项后分隔线留在组顶。空组去掉表面与边框，之后添加或显示条目可恢复。数据诊断为 `data-ios-list-count / data-ios-list-state`，形体仍由 `IOSShapes.get()` 的共享 path 承载；空组控制器 geometry 为 undefined。
- 启用共享 path 时，分组 CSS 取消普通 border-radius 的二次裁切（实际 CSS 计算半径为 0，轮廓半径读取 controller.geometry 或 --list-group-radius）。背景、子项裁切与命中统一使用同一 path；不改通用 bind 或玻璃 Shader。
- CSS `.inset-group` 不再借用 `--card-r`；无 JS 时提供单直接行的胶囊回退，但 CSS 只能识别显式 hidden 等有限状态。动态真实可见性、文字安全与连续 path 以 JS 绑定为准。不要对同一容器同时运行普通 bind 和列表控制器；切换语义前先 destroy。

完整交互夹具：[list-groups.html](../tests/list-groups.html)。
