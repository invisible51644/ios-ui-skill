# 液态玻璃 WebGL 引擎接入与验证合同（Liquid Glass Engine）

- **加载条件**：页面挂载、定制或排查真实折射型 Liquid Glass（[liquid-glass.js](liquid-glass.js) + [assets/ios-ui-kit.css](assets/ios-ui-kit.css)）时读取。
- **跳过条件**：无任何悬浮控制层或仅审计静态实色内容时跳过；日常开发直接复制/内联 [liquid-glass.js](liquid-glass.js)，仅排查具体渲染函数时按行定位查看。

---

## 1. v3.2.0-candidate 引擎定位与公开 API `[MUST]`

同目录 [liquid-glass.js](liquid-glass.js) 基于 MIT 许可上游引擎升级并内联 Vital V4 实测校准光学方案（保留 `data-lg-grad` CSS 线性渐变采样扩展）：

- `IOSLiquidGlass.mount(elementId, canvasId, diagnosticKey, readyClass, shape, options)`
  - `shape`: `"rounded"`（悬浮胶囊底栏/控制岛）、`"circle"`（独立圆形工具按钮，自动启用高 DPI 解析着色器并注入 `.lg-orb-rim`）或 `"continuous"`（先加载 `ios-shapes.js`，使用共享轮廓；已绑定 pill/rounded/inset 也走此分支）。
  - 挂载成功时向宿主容器自动添加 `.is-lg-ready`（同时支持传入 `readyClass` 加在 `<html>`）并维护诊断属性 `data-lg-mode` 与 `data-lg-frames`。
- `IOSLiquidGlass.rebuild()`：视图切换、异步数据渲染、SVG 图表重绘或主题切换后调用，刷新离屏场景纹理 `#glass-scene`。
- `IOSLiquidGlass.createOrbRimSVG(idPrefix)`：生成独立渐变 ID 的 `44×44` 同心高光 `<svg class="lg-orb-rim">`（正常调用 `mount(..., "circle")` 时会自动检测并注入，无需手写重复 SVG）。

---

## 2. 光学架构：胶囊底栏 vs 高精度圆片 `[DEFAULT]`

### 2.1 保留的 v3.1.0 光学基线（折射、色散与抗锯齿保留）

| 形状 / 宿主 | 核心光学与工程参数 | 设计意图与防锯齿要点 |
|---|---|---|
| **`"rounded"` 胶囊底栏** | `profileTable(3.0, 1.54)`，`bezel = max(10, 0.48*min(hw,hh))`；`PAD = 30`；4-pass 半分辨率模糊 `step = 1.45`；`u_refractPx = 16.5`；`u_chroma = 0.020`（斜角衰减 `0.42`）；`clarity = mix(0.28, 0.88, smoothstep(0.02, 0.52, mag))`；饱和度 `1.22`；`bodyTint` 浅 `0.055` / 深 `0.085`；双光源 `L1(-0.34,-0.94)` + `L2(0.60,0.80)` | 中心保持适度柔和以托住文字/图标，边缘曲率区产生清晰可辨的弯折、轻微色散与光学厚度滚边（`roll` + `innerCatch`） |
| **`"circle"` 圆形动作球（混合架构）** | **WebGL 侧**：`r = clamp(dpr, 3, 4)` 超采样（`1×` 仿真下仍达 `132×132`）；`sceneCv` 上限提至 `3×` + `imageSmoothingQuality="high"`；启用 `OES_standard_derivatives` (`fwidth`) 解析圆 SDF 抗锯齿；**Shader 内全浮点 Snell 偏折**（跳过 8-bit `u_mapTex`）；`u_refractPx = 10.5`，`clarity = mix(0.95, 0.84, ...)`；移除 WebGL 尖锐 `lip` 并用 `edgeInnerFade = smoothstep(0.0, 1.35, insetPx)` 衰减内部光晕。<br>**SVG 侧**：`.lg-orb-rim` 叠合 6 段线性主高光环（`r=21.35`）、左上径向弯月柔光（`r=20.65`）与浅底微暗外轮廓（`r=21.75`）；`.lg-lens--circle > canvas { border-radius: 0; }` | 彻底解决 `44×44` 小圆球在 `1×–2×` DPR 下的 `1/127` 量化阶梯、左上角高光颗粒感与 CSS+Canvas 双重边缘锯齿，同时避免 WebGL `lip` 与 SVG 描边抢边形成双光圈 |

### 2.2 v2.2.0 Legacy 光学预设基线（历史参照锁定） `[CONTEXTUAL]`

如需复现早期柔和版视觉基线，`v2.2.0` 参数为：`profileTable(3.2, 1.52)`、`bezel = max(8, 0.42*min(hw,hh))`、`PAD = 28`、`step = 1.65`、`u_refractPx = 12.5` (`rounded`) / `8.5` (`circle`)、`u_chroma = 0.016`、`bodyTint` 浅 `0.10` / 深 `0.18`。

---

## 3. 真实背景采样契约与接入步骤 `[MUST]`

1. **场景包裹与防自采样**：所有需被透射的页面内容放入 `#glass-scene`；顶部工具栏、悬浮底栏、弹窗、抽屉与 `.lg-lens` 自身必须置于 `#glass-scene` 外或标注 `data-glass-ignore`。
2. **SVG 矢量图表光栅化**：`drawInlineSVG()` 自动读取 `#glass-scene` 内的 `<path>` / `<circle>` / `<rect>` / `<line>` 计算样式并绘制进离屏画布；CSS 线性渐变容器可标注 `data-lg-grad="angle, color pos%, ..."`；复杂 SVG `transform/use/mask/filter`、伪元素与 `<video>` 不会被完整光栅化。
3. **滞后前景自适应（Hysteresis，v3.1基线）**：`updateAdaptiveForeground()` 采样中心 `[0.2..0.8, 0.25..0.75]` 亮度，初始 `<0.46` 判暗底，后续 `<0.41` 切 `.is-dark-bg`、`>0.51` 切 `.is-light-bg`，配合基础 `--lg-rim-peak`（浅 `0.94` / 深 `0.66`）联动；v3.2 再按实际背景/尺寸乘以高光gain。采样窗口已修正为去除PAD后的实际面板中心，而非裁切纹理的中心比例。
4. **复用现成资产**：直接引入 [assets/ios-ui-kit.css](assets/ios-ui-kit.css) 的 `.lg-lens` / `.lg-orb-rim` / `.is-lg-ready` / 降级媒体查询规则，并按以下方式挂载：

```html
<div id="glass-scene"><!-- 业务滚动内容与 SVG 图表 --></div>

<nav id="tabbarGlass" class="ios-tabbar lg-lens lg-lens--rounded" data-glass-ignore>
  <canvas id="tabbarCanvas" aria-hidden="true"></canvas>
  <div class="lg-content"><!-- Tab 项 --></div>
</nav>

<div id="actionGlass" class="lg-lens lg-lens--circle" data-glass-ignore>
  <canvas id="actionCanvas" aria-hidden="true"></canvas>
  <div class="lg-content"><!-- 圆形操作按钮（mount 时自动注入 .lg-orb-rim） --></div>
</div>

<script src="references/liquid-glass.js"></script>
<script>
  IOSLiquidGlass.mount("tabbarGlass", "tabbarCanvas", "__TABBAR_DIAG", "lg-tabbar-ready", "rounded");
  IOSLiquidGlass.mount("actionGlass", "actionCanvas", "__ACTION_DIAG", "lg-action-ready", "circle");
  // 数据重绘、切页或切换外观后：IOSLiquidGlass.rebuild();
</script>
```

---

## 4. 三路径验证与 4× 局部放大验收 `[MUST]`

1. **正常路径**：`data-lg-mode="webgl"`，`data-lg-frames` 在滚动或切图后递增，`sampledSVGs > 0`（含 SVG 图表时）；滚过彩色图形时可见明确边缘弯折与光学厚度。
2. **圆形高光 `4×` 放大审查**：对 `.lg-lens--circle` 分别在浅色、深色及彩色背景穿过状态下做 **`4×` 局部放大截图目视检查**，确认外轮廓平滑、高光连续无颗粒感、无重边。
3. **两条强制降级路径**：挂载前设置 `prefers-reduced-transparency: reduce` 时 `mode === "reduced-transparency"`、canvas 与 `.lg-orb-rim` 隐藏且退回实色；屏蔽 WebGL 后进入 `fallback-no-webgl`（`html.lg-fallback`），确认展示 CSS 毛玻璃底且文字对比度达标。
4. **真机诚实边界**：桌面无头浏览器验证不等于真机通过；交付前未在物理 iPhone Safari 实测触摸阻尼、安全区与 GPU 帧率时，必须标注 **待 iPhone Safari 真机验收**。

## 5. v3.2 增量与独立验证边界

### 小控件高光来源与策略

原圆片并非单一 Shader 高光问题：WebGL 已移除尖锐 lip，但SVG仍叠加固定1.05px全环主高光、1.2px弯月、外侧微暗线；side alpha .14、peak .94会在小圆片上形成常驻明亮边界。原短胶囊则沿用大型底栏的 lip/sheen 峰值与方向覆盖。不能只删掉SVG或把全局折射调弱。

`mount(...,shape,options)` 新增可选：

- `highlight:'auto'`（默认）或 `'legacy'`（诊断A/B，恢复原镜面策略）；
- `material:'clear'`（默认）或 `'regular'`（只影响小控件高光收敛量，不是把材质加厚的快捷键）；
- `curvature:0..1`（默认按圆形/绑定半径与短边估计；显式值供特殊形体校准）；
- continuous 自动绑定时的 `role / radius / power`。需要不同kind或同心形体时先用 IOSShapes.bind，再mount。

`highlightPolicy(w,h,luma,options)` 可独立调用。短边52–88px渐进退出小尺寸策略，长宽比2.6–3.4渐进退出；大底栏348×58的gain恒为1。小控件gain同时考虑亮度、材质与曲率，方向高光范围缩窄；SVG主环宽由1.05向.75px渐变，侧向stop降至.015并延长暗部过渡。SVG仍为同心矢量边缘，WebGL bodySpec同步局部收敛；抗锯齿、Snell折射、u_refractPx、色散与全局bodyTint保持原值。圆片本身变大时会自然退出小尺寸策略，不是所有圆片永久削弱。

### 连续形体光学

continuous 分支复用圆片的全浮点Snell剖面，改用共享形体的16-bit编码距离纹理及其梯度；恢复rounded的中心clarity与16.5px折射幅度。CSS path、场景本元素采样、WebGL透明边界和方向高光共同跟随几何。纹理按实际像素尺寸缓存，`ios-shapechange`会刷新；小幅数值采样差异存在，需查看真实边缘。不要把这一新分支的验证结论套到旧引擎或未覆盖的任意路径上。

### 局部可读性

原整体 `.is-dark-bg/.is-light-bg` 保留。需要进一步保护时加载 [ios-glass-readability.js](assets/ios-glass-readability.js)，标记小范围前景；详见 [glass-readability.md](glass-readability.md)。背景文本仍可辨认且前景不受干扰时不补偿。

### 验证入口

[optics.html](../tests/optics.html) 与其 `?baseline=1` 使用随包保留的v3.1引擎/CSS对照；`?no-webgl=1`强制无WebGL路径；`?theme=light|dark`固定主题。降低透明度与增强对比度使用浏览器媒体仿真。自动验证脚本覆盖范围、截图与待真机事项见 [VALIDATION.md](../VALIDATION.md)。JS/Shader编译、诊断属性或数学测试均不能单独证明视觉达标。


## 开关的局部光学场景（switch-local-optics.1）

`[MUST]` 全局 `#glass-scene` 适用于浮于页面之上的导航；不能作为不透明面板内开关的采样源。全局光栅器先画元素后画文字，并不实现浏览器完整堆叠上下文，不能靠提高面板 z-index 或给轨道多加绿色来修补穿透。

开关通过 `createLocalScene(root, layers)` 声明独立源，再传给 `mount` 的 `options.localScene`：

```js
const shapeController = IOSShapes.bind(glass, {kind:'pill'});
const source = IOSLiquidGlass.createLocalScene(switchElement, [track, solidKnob]);
const optics = IOSLiquidGlass.mount(glass.id, canvas.id, diagnosticKey, null,
  'continuous', { localScene: source, shapeController });
// 修改实际轨道/渐隐圆钮 DOM 后，只刷新本实例：
optics?.invalidate();
// 卸载时同时回收观察器、RAF、纹理、FBO 和程序：
optics?.destroy();
```

- `shapeController` 是提前 `IOSShapes.bind(glass, {kind:'pill'})` 的返回值；隐藏面板中几何尚未产生时也传入它，避免引擎把已有 pill 控制器替换为默认 continuous。
- 源根与每个有序 layer 是开关的实际元素，lens 和 layers 均为 root 的直接子级。先解析祖先背景（遇到不透明实体表面停止向外寻找），再按声明顺序画真实轨道、局部 SVG/Canvas/图片及渐隐白圆钮。轨道颜色和透明度来自计算样式，不是固定色贴图。玻璃及 `data-glass-ignore` 后代不会自采样；面板后的页面文字、兄弟层和全局采样源不参与合成。
- 局部纹理以 root CSS 像素为坐标，四周留折射余量，尺寸约 `(轨道宽高 + 92px) × DPR`；不随页面尺寸扩大。dock 的本地位移由 offset 和自身 CSS transform 取得，祖先的滚动、平移、2D 缩放/旋转由浏览器一次性应用到最终 Canvas，避免把 viewport 包围框误当作局部宽高。
- 轨道混色或圆钮渐隐改变后由开关控制器调用该实例的 `invalidate()`。局部实例不注册全局 builders，不监听整页 DOM；高频拖动不会触发全页光栅化。局部诊断含 `sampling: 'local'`、`rasterCount`、`textureSize`；它们辅助定位性能与源归属，不能替代像素检查。
- 这是一种控件范围的有序局部场景，不是通用 DOM 截图库。自定义控件必须把需要透射的实际前层元素列入 layers，不能以此 API 声称支持任意兄弟遮挡、透视或 SVG filter。复杂图层需另做真实截图；无法表达的背景应明确降级，不得回退采样被面板遮挡的全页。
- `mount` 原有六参数和全局采样路径保留；局部挂载即使页面没有 `#glass-scene` 也可工作。无 WebGL / 降低透明度路径继续保留，不能用这些降级替代正常路径的真实折射。

回归入口：[switch-application.html](../tests/switch-application.html)、[switch-application-check.mjs](../tests/switch-application-check.mjs)。


## 上下文菜单作用域

`options.sceneRoot` 指定菜单实际可见内容面板的根，按该子树顺序画背景/文字、同层 positioned sibling z 顺序和裁切，避免旧式“所有文字最后画”穿透后面的不透明层。此分支独立可销毁，菜单外部内容不纳入采样；局部开关仍使用 `localScene`，普通导航默认路径不变。菜单作用域的 blur pass 步长为3.0，其他分支仍为1.45，保持边缘真实折射并柔化密集背景；不能将此参数改为全局。接线、范围和局限见 [overlays-and-menus.md](overlays-and-menus.md#作用域光学的准确边界)。


## 开关专属水晶预设

`opticalPreset:'switch-crystal'` 只在开关使用的 `localScene + continuous` 路径启用，未传此预设时原 Shader 常量、blur pass 和折射幅度保持不变。菜单的 sceneRoot 专属参数也不变。

预设 center/edge clarity 为 .98/.94、饱和度1、中性 tint 浅/深 .008/.012、blur step .45、轨道内折射幅度7.5 CSS px、色散 .012；减轻原饱和度增强、中心压暗、宽泛磨砂与硬 lip 高光，保留柔和方向性高光及体积 roll。`u_trackRect` 来自真实轨道在局部玻璃坐标中的位置与尺寸：在实际 pill 轮廓外0–2px范围平滑将偏折降至 .16 倍，避免把轨道颜色一直拉满整个膨胀区域。仍从原局部 DOM 纹理读取周围表面，既不固定填色，也不放开不透明层隔离。

`diagnostic.optics` 仅用于定位预设是否接入；仍需真实对照截图、轨道细节变更敏感性、轨道外表面颜色误差、深浅色开关状态和遮挡回归，不能只凭参数存在宣称通透性通过。
