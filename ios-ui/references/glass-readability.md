# Local foreground readability on glass

Read this when the foreground is actually disturbed by text and graphics passing behind it. Legible background text and pronounced refraction do not automatically constitute a problem.

## Minimal compensation `[DEFAULT]`

First keep the original engine's overall light/dark foreground lag, then mark only the text or icons that genuinely need protection:

```html
<span data-lg-readable>编辑</span>
<span data-lg-readable="icon" aria-hidden="true"><svg><!-- 图标 --></svg></span>
<script src="references/assets/ios-glass-readability.js"></script>
<!-- 在液态玻璃首次 mount 之前加载；不需调用初始化 -->
```

After every actual optical frame, read the WebGL composited pixels under that foreground region; convert sRGB to linear luminance, and compare the worst sampled contrast of the black and white foregrounds. If the original foreground still meets the threshold, keep its color; only when neither foreground can meet it, compute the alpha of the local protective backing by bisection. Small text targets 4.5, large icons 3; if large text meets the WCAG definition of large text, the icon threshold may be used, but do not judge "large" by eye alone. The protective background covers only that run plus a small soft edge, with no second layer of glass, no global thickening, and no reduction of refraction amplitude.

The component CSS provides local `::before` protection. Put the marker on the inline-flex/span that tightly wraps the text/icon, not on an entire Tab bar or a large content container. If an existing element already uses a pseudo-element, add an inner span. When a colored foreground must be retained, verify its real contrast yourself; you cannot rely on this black/white foreground detection while also changing the color with higher-specificity CSS.

## Detection limits `[MUST]`

- Sampling takes about 8×12 points per region, using pixels after refraction/blur/dispersion; the before/after output in `diagnostic.readability` is a **discrete sampling and local backing composite estimate**, not a proof of accessibility for every pixel of the text.
- The worst contrast of a dense black-and-white alternating region cannot be inferred from the background's average luminance. Local sampling can still miss thin lines or small text; check the worst scrolling frame at delivery.
- readPixels on a local region synchronizes the GPU every frame; mark only the necessary small foregrounds, not dozens of data labels. Cross-origin background images, video, complex SVG, or transforms may not be fully captured by the original DOM sampler, and must be compared against the actual rendering.
- Without WebGL, keep the CSS/solid fallback and verify the foreground manually; under Reduce Transparency the local backing is hidden and the solid material foreground is restored. Do not force a backing onto every control that had no interference to begin with.

[optics.html](../tests/optics.html) contains light/dark boundaries, colored graphics, and dense text, making it easy to compare compensated regions with uncompensated regions.


## Menu foregrounds that retain semantic color

Destructive menu items use `data-lg-readable="color"` (text 4.5:1) or `"color-icon"` (essential graphics 3:1). `assessColor` retains the actual foreground RGB and does not automatically switch red to black or white; if the current sampling already meets the threshold, no backing is added, and if it does not, the feasible option requiring the smaller alpha is chosen from the black/white local backings. The backing extent still surrounds only the current text or icon, and the glass is not thickened across the board. The legacy `assess` black/white strategy and the existing screen-reader semantics are unchanged; discrete pixel sampling is still not complete accessibility certification.
