# Material hierarchy, default Liquid Glass stance, and fallback strategy (Materials)

- **Load condition**: read when a page contains a floating navigation bar (Tab Bar / Toolbar), floating action orb, Popover/Sheet materials, or scroll edge isolation.
- **Skip condition**: skip for purely solid-color static content pages with no floating control layer; to mount or debug the WebGL refraction engine, also read [liquid-glass.md](liquid-glass.md).

---

## 1. Personal default design stance: highly expressive Liquid Glass `[DEFAULT]`

- **Real optical expressiveness pursued by default**: this Skill primarily serves the author's personal aesthetic stance. Floating control layers default to WebGL Liquid Glass with **high clarity, clearly visible real refraction, optical-thickness shading (`roll`), mild dispersion, and a smooth directional specular highlight** (mount [liquid-glass.js](liquid-glass.js) and [assets/ios-ui-kit.css](assets/ios-ui-kit.css) directly); users may override this deliberately, but it **never voluntarily retreats to mediocre semi-transparent frosted glass**.
- **Never downgrade in the name of standards or restraint** `[MUST]`: do not downgrade a floating control layer that should use real optical refraction to ordinary `rgba(..., 0.78)` + CSS `backdrop-filter` frosted glass on the grounds of “design restraint”, “Regular material protection”, or “official Apple HIG recommendation”. Content areas may be restrained, but floating optical materials and interaction motion must have real technical expressiveness.
- **The right means of protecting readability**: legible background text is not itself a defect; only when the foreground is actually disturbed, verify contrast through a **lagging adaptive foreground (`.is-dark-bg` / `.is-light-bg`)**, **fine-tuning of edge curvature and center shading**, and, where necessary, a **local foreground protection / `Scroll Edge Effect` isolation layer** (see [glass-readability.md](glass-readability.md)) (body text ≥4.5:1, large text and key icons ≥3:1), rather than thickening and blurring the glass into a plastic frosted slab.

---

## 2. Two material systems and the absolute boundary `[MUST]`

- **Liquid Glass (floating UI control layers only)**: floating interaction layers such as Tab Bar, Top/Bottom Toolbar, floating action button (`.lg-lens--circle`), Popover, and Sheet Chrome.
- **Standard Surfaces (content layer only)**: the page main canvas, list rows (including `Inset-Grouped`), secondary section cards, and data areas use only solid semantic surfaces; **the content layer must not use Liquid Glass or `backdrop-filter`**.
- **Glass on glass is strictly forbidden**: buttons inside a `.lg-lens` floating bar, the Tab indicator backing (`.tabbar-indicator`), and the press halo (`.tactile-halo`) must use fully transparent/semi-transparent vector gradient fills or solid-color transitions; **never nest a second `backdrop-filter` or a second WebGL canvas**.

---

## 3. HIG Regular / Clear contexts and Scroll Edge `[CONTEXTUAL]`

- **`Regular` vs `Clear` semantic calibration**: on tab bars and tool orbs where text or charts pass through densely, maintain readability through `liquid-glass.js`'s soft central scattering (`clarity` gradient) and the adaptive foreground; when the bottom is dominated by large photos/videos and other rich media and the foreground is heavy and bright, a protective darkening gradient (scrim) may be combined to preserve the image detail behind. Do not mix the two visual densities within the same control bar.
- **Scroll Edge Effect (only separates floating UI from scrolling content)**: enable `.scroll-edge-top` only when scrollable body content or charts pass beneath a fixed top toolbar; on static pages without occlusion, do not use it as a decorative fade. Optional styles include `automatic` (multiple controls / dense body content), `soft` (a light gradual transition), or `hard` (hard-edge alignment for desktop / split layouts); keep a single style within one view.

---

## 4. Compatibility and accessibility fallback paths `[MUST]`

CSS `backdrop-filter` **is only an explicit compatibility fallback path** and must not be claimed as Liquid Glass:

| Runtime environment / media query | Actual render path | Conditions that must be met |
|---|---|---|
| **WebGL 1 mounted normally** | `<canvas>` real-time refraction (`.lg-lens.is-lg-ready`) | **Must clear** the host's `background`, `border-color`, and `backdrop-filter: none`, otherwise the fallback base completely obscures the WebGL canvas |
| **No WebGL / shader failure** | `.lg-lens` default CSS `backdrop-filter: blur(20px) saturate(175%)` + `--lg-fallback` | `html.lg-fallback` keeps a crisp outline and contrast |
| **`backdrop-filter` unsupported** | `@supports not (backdrop-filter: ...)` falls back to solid `--lg-solid` | Readability does not depend on a transparent background |
| **Reduce Transparency (`prefers-reduced-transparency: reduce`)** | Force `!important` fallback to `--lg-solid` + `0.5px` separator stroke | Simultaneously use `display: none !important` to hide `<canvas>`, `.lg-orb-rim`, and remove the `.scroll-edge-top` blur |
| **Increase Contrast (`prefers-contrast: more`)** | Add `outline: 1.5px solid var(--lg-ink)` | Improve boundary legibility |

---

## 5. Glass degradation anti-pattern list (do not reproduce) `[MUST]`

1. **Fake frosted glass posing as Liquid Glass**: using only `rgba(28, 28, 30, 0.78)` + CSS `backdrop-filter: blur(20px)` and claiming Liquid Glass is achieved (zero background refraction, zero directional curvature highlight).
2. **Fallback base not cleared after mounting**: after `liquid-glass.js` mounts successfully and adds `.is-lg-ready` (or the instance `readyClass`), the host does not set `background: transparent; backdrop-filter: none;`, so the canvas is covered or double-blurred.
3. **Destroying optical clarity in the name of readability**: raising `bodyTint` opacity globally or maxing out the global blur weight, so the outlines and refractive bending of graphics passing through the glass disappear completely.
4. **Low-precision circular-control graininess and double halo**: using `dpr <= 2` + 8-bit `u_mapTex` + CSS `border-radius: 50%` clipping on a `44×44` circular glass orb, or keeping the WebGL sub-pixel sharp `lip` when overlaying the SVG `.lg-orb-rim`, producing a double edge.

- **Verification method**: scroll real colored charts/images through the glass area and take screenshots to check edge bending and highlights, then verify the `reduced-transparency` and `no-webgl` fallback paths separately.
- **References**: [HIG Materials](https://developer.apple.com/design/human-interface-guidelines/materials) · [HIG Scroll views](https://developer.apple.com/design/human-interface-guidelines/scroll-views#Scroll-edge-effects) · [WWDC25/219](https://developer.apple.com/videos/play/wwdc2025/219/)

Small-size highlight calibration affects only the specular term and SVG peak/overlay of small circular controls and short capsules, and does not uniformly weaken large glass; for material and size strategy see [liquid-glass.md](liquid-glass.md). Background deformation stays clearly visible; “restraint” must not replace the judgment of foreground interference.
