# v3.2 research basis and implementation judgements

Search date: 2026-12-02. The following distinguishes official behaviour, Web platform capabilities, and this package's own approximations; unverified video numbers are not cited to prove visual consistency.

| Source | What it establishes | What cannot be claimed from it |
|---|---|---|
| [CALayerCornerCurve.continuous](https://developer.apple.com/documentation/quartzcore/calayercornercurve/continuous) (confirmed by reading the official DocC JSON) | Apple publicly offers two corner curve types, continuous and circular | Apple does not publish a directly copyable mathematical profile in that interface, so n=2.5 cannot be claimed as Apple's original formula |
| [tabBarMinimizeBehavior](https://developer.apple.com/documentation/swiftui/view/tabbarminimizebehavior(_:)) (official DocC JSON read, including the onScrollDown example) | TabView can opt into a scroll-minimise behaviour | It cannot be used to require every navigation to auto-collapse, and it does not prove that this package's spring parameters equal the native ones |
| [Build a UIKit app with the new design, WWDC25/284](https://developer.apple.com/videos/play/wwdc2025/284/) (official page) | The new design covers navigation, toolbars, search, controls, and Liquid Glass | The page abstract alone does not prove frame-by-frame animation timing or Web shader parameters |
| [CSS Borders 4 corner-shape](https://drafts.csswg.org/css-borders-4/#corner-shape) (CSSWG draft) | On the Web, native corner shape and radius are separate dimensions, and corner shape affects border decoration | A draft capability does not mean all browsers already support it; CSS corner shape does not automatically synchronise custom WebGL geometry |

Implementation choices: approximate continuous corners with a local superellipse and compute the radius per use; synchronise clipping and optics through a shared path/field; use normal-direction inset offsets for true concentricity. These are this package's engineering decisions. The highlight strategy is derived from the fixed-peak and coverage problems of the original SVG/Shader; the local readability check estimates contrast from already-composited optical pixels; both require verification in actual rendering.

The other HIG links retained from v3.1 are entry points for further reading and do not mean that every assertion on those pages was re-reviewed page by page this time. Colours and dimensions in the package are described as reusable defaults; future specification updates do not change the design authorisation of existing products.
