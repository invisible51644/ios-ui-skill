---
name: ios-ui
description: "Build, refine, and audit iOS/iPadOS-style HTML and Web UI with expressive refractive Liquid Glass, continuous shapes, local color hierarchy, tactile controls, and optional scroll-driven navigation. Includes reusable zero-dependency assets."
license: MIT
metadata:
  version: "3.3.0-candidate"
  status: "candidate"
  revision: "english-edition.1"
  baseline: "v3.1.0-rc.1 optics and interactions; Web approximations informed by Apple HIG"
  author: ios-ui contributors
---

# iOS UI

Build, refine, and audit iOS/iPadOS-style web UI and interaction prototypes. Preserve high-transparency, visibly refractive Liquid Glass and two-layer touch feedback. Choose composition from the product's content; do not apply a page template from a particular Apple app. On native platforms, prefer system components; the web shapes and motion in this package are approximations.

**Language:** These instructions are written in English. The language of the generated application and its interaction copy must follow the user's request; do not force English on a product merely because this skill is written in English.

## Rule levels

- `[MUST]`: semantics, accessibility, engineering consistency, and optical-protection constraints.
- `[DEFAULT]`: default visual and implementation preferences, overridable by the user or the project's design system.
- `[CONTEXTUAL]`: judged by task, density, size, and usage context; not automatically promoted to a global rule.

## Core decisions

1. **Content and expression** `[DEFAULT]`: Show first what the user needs to know: where they are, the current task, and the information needed to decide. In-app utility pages should not add a brand wordmark, English eyebrow label, marketing tagline, decorative subtitle, or a sentence that restates the title by default. Keep brand identification, first-use guidance, and explanations of complex data when they add real value. An overview establishes focus, an index supports scanning, and a detail view carries content that requires drill-down; lists such as mail, transactions, and health may keep useful preview information according to the task.
2. **Shape follows purpose and size** `[DEFAULT]`: Select circular actions, long capsules, continuous-curvature containers, and compact rounded rectangles independently; do not impose one corner radius across the whole site. Adaptive corner radius determines size, continuous curvature determines the corner transition, and concentric inset determines nesting relationships.
   - **Grouped lists**: For ordinary row-based groups, choose the shape from the actual number of visible items and the height: a single item defaults to a capsule; multiple items use a large-radius continuous rectangle with an upper bound. Re-measure after dynamic insertion, removal, hiding, wrapping, and font changes; reuse `IOSShapes.bindListGroup / bindListGroups`.
   - **Ordinary content cards**: Reuse `IOSShapes.bindCards / bindCard` (`.band-card` / `[data-ios-card]`); apply a full continuous curvature based on measured size and role (`surface` / `compact`); nested card curvature converges below the parent's; **do not turn cards into capsules based on item count**.
   - **Peer action order**: Buttons placed side by side at the same level default to `.ios-action-row` (equal width and height) or `.ios-action-stack` (equal-width stack); filter chips `.ios-chip-row > .ios-chip` keep the exception of content-based width.
   - **The background, clipping, refraction, highlights, and effective hit outline of the same glass component must be consistent** `[MUST]`.
3. **Local colour hierarchy** `[DEFAULT]`: Semantic correctness does not mean colour is required. First distinguish state with font weight, grayscale, shape, position, and text; within a common scanning area, choose the signal most worth noticing now, and reduce the repeated competition of "status + change + category + CTA" for colour. Ordinary selection defaults to a neutral backing; routine success defaults to neutral. Errors, danger, the Health family, multi-category charts, and meaningful labels keep colour as needed `[CONTEXTUAL]`. Do not mechanically limit the number of colours on a page, and do not convey information by colour alone `[MUST]`.
4. **Two-layer composition** `[MUST]`: Scrolling content uses semantic solid surfaces and lives inside `#glass-scene`; floating control layers use glass and sit outside the scene or are marked `data-glass-ignore`. Avoid turning content into glass and avoid glass-on-glass. Layout is determined by content structure; do not force grids, grey section backgrounds, icon-less indexes, or a fixed title composition.
5. **Protect Liquid Glass** `[DEFAULT]`: Prefer the bundled WebGL engine and preserve visible refraction, dispersion, volumetric shading, and high-DPI antialiasing. For small discs and short capsules, converge the specular peak and coverage according to size, curvature, material, and background luminance; the optical strength of a large tab bar must not be reduced uniformly along with them. On the normal path, do not pass off a translucent stroked frosted panel as real refraction `[MUST]`. CSS blur is only a no-WebGL fallback; when Reduce Transparency is on, fall back to a solid surface.
6. **Foreground readability** `[MUST]`: Legible background text is not a defect in itself. First determine whether the foreground is actually interfered with, then adapt brightness, contrast, or a protective backing for the marked local foreground. Do not add global opacity, reduce refraction amplitude, or erase background distortion for this purpose. Pixel probing is an aid; still check the worst scrolling frame.
7. **Interaction, press feedback, and navigation** `[DEFAULT]`:
   - **Unified press feedback**: Load `ios-press-feedback.js` and call `IOSUIKit.initPressFeedback()` (or `setupPressable` for a single element). For content-layer controls (list rows, buttons, segmented items, weekday cells, chips), pressing changes only fill or brightness; do not scale the whole element or turn it into glass. Separate the transient press fill from the persistent selected state; do not fire a click accidentally on slide-out, vertical scroll takeover, or cancel.
   - **Glass-container press deformation**: Standalone glass buttons and short capsules are marked `data-glass-press` and driven by `IOSUIKit.setupGlassPress()`: the container itself physically expands inside a fixed `.glass-press-shell` and brightens internally, refraction refreshes in sync with the shared geometry, and it springs back on release. For a multi-column Tab Bar, add `data-glass-press-local` to activate only the current item locally, without expanding the entire bar.
   - **Liquid Glass switch**: Load `ios-liquid-switch.js` and call `IOSUIKit.setupLiquidSwitch` / `initLiquidSwitches` to upgrade `.ios-switch`. On a light tap, commit the state/track colour immediately on release, and complete the compact glass deformation, displacement, and recovery in parallel on a 200ms timeline without waiting for the full expansion. During a sustained press or drag, keep the full expansion, 1:1 tracking, colour mixing, spring settle, and recovery; the business layer still only deals with `aria-checked` and `change`. **The switch must use a local optical scene, sampling in the order surface → track → fading thumb, and must not sample through an opaque Sheet/Modal to pick up global content. Bound the drag centre and the full outline after expansion/stretch separately; do not rely only on linear over-travel damping.**
   - **Preserve two-layer touch and optional scroll navigation**: Keep `setupTactileButton`, the interruptible sliding backing, and light/dark adaptation. Scroll minimization suits long content and immersive browsing `[CONTEXTUAL]`; once enabled, handle direction lag, micro-scroll, reverse expansion, focus, Reduce Motion, edge fade, and the safe area `[MUST]`.
8. **Detail serves information** `[DEFAULT]`: Compare the visual weight of icons rather than only normalizing their frame size. Settings rows use `.ios-row__content` for wrapping text and `.ios-row__trailing` for the trailing value/chevron/switch; the trailing area aligns stably to the content edge. A single direct switch supports automatic trailing push. A chevron means drill-down; separators align to the content start; numbers and units are clearly ranked. Format units and dates by region, and make chart ticks express the real range and precision. Reference pages are examples only; do not generalize their row height, icon colour, or separator layout to every product.

## Functional icon discipline `[MUST]`

- **Never use Emoji, colour Unicode emoji, kaomoji, or temporary text symbols in place of any functional UI icon.** This includes reply/quote, copy, delete, close, search, navigation, status accessories, and menu actions; do not fall back to Emoji or text arrows when an asset is missing.
- Use reliable, high-quality SVG or another vector implementation, following SF Symbols' geometry, semantics, optical weight, and baseline discipline where possible; this does not authorize bundling Apple proprietary vectors. Prefer reusing the MIT icons in [ios-icons.js](references/assets/ios-icons.js); when an icon is missing, add and verify a high-quality vector; a missing asset should raise an error rather than be silently replaced. Within one component, coordinate visual size, stroke width, alignment, and fill style.
- Emoji are only for content semantics such as message body, emoji reactions, or user-defined avatars; identify them in the DOM with `data-ios-content="emoji"` or an explicit reaction data attribute. Do not use this exception in functional icon slots.
- **A context menu is a separate component; do not use an ordinary settings list/card in its place.** Use [ios-context-menu.js](references/assets/ios-context-menu.js) and the dedicated CSS: large-radius continuous curvature, real scoped sampling, semantic group separators, coordinated icon and text origins, filled press feedback, red destructive actions, interruptible appearance/exit, edge avoidance, long-press cancellation, and keyboard entry. A menu opened from an opaque Sheet/Modal samples only that panel and does not see through to the underlying page.

## Load on demand

Read only the references relevant to the current task; prefer reusing technical assets, and open the source only for customization or troubleshooting. Standard script order: `ios-shapes.js` → `liquid-glass.js` → `ios-ui-kit.js` → `ios-press-feedback.js` → `ios-liquid-switch.js` (place the optional readability module before the first `mount`, and scroll navigation after `mount`).

| Task | Reference and implementation |
|---|---|
| Functional vector icons, Emoji boundaries, and icon audits | [controls.md](references/controls.md) → [ios-icons.js](references/assets/ios-icons.js) |
| Native-style context menus, groups, long press, and panel sampling | [overlays-and-menus.md](references/overlays-and-menus.md) → [ios-context-menu.js](references/assets/ios-context-menu.js) / [CSS](references/assets/ios-context-menu.css) |
| Initial wiring, script order, initialisation order, copying assets | [assets/README.md](references/assets/README.md) |
| Adaptive shape, continuous curvature, concentric nesting, grouped lists, and ordinary cards | [shapes.md](references/shapes.md) → [ios-shapes.js](references/assets/ios-shapes.js) |
| Optical mounting, edge highlights, background sampling, and fallback | [liquid-glass.md](references/liquid-glass.md) → [liquid-glass.js](references/liquid-glass.js) |
| Foreground interference and local adaptation | [glass-readability.md](references/glass-readability.md) → [ios-glass-readability.js](references/assets/ios-glass-readability.js) |
| Scroll collapse and expansion | [scroll-chrome.md](references/scroll-chrome.md) → [ios-scroll-chrome.js](references/assets/ios-scroll-chrome.js) |
| Colour, font weight, units, and product copy | [color-and-typography.md](references/color-and-typography.md), [product-expression.md](references/product-expression.md) |
| Composition and lists | [composition-and-lists.md](references/composition-and-lists.md) |
| Icons, equal-width button groups, segmented controls, week calendars, Liquid Glass switches, sliders | [controls.md](references/controls.md) → [ios-liquid-switch.js](references/assets/ios-liquid-switch.js) |
| Materials and scroll-edge isolation | [materials.md](references/materials.md) |
| Unified press feedback, glass-container deformation, two-layer touch, interruptible motion, and gestures | [motion-and-feedback.md](references/motion-and-feedback.md) → [ios-press-feedback.js](references/assets/ios-press-feedback.js) |
| Navigation and search, overlays, multiple devices, charts | [navigation-and-search.md](references/navigation-and-search.md), [overlays-and-menus.md](references/overlays-and-menus.md), [adaptive-layout.md](references/adaptive-layout.md), [data-visualization.md](references/data-visualization.md) |
| Research basis and the limits of the web approximation | [sources-v3.2.md](references/sources-v3.2.md) |

## Verification and delivery

`[MUST]` Never claim a visual pass based on class names, API presence, or a successful build. Use the [standalone component pages](tests/index.html) to compare against real screenshots and interactions:

- [Context menu regression](tests/context-menu.html) and [chat integration demo](tests/chat-context-demo.html): zero Emoji/symbol fallback in functional icons, content Emoji preserved, long press/move/cancel/right-click/keyboard, groups and red destructive items, 200% text/edge avoidance, interruptible open/close, light/dark, and Sheet/native Modal occlusion pixels.
- [Switch tempo and material comparison](tests/switch-tempo.html): tap commits immediately, 200ms parallel finish, continuous reverse takeover; long press/slow drag/rebound preserved. Use the switch-specific `switch-crystal` optical preset; verify light/dark on/off and the real surface colour outside the track; do not change the defaults of other glass.
- [Real-application switch regression](tests/switch-application.html): ordinary page, opaque Sheet, native Modal, nested scrolling, and CSS rotation/scale; after the occluding layer changes high-saturation text/pattern colour, slider pixels must not change; a local track pattern change must change refraction. Check both-end over-travel at 50/200px and the opposite side of the screen, continuous geometric bounds for velocity reversal/rebound/cancel, trailing alignment for different text lengths and 200% text, light/dark, and CDP touch. Keep running the original component tests; do not substitute the old 48 items for the real-application check.
- [Press feedback and Liquid Glass switch](tests/press-feedback.html) checks settings-row press/slide-out/scroll-cancel/repeated taps, button fill recovery, segmented and week-calendar presses not pre-empting selection, Liquid Glass switch tap/long press/slow drag/fling/reverse/cancel/repeated tap/keyboard, standalone glass buttons and short capsules expanding, brightening, and refracting in real time, local Tab Bar activation, continuous curvature of ordinary and nested cards, equal-width side-by-side buttons, and Reduce Motion mode.
- [Grouped lists](tests/list-groups.html) checks 1/2/3/6 items and dynamic add/remove/hide/wrap/font changes; a single item is a capsule, multiple items cap the corner radius, and content cards do not become capsules. Continuous outline and concentric spacing, dynamic size, four-corner clipping, and hit testing stay consistent; a small disc at 4× magnification shows no double ring or grain on light/dark/colour backgrounds.
- After WebGL mounts, `data-lg-mode="webgl"`, background and `backdrop-filter` are cleared, and refraction is visible when coloured graphics pass behind; check no-WebGL, Reduce Transparency, and Increase Contrast paths.
- Local colour has hierarchy and multi-colour data is not mistakenly stripped; foreground body text ≥4.5:1 on the worst background frame, core icons/large text ≥3:1. Automated estimation is not complete accessibility certification.
- With the scroll module enabled, micro-scroll does not jitter, reverse expansion works, click/keyboard access works, Reduce Motion has no spring, and the last bottom item can scroll out with ≥24px spacing; disabling the module restores static navigation.
- Cover phone/tablet/desktop, landscape, safe area, and 200% text per product; preserve focus, screen-reader names, and non-gesture alternatives.

See [VALIDATION.md](VALIDATION.md) for the package's own verification results. Content not verified in Safari on a physical iPhone is explicitly marked as pending device acceptance. Distribution preserves relative paths and MIT headers and contains no Apple proprietary fonts or SF Symbols. Modify only the user's specified target; do not automatically install, publish, or change existing applications.
