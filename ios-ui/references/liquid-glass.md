# Liquid Glass WebGL Engine Integration and Verification Contract (Liquid Glass Engine)

- **Load condition**: read when mounting, customizing, or troubleshooting real refractive Liquid Glass ([liquid-glass.js](liquid-glass.js) + [assets/ios-ui-kit.css](assets/ios-ui-kit.css)) on a page.
- **Skip condition**: skip when there is no floating control layer, or when only auditing static solid-color content; in everyday development, copy or inline [liquid-glass.js](liquid-glass.js) directly, and locate by line only when troubleshooting a specific render function.

---

## 1. v3.2.0-candidate engine positioning and public API `[MUST]`

[liquid-glass.js](liquid-glass.js) in the same directory upgrades an MIT-licensed upstream engine and inlines the Vital V4 optical scheme calibrated against measurements (keeping the `data-lg-grad` CSS linear-gradient sampling extension):

- `IOSLiquidGlass.mount(elementId, canvasId, diagnosticKey, readyClass, shape, options)`
  - `shape`: `"rounded"` (floating capsule tab bar / control island), `"circle"` (standalone circular tool button, which automatically enables the high-DPI analytic shader and injects `.lg-orb-rim`), or `"continuous"` (load `ios-shapes.js` first and use a shared outline; already-bound pill/rounded/inset also take this branch).
  - On a successful mount it adds `.is-lg-ready` to the host container automatically (a `readyClass` can also be passed in and added on `<html>`) and maintains the diagnostic attributes `data-lg-mode` and `data-lg-frames`.
- `IOSLiquidGlass.rebuild()`: call after a view switch, asynchronous data rendering, SVG chart redraw, or theme change; it refreshes the offscreen scene texture `#glass-scene`.
- `IOSLiquidGlass.createOrbRimSVG(idPrefix)`: produces a `44×44` concentric highlight `<svg class="lg-orb-rim">` with unique gradient IDs (a normal `mount(..., "circle")` call detects and injects it automatically, so there is no need to hand-write a duplicate SVG).

---

## 2. Optical architecture: capsule tab bar vs high-precision circular control `[DEFAULT]`

### 2.1 Retained v3.1.0 optical baseline (refraction, dispersion and antialiasing preserved)

| Shape / host | Core optical and engineering parameters | Design intent and antialiasing notes |
|---|---|---|
| **`"rounded"` capsule tab bar** | `profileTable(3.0, 1.54)`, `bezel = max(10, 0.48*min(hw,hh))`; `PAD = 30`; 4-pass half-resolution blur `step = 1.45`; `u_refractPx = 16.5`; `u_chroma = 0.020` (bevel falloff `0.42`); `clarity = mix(0.28, 0.88, smoothstep(0.02, 0.52, mag))`; saturation `1.22`; `bodyTint` light `0.055` / dark `0.085`; two light sources `L1(-0.34,-0.94)` + `L2(0.60,0.80)` | The center stays moderately soft so it can carry text and icons, while the curved edge region produces a clearly legible bend, slight dispersion, and an optical-thickness rim (`roll` + `innerCatch`) |
| **`"circle"` circular action orb (hybrid architecture)** | **WebGL side**: `r = clamp(dpr, 3, 4)` supersampling (still `132×132` under `1×` emulation); `sceneCv` ceiling raised to `3×` + `imageSmoothingQuality="high"`; enables `OES_standard_derivatives` (`fwidth`) analytic circular-SDF antialiasing; **fully floating-point Snell deflection inside the shader** (skipping the 8-bit `u_mapTex`); `u_refractPx = 10.5`, `clarity = mix(0.95, 0.84, ...)`; removes the sharp WebGL `lip` and attenuates the inner halo with `edgeInnerFade = smoothstep(0.0, 1.35, insetPx)`.<br>**SVG side**: `.lg-orb-rim` overlays a 6-segment linear main highlight ring (`r=21.35`), a top-left radial crescent soft light (`r=20.65`), and a faintly dark outer contour over the light base (`r=21.75`); `.lg-lens--circle > canvas { border-radius: 0; }` | Fully resolves the `1/127` quantization stepping of a `44×44` small orb at `1×–2×` DPR, the grainy top-left highlight, and the double edge aliasing from CSS + Canvas, while preventing the WebGL `lip` and the SVG stroke from competing for the edge and forming a double ring of light |

### 2.2 v2.2.0 Legacy optical preset baseline (historical reference, locked) `[CONTEXTUAL]`

To reproduce the earlier softer visual baseline, the `v2.2.0` parameters are: `profileTable(3.2, 1.52)`, `bezel = max(8, 0.42*min(hw,hh))`, `PAD = 28`, `step = 1.65`, `u_refractPx = 12.5` (`rounded`) / `8.5` (`circle`), `u_chroma = 0.016`, `bodyTint` light `0.10` / dark `0.18`.

---

## 3. Real-background sampling contract and integration steps `[MUST]`

1. **Scene wrapping and self-sampling prevention**: put all page content that must be transmitted through the glass inside `#glass-scene`; the top toolbar, floating tab bar, popovers, drawers and `.lg-lens` itself must sit outside `#glass-scene` or be marked `data-glass-ignore`.
2. **SVG vector chart rasterization**: `drawInlineSVG()` automatically reads the computed styles of `<path>` / `<circle>` / `<rect>` / `<line>` inside `#glass-scene` and draws them into the offscreen canvas; CSS linear-gradient containers can be marked with `data-lg-grad="angle, color pos%, ..."`; complex SVG `transform/use/mask/filter`, pseudo-elements and `<video>` are not fully rasterized.
3. **Hysteretic foreground adaptation (Hysteresis, v3.1 baseline)**: `updateAdaptiveForeground()` samples luminance over the center `[0.2..0.8, 0.25..0.75]`; an initial `<0.46` is judged a dark background, after which `<0.41` switches to `.is-dark-bg` and `>0.51` switches to `.is-light-bg`, coupled with the base `--lg-rim-peak` (light `0.94` / dark `0.66`); v3.2 then multiplies the highlight gain according to the actual background and size. The sampling window has been corrected to the actual panel center after PAD is removed, rather than the center ratio of the clipped texture.
4. **Reuse existing assets**: link the `.lg-lens` / `.lg-orb-rim` / `.is-lg-ready` / fallback media-query rules from [assets/ios-ui-kit.css](assets/ios-ui-kit.css) directly, and mount as follows:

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

## 4. Three-path verification and 4× local magnification acceptance `[MUST]`

1. **Normal path**: `data-lg-mode="webgl"`, `data-lg-frames` increments after scrolling or a chart switch, `sampledSVGs > 0` (when SVG charts are present); scrolling past colorful graphics shows a clear edge bend and optical thickness.
2. **Circular highlight `4×` magnification review**: with `.lg-lens--circle` over light, dark and colorful backgrounds passing beneath it, perform a **`4×` local magnification screenshot visual check** to confirm the outer contour is smooth, the highlight is continuous without graininess, and there are no doubled edges.
3. **Two mandatory fallback paths**: when `prefers-reduced-transparency: reduce` is set before mounting, `mode === "reduced-transparency"`, the canvas and `.lg-orb-rim` are hidden, and the control falls back to a solid color; with WebGL blocked the engine enters `fallback-no-webgl` (`html.lg-fallback`); confirm that the CSS frosted-glass base is shown and text contrast meets the threshold.
4. **Honest real-device boundary**: desktop headless-browser verification does not equal passing on a real device; if touch damping, safe area and GPU frame rate have not been measured on a physical iPhone in Safari before delivery, you must label it **pending iPhone Safari real-device acceptance**.

## 5. v3.2 additions and independent verification boundaries

### Highlight sources and policy for small controls

The original circular control was not a single shader-highlight problem: WebGL had already removed the sharp lip, but the SVG still overlaid a fixed 1.05px full-ring main highlight, a 1.2px crescent, and a faintly dark outer line; a side alpha of .14 and a peak of .94 produce a permanently bright boundary on a small circular control. The original short capsule, for its part, inherited the large tab bar's lip/sheen peaks and directional coverage. You cannot fix this by merely deleting the SVG or weakening global refraction.

Optional additions to `mount(...,shape,options)`:

- `highlight:'auto'` (default) or `'legacy'` (diagnostic A/B, restoring the original specular policy);
- `material:'clear'` (default) or `'regular'` (affects only the highlight convergence amount on small controls; it is not a shortcut for thickening the material);
- `curvature:0..1` (by default estimated from the circular/bound radius and the short edge; an explicit value is for calibrating special shapes);
- `role / radius / power` for automatic continuous binding. When you need a different kind or a concentric shape, call IOSShapes.bind first, then mount.

`highlightPolicy(w,h,luma,options)` can be called independently. The small-size policy phases out progressively between 52–88px on the short edge and between 2.6–3.4 in aspect ratio; the large tab bar at 348×58 keeps a gain of 1. The small-control gain considers luminance, material and curvature together, and the directional highlight range narrows; the SVG main ring width ramps from 1.05 to .75px, the side stop drops to .015, and the dark-side transition is extended. The SVG remains a concentric vector edge, and the WebGL bodySpec converges locally in step; antialiasing, Snell refraction, u_refractPx, dispersion and the global bodyTint keep their original values. When the circular control itself grows larger it naturally exits the small-size policy; not every circular control is permanently weakened.

### Continuous-shape optics

The continuous branch reuses the circular control's fully floating-point Snell profile but switches to the shared shape's 16-bit encoded distance texture and its gradient; it restores rounded's center clarity and the 16.5px refraction amplitude. The CSS path, sampling of the element itself in the scene, the WebGL transparent boundary and the directional highlight all follow the geometry together. The texture is cached at the actual pixel size and refreshed by `ios-shapechange`; small numerical sampling differences exist, so inspect the real edge. Do not apply this new branch's verification conclusions to the old engine or to arbitrary paths it does not cover.

### Local readability

The original global `.is-dark-bg/.is-light-bg` handling is retained. When further protection is needed, load [ios-glass-readability.js](assets/ios-glass-readability.js) and mark a small foreground area; see [glass-readability.md](glass-readability.md) for details. When background text remains legible and the foreground is not disturbed, do not compensate.

### Verification entry points

[optics.html](../tests/optics.html) and its `?baseline=1` use the v3.1 engine/CSS retained with the package as a control; `?no-webgl=1` forces the no-WebGL path; `?theme=light|dark` fixes the theme. Reduce Transparency and Increase Contrast use browser media emulation. For automated verification script coverage, screenshots and items pending real-device checks, see [VALIDATION.md](../VALIDATION.md). JS/Shader compilation, diagnostic attributes or math tests cannot on their own prove that the visuals meet the bar.


## Local optical scene for switches (switch-local-optics.1)

`[MUST]` The global `#glass-scene` is for navigation floating above the page; it cannot serve as the sampling source for a switch inside an opaque panel. The global rasterizer draws elements before text and does not implement the browser's full stacking context, so the see-through cannot be patched by raising the panel's z-index or adding more green to the track.

A switch declares an independent source with `createLocalScene(root, layers)` and passes it to `mount` via `options.localScene`:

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

- `shapeController` is the return value of an earlier `IOSShapes.bind(glass, {kind:'pill'})`; pass it in even when the panel is hidden and the geometry has not been produced yet, so the engine does not replace the existing pill controller with the default continuous one.
- The source root and each ordered layer are the switch's actual elements; the lens and the layers are all direct children of the root. Resolve ancestor backgrounds first (stop searching outward at an opaque semantic solid surface), then draw the real track, local SVG/Canvas/images and the fading white knob in declaration order. Track color and opacity come from computed styles, not a fixed-color texture. The glass and its `data-glass-ignore` descendants do not self-sample; page text behind the panel, sibling layers and the global sampling source do not participate in compositing.
- The local texture uses root CSS pixels as coordinates, with refraction margin on all sides, roughly `(轨道宽高 + 92px) × DPR`; it does not grow with the page size. The dock's local displacement comes from its offset and its own CSS transform, while ancestor scrolling, translation, 2D scaling/rotation are applied once by the browser to the final canvas, avoiding mistaking the viewport bounding box for the local width and height.
- After the track's blended color or the knob fade changes, the switch controller calls `invalidate()` on that instance. Local instances do not register global builders and do not observe the whole-page DOM; high-frequency dragging does not trigger full-page rasterization. Local diagnostics include `sampling: 'local'`, `rasterCount`, `textureSize`; they help locate performance issues and source attribution but do not replace pixel checks.
- This is an ordered local scene scoped to a control, not a general-purpose DOM screenshot library. Custom controls must include in layers the actual front-layer elements that need to be transmitted through; this API cannot be claimed to support arbitrary sibling occlusion, perspective, or SVG filters. Complex layers require a separate real screenshot; backgrounds that cannot be expressed should be explicitly downgraded, and you must not fall back to sampling the full page that the panel occludes.
- `mount`'s original six parameters and the global sampling path are retained; local mounting works even when the page has no `#glass-scene`. The no-WebGL / Reduce Transparency paths are retained, and these fallbacks cannot substitute for the real refraction of the normal path.

Regression entry points: [switch-application.html](../tests/switch-application.html), [switch-application-check.mjs](../tests/switch-application-check.mjs).


## Context menu scope

`options.sceneRoot` names the root of the menu's actually visible content panel; it draws backgrounds/text in that subtree's order, same-level positioned siblings in z order, and clipping, avoiding the old "draw all text last" behavior that punched through opaque layers behind it. This branch can be destroyed independently, and content outside the menu is not sampled; the local switch still uses `localScene`, and the default path for ordinary navigation is unchanged. The menu scope's blur pass has a step of 3.0 while other branches remain at 1.45, preserving real edge refraction while softening dense backgrounds; do not change this parameter globally. For wiring, scope and limitations, see [overlays-and-menus.md](overlays-and-menus.md#exact-boundaries-of-scoped-optics).


## Switch-specific crystal preset

`opticalPreset:'switch-crystal'` is enabled only on the `localScene + continuous` path used by switches; when this preset is not passed, the original shader constants, blur pass and refraction amplitude stay unchanged. The menu's sceneRoot-specific parameters also stay unchanged.

The preset uses center/edge clarity of .98/.94, saturation 1, neutral tint light/dark .008/.012, blur step .45, an in-track refraction amplitude of 7.5 CSS px, and dispersion .012; it reduces the original saturation boost, center darkening, broad frost and hard lip highlight while preserving the soft directional highlight and volumetric roll. `u_trackRect` comes from the real track's position and size in local glass coordinates: across the 0–2px range outside the actual pill outline it smoothly reduces deflection to .16 times, avoiding smearing the track color across the entire inflated region. The surrounding surface is still read from the original local DOM texture, so the fill is neither fixed nor is the opaque-layer isolation relaxed.

`diagnostic.optics` only serves to locate whether the preset is wired in; you still need real comparison screenshots, sensitivity to track detail changes, color error of the surface outside the track, light and dark switch states, and occlusion regressions. The mere presence of parameters cannot be used to claim that transparency passes.
