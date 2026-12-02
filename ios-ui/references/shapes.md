# Adaptive corner radius, continuous curvature, and concentric nesting

Read when containers, glass boundaries, ordinary content cards, or grouped lists need coordinated shapes. Changing only colour or text does not require loading source.

## Choosing a shape `[DEFAULT]` / `[CONTEXTUAL]`

| Purpose | Starting point | Adjustment conditions |
|---|---|---|
| Single icon action | True circle; the visual size may be smaller than the touch area | A visual disc smaller than 44px gets a ≥44px hit area around it; the relationship between the hit area and the visual outline must be designed explicitly |
| Long navigation, short action capsule | `pill`, radius half the short side | A capsule is a circular-arc shape; do not force every end into a superellipse |
| Ordinary single-item group | `pill`, radius about half the short side | Only for row-style groups such as Settings and forms; switch to a continuous rectangle when a row is too tall or text would be clipped |
| Multi-item group | `continuous`, based on row height and with the radius capped | Entries within the group increase vertically; do not use half the whole group's height as the radius |
| Ordinary content card, panel | `continuous`, `power=2.5`, `IOSShapes.bindCards` | Choose curvature by measured size and role (`surface` / `compact`), not by turning entry count into a capsule; nested cards automatically converge below the parent card |
| Compact input, tool widget | Smaller continuous radius or ordinary rounded corner | Density, available space, and alignment take priority |

`IOSShapes.adaptiveRadius(w,h,role)` provides overridable starting points for the radius: compact `min(m/2, clamp(.28m,8,18))`, surface `min(m/2,clamp(.20m,12,36))`, sheet `min(m/2,clamp(.13m,24,44))`, navigation/pill `m/2`. The values are default preferences in Web CSS px, not Apple specifications. Do not turn these starting points into project-wide mandatory values.

## Reusable implementation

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

`geometry(width,height,options)` returns `points / path / field / radius / power`, which can be shared by SVG `d`, Canvas `Path2D`, hit testing, and the engine. `bind()` uses a ResizeObserver to update the local CSS path clipping and emits `ios-shapechange`. The parent must be bound first. `kind:'circle'` requires a square; `kind:'pill'` always uses circular ends. `kind:'rounded'` is an ordinary circular arc. Existing circle glass already has analytic antialiasing; **do not bind another layer of CSS disc clipping**.

Continuous corners use a local superellipse `qx^n + qy^n = r^n`. For `n>2`, the ideal curve's curvature approaches zero at the joins with the straight edges; the output is a 64-segment sampled path per corner, and WebGL uses a 16-bit encoded distance approximation of the same-source field with analytic antialiasing. **This is a finite-precision Web approximation, not Apple's private outline, nor an exact Euclidean SDF over the whole domain**. `field()` distances far from the boundary are for optical profile reference only; exact pixel hit testing follows the output path. Modern browsers that support CSS `clip-path:path()` get the same-source boundary; where it is unsupported, bind automatically adopts a same-source ordinary rounded-corner geometry fallback, and you cannot change only the CSS corners to a squircle without changing refraction.

## Continuous curvature for ordinary content cards (`bindCard` / `bindCards`) `[DEFAULT]`

Ordinary content cards and grouped lists share the same continuous-curvature geometry, but **curvature is chosen only by measured size and role, never degraded to a capsule by entry count**, and the smaller radii of older versions are not carried over:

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

- **Default size formula**: the standard card (`role: 'surface'`) uses `min(m/2, clamp(0.22 * m, 20, 34))`; the compact card (`.band-card--compact` / `data-ios-card="compact"`) uses `min(m/2, clamp(0.20 * m, 16, 24))`, where `m = min(width, height)`. CSS fallback tokens are `--card-r: 26px` and `--card-r-compact: 20px`.
- **Nested curvature convergence**: when a card sits inside another `.band-card` or `[data-ios-card]`, `bindCard` automatically constrains the inner radius below the parent's curvature (`min(computed, max(12, parentRadius - 8))`), preventing inner and outer layers from hitting the same upper limit. If a strictly four-side-even normal-concentric relationship is required, use `IOSShapes.bind(child, { insetOf: parent, inset: p })` instead.
- **Responsive updates**: when no fixed `radius` is passed explicitly, `bindCard` automatically recalculates curvature through a `ResizeObserver` whenever the size changes by more than `0.5px`; calling `controller.destroy()` fully cleans up the observer and inline styles.

## Concentric relationship

`inset(parent,p)` moves p inward along the parent contour's normal and outputs a new inner contour; it differs from "keeping the exponent unchanged and reducing r by p". The latter is only an approximation for ordinary rounded corners or visually insensitive cases. The inner contour is not the same superellipse; keep the path it returns, and do not refit a radius and then claim concentricity.

An inset approaching the local radius of curvature self-intersects. This implementation enforces `p < min(.65*r, .9*ρ_min)` (superellipse minimum radius of curvature `ρ_min=r/((n-1)*2^(1/n-.5))`) and throws when the limit is exceeded; use an independent inner shape instead, reduce the corner inset, or apply the concentric relationship only to boundaries that need to echo one another. The child element's size must equal the parent's minus twice the inset, and be even on all four sides. Complex non-uniform nesting or single-sided Sheet bottom corners do not use this helper for now.

## Outline consistency `[MUST]`

- Continuous glass uses `IOSShapes.bind()` followed by `mount(...,'continuous')`; the background, clipping, glass SDF, and highlight normals come from same-source geometry. Do not layer on an additional mismatched border-radius, CSS border, or another SVG stroke.
- The legacy circle and rounded paths are retained. If a custom legacy rounded CSS radius is no longer 29, switch to the shared shape path (pill/rounded/continuous can all bind first and then mount continuous); otherwise the legacy shader still computes with 29.
- `clip-path` affects mouse hit testing and clips outer shadows and focus rings. Put shadows/focus on the outer `.ios-shape-shell`; leave safe space inside the foreground, and do not mask 200% text overflow through clipping.
- The scene rasterizer clips this element's background/bitmap/SVG by the bound shape; complex ancestor clipping, transforms, and pseudo-elements remain subject to existing sampling limits. For such scenes, compare screenshots; do not claim that arbitrary DOM is as precise as a browser screenshot.

Check pages: [shapes.html](../tests/shapes.html), [optics.html](../tests/optics.html), [press-feedback.html](../tests/press-feedback.html).

## Grouped lists adapt to their entries `[DEFAULT]`

The General settings reference supplied by the user demonstrates the **outer outline of a row-style group**: an ordinary standalone single item approaches a full capsule, and a group containing multiple entries extends vertically into a full continuous-curvature rectangle. It is not a rule that all cards use capsules, nor does it require copying that page's icons, text, or row height.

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

The implementation is only a semantic controller over the existing `bind / geometry`; there is no second drawing or optical engine.

- By default it selects **direct children** `:scope > .ios-row`; a wrapper structure can pass `rowSelector`, and each semantic entry is selected only once. Titles, descriptions, scripts, and ordinary cards are not entries. Rows with `hidden`, `display:none`, `visibility:hidden/collapse`, or no actual layout box do not count as visible entries; disabled or unselected rows still count, aria-hidden by itself does not mean visually hidden, and the count does not change with whether rows scroll out of the viewport. Placeholder rows faded only by opacity keep their layout semantics; to truly collapse, use hidden/display:none.
- An ordinary visible single item uses `pill`, `r=min(width,height)/2`. When a long description or large font makes it too tall, or when the capsule would clip the inline text rectangle, use the `single-tall` continuous outline and keep the content rather than cutting off text. A short text wrapping onto another line is not counted as "two entries" just because there is one more text line.
- Two or more items use a continuous outline; by default `r=clamp(可见行高中位数/2,24,32)`, then constrained by half the short side. As entries grow from 2 to 6, usually only the height increases; the corner radius does not grow without bound with group height. 24–32px is a Web starting point, not a published exact Apple value; `minRadius / maxRadius / power / singleMaxAspect` can be passed to adapt to an existing design system.
- `ResizeObserver` watches the container and rows, `MutationObserver` watches additions/removals and hidden/style changes, and recomputation also runs when font loading completes or the viewport changes; the public `update()` is for cases where CSS rules are changed directly but sizes do not change. Observers are coalesced into one frame and disconnected on destroy. visibility hiding keeps the original layout gap; to truly collapse a row, prefer hidden/display:none.
- The first visible row is re-marked, so hiding the original first item does not leave a separator at the top of the group. An empty group drops its surface and border, and both return when entries are added or shown later. Data diagnostics are `data-ios-list-count / data-ios-list-state`; the shape is still carried by the shared path from `IOSShapes.get()`; for an empty group the controller geometry is undefined.
- When the shared path is enabled, the group CSS removes the second clipping from an ordinary border-radius (the computed CSS radius is actually 0; the outline radius is read from controller.geometry or --list-group-radius). Background, child clipping, and hit testing all use the same path; the general bind or glass Shader is not changed.
- CSS `.inset-group` no longer borrows `--card-r`; without JS it provides a capsule fallback for a single direct row, but CSS can only recognize a limited set of states such as explicit hidden. Dynamic real visibility, text safety, and the continuous path follow the JS binding. Do not run ordinary bind and the list controller on the same container at the same time; destroy before switching semantics.

Full interaction fixture: [list-groups.html](../tests/list-groups.html).
