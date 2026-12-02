# Native control semantics, collection controls, and icon restraint (Controls)

- **Load when**: implementing buttons, equal-width action groups, liquid glass switches, collection-style filters/week calendars/legend rails, sliders, progress bars, media playback bars, or introducing icons.
- **Skip when**: the content is purely static display text, or there is no form or control interaction.

---

## 1. Collection controls and the Gestalt common region (Gestalt Common Region) `[DEFAULT]`

**A single mutually exclusive set uses a common region by default, avoiding meaningless fragments of separate outlines.** Options that belong to the same mutually exclusive set or continuous sequence should go into a shared neutral base, with selection expressed by a single smoothly sliding backing; tags that can be added or removed independently, multi-select filters, and special business encodings do not have this structure forced on them (for ready-made styles and JS controllers, see [assets/ios-ui-kit.css](assets/ios-ui-kit.css) and [assets/ios-ui-kit.js](assets/ios-ui-kit.js)):

| Semantic scenario | Correct control form and reusable assets | Anti-patterns not to reproduce |
|---|---|---|
| **Finite mutually exclusive tabs**<br>(metrics, periods, category filters, units, appearance, and other `2–5` items) | `.segmented` + `IOSUIKit.initSegmentedControl` + `initPressFeedback`: a shared continuous neutral base `--seg-track` and a single sliding neutral backing `--seg-thumb`, laid out at equal width with text only or icons only; pressing an unselected item provides only a transient base fill, and the backing moves only on release; pressing the selected item only slightly deepens the backing's brightness | Multiple independent bordered capsules (Chips); highlighting an ordinary segment with a solid blue fill and white text; sliding the selected backing away immediately when an unselected item is pressed |
| **Seven-day continuous week calendar**<br>(switching data across days) | `.week-cal__capsule` + `IOSUIKit.createWeekCalendar` + `initPressFeedback`: **a single complete capsule encloses the weekday text, the date number, and the bottom data dot together**; a single sliding rounded backing `.week-cal__thumb` (`24px`) selects the weekday and the date as one unit, with zero background on unselected items | Wrapping each day in its own small grey square; circling only the date number while leaving the weekday label outside the base |
| **Proportional legend that doubles as an optional highlight filter**<br>(segmented-structure legend) | `.legend-rail-group`: a proportional colour bar `.legend-ratio-bar` on top plus a multi-column legend below separated by thin vertical lines (keeping each item's value and share); **only when the filter is active**, fade in the `.legend-rail.has-filter .legend-rail__thumb` sliding backing | Keeping 4 separate large bordered buttons; or deleting the legend's key values for the sake of formal consistency |
| **Top-level section switching** | A floating compact Tab Bar (`.ios-tabbar`, with `data-glass-press data-glass-press-local` for local activation) or a desktop Sidebar | Using a Segmented Control in place of cross-page top-level navigation |

---

## 2. Button hierarchy and equal-width peer action groups `[DEFAULT]` + `[MUST]`

- **Four style tiers** `[DEFAULT]`:
  1. **`Prominent` (`.ios-btn--prominent`)**: `--btn-primary-bg` with `--btn-primary-fg`; highlight the genuinely primary action of the current area first, avoiding peer competition (**do not add a blue `box-shadow` glow**);
  2. **`Tinted / Soft` (`.ios-btn--soft`)**: low-opacity fill + `--link-fg`;
  3. **`Gray / Neutral` (`.ios-btn--neutral`)**: neutral grey fill;
  4. **`Plain / Borderless` (`.ios-btn--plain`)**: text-only or icon-only button with no background frame.
- **Peer action group order (equal width and height vs label exceptions)** `[DEFAULT]`:
  - **Side-by-side horizontal peer actions** use `.ios-action-row` (`grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 10px`), and the child buttons `.ios-btn` are automatically equal width and height (`min-height: 48px`) with aligned edges;
  - **Vertically stacked primary/secondary actions** use `.ios-action-stack` (full width, `min-height: 48px`);
  - **Filter/multi-select label exception**: `.ios-chip-row > .ios-chip` keeps sizing to its content and is not forced to equal width. Mutually exclusive options still prefer `.segmented`.
- **Press feedback specification** `[DEFAULT]`: after loading `ios-press-feedback.js` and calling `IOSUIKit.initPressFeedback()`, pressing an ordinary button changes only its fill colour or brightness (such as `--btn-primary-bg-pressed`, `--fill-secondary`); **do not scale the whole button and do not glassify it**, and on release restore the resting colour and commit the click only once.
- **Boundary for a white primary CTA** `[CONTEXTUAL]`: on a dark canvas, a highly saturated gradient, or a photographic/video Hero, solid `#FFFFFF` with `#111111` text is a legitimate high-contrast primary CTA; on a pure white `#FFFFFF` canvas, do not build a white button with no outline that relies only on a weak shadow.
- **Destructive action prohibition** `[MUST]`: never make "Delete / Clear / Sign out" a solid blue or highest-weight `Prominent` button; use `.ios-btn--destructive-text` for inline destructive actions. While waiting on an asynchronous submit, switch the button itself to a Spinner plus a verb in progress and set `aria-busy="true"`.

---

## 3. Switch (liquid glass spring switch) vs. standalone Toggle Button `[MUST]` + `[DEFAULT]`

- **Choose strictly by container** `[MUST]`:
  - **Inside a list row (Settings / grouped form)** → use a **Switch sliding toggle** (`.ios-switch`, `<button type="button" class="ios-switch" role="switch" aria-checked="true|false" aria-label="...">`), with the on state using `--switch-on`; do not place it in isolation in free whitespace or in a toolbar.
  - **Outside a list (chart guides, favourite stars, information notes, sort toggles)** → use a **Toggle Button** bound to `aria-pressed="true|false"`.
- **Integrating the liquid glass spring switch (`ios-liquid-switch.js`)** `[DEFAULT]`:
  - **Load condition and order**: load when the page contains `.ios-switch` and needs the full liquid glass press/drag experience, in the order `ios-shapes.js` → `liquid-glass.js` → `ios-ui-kit.js` → `ios-liquid-switch.js`.
  - **Calling it**: call `IOSUIKit.initLiquidSwitches(root)` in bulk, or `const ctrl = IOSUIKit.setupLiquidSwitch(el, { onChange(val, ctrl) {} })` for a single control. The controller provides `ctrl.value`, `ctrl.state`, `ctrl.setChecked(next, { animate })`, `ctrl.toggle()`, `ctrl.refreshColors()`, `ctrl.destroy()`.
  - **Six-phase state machine and business decoupling**: it maintains `idle → pressed → dragging → settling → restoring` internally (plus a `cancelled` fallback), and **the business layer only needs to observe `aria-checked` and the standard `change` event (or `onChange`)**, always seeing only a boolean.
  - **Gestures, keyboard, and fallback**: a quick tap commits the boolean value and track colour immediately on release, with 200ms parallel displacement, compact glass deformation, and recovery; it does not wait for the full expansion; press and hold keeps the glass taller than the track; dragging tracks 1:1, blending the track colour in real time and refreshing refraction; a flick projects and settles by velocity, while a slow drag that pauses returns to the original state; `pointercancel` returns to the pre-gesture state without firing `change`; `Space` / `Enter` / `ArrowLeft` / `ArrowRight` are supported. Without WebGL it falls back to CSS glass, `prefers-reduced-transparency` falls back to an expanded solid circular knob, and `prefers-reduced-motion` switches to overdamped motion with zero overshoot.
- **Default feedback and form switching for a standalone icon Toggle** `[DEFAULT]`: use `IOSUIKit.setupTactileButton` with a two-layer optical backing plus coordinated switching between outlined and filled icons (such as `star` → `star-fill`, `info` → `info-fill`, `target` → `target-fill`); never distinguish the two states by a slight colour adjustment alone; if placed inside a standalone glass circular control or short capsule, add `data-glass-press` + `IOSUIKit.setupGlassPress` so the container itself expands and brightens.

---

## 4. Three-way split of progress bars, form sliders, and media scrubbers `[MUST]`

| Control type | Applicable scenario | Visual and interaction structure | HTML semantics and hit area |
|---|---|---|---|
| **Progress Bar (read-only)** | Goal completion, upload/download progress | Continuous rounded solid track `.ios-progress` (`6px` high, **no dot thumb**) | Native `<progress value max>`; never wrap `<input type="range">` |
| **Form Slider (form adjustment)** | Goal setting, volume, brightness, numeric ranges | `.ios-range-wrap`: **a clearly visible circular thumb (`24px`) even at rest** | Native `<input type="range">` + `≥44px` transparent hit area + `touch-action: pan-y` |
| **Media Scrubber (playback bar)** | Audio and video playback progress (tight space) | `.ios-range-wrap.is-scrubber`: thins at rest and hides the dot; `:hover` / `:active` / `:focus-visible` reveals the thumb and thickens the track | As above, with `tabular-nums` current/remaining time on both sides |

---

## 5. Icon system and restraint rules `[MUST]` + `[DEFAULT]`

1. **Licensing and zero-CDN sourcing** `[MUST]`: use an MIT/ISC open-source vector icon library (such as `@phosphor-icons/core` or `lucide`), inline the required icon paths into the project (you can inject them centrally with `IOSUIKit.createIconRegistry`), and keep the licence notice intact; **never bundle or copy Apple SF Symbols proprietary vectors without authorisation; never use Emoji, coloured Unicode emoji, kaomoji, or ad-hoc text symbols as functional icons. When assets are missing, add and verify high-quality vectors, and do not fall back; avoid crude temporary line drawings.**.
2. **Division of labour between font weight and style** `[DEFAULT]`:
   - Bottom navigation Tab / desktop sidebar use `-fill` solid icons with clear visual weight;
   - Top toolbar circular buttons, back/step arrows, and search use clearly linear or `-bold` icons;
   - For scenarios such as detail-page headers that **genuinely need an icon badge**, prefer a full-bodied shape (not a thin human silhouette) on a neutral black/white/grey circular base; do not casually put colourful blocks behind every list row.
3. **The no-icon restraint principle** `[DEFAULT]`: for frequently scanned raw/history index lists, when the text category itself is already clear and direct, **"no icons" is often the most refined, cleanest solution**; never cram in decorative icons just to complete the "icon + title" two-column layout.
4. **Touch hit areas** `[MUST]`: all clickable buttons and icon-only actions must measure ≥`44×44px` in hit area, and icon-only buttons must have an explicit `aria-label`.

- **References**: [HIG Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) · [HIG Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles#iOS-iPadOS) · [HIG Sliders](https://developer.apple.com/design/human-interface-guidelines/sliders) · [HIG Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)

## 6. Icon optical weight and internal space `[DEFAULT]` / `[CONTEXTUAL]`

- Within one tool group, unify the icon family, terminals, and joins first; a 22px frame does not guarantee equal visual weight. Compare solid area, internal whitespace, and stroke width: thin, elongated shapes can be enlarged slightly, and solid blocks can be reduced slightly. Common 20–24px line icons start at roughly a 1.7–2px stroke width; size, icon family, and foreground contrast determine the final value, and this range is not a fixed specification.
- SVGs keep their original viewBox proportions; arrows, play triangles, and the like may take a slight optical offset: check them side by side visually first rather than writing a random offset for each icon. Do not bold every path globally or fake weight with text-shadow.
- A chevron is a secondary drill-down hint, usually smaller than the primary icon and lighter in grayscale; use a check for selection confirmation and a direction change for expand/collapse, and do not add a decorative chevron to actions. Preserve RTL semantics; `.ios-chevron` is reusable, and when a larger touch area is needed, place it inside a row button.
- Establish the order "leading content / primary text / value and accessories" within a row. The separator aligns to the start of the current row's primary text (`--row-text-inset`); do not hard-code 68px just because a reference page has icons. Multi-line lists adjust to the primary text structure, and the same row height is not required in every scenario.
- Keep the ≥44px hit area separate from visual size: use a sufficiently large outer button/label for a visually small button, and a circular glass background must not be stretched into a rectangle; do not let a pseudo-element hit area intrude into an adjacent action. Touch requirements take precedence over compact desktop presets.

Verification fixtures: [press-feedback.html](../tests/press-feedback.html), [list-groups.html](../tests/list-groups.html).


## Switch local optics and bounded spring fixes

`[MUST]` Use the bundled `ios-liquid-switch.js`; do not copy the old `raw * 0.32` logic or drive the switch with a page-wide `IOSLiquidGlass.rebuild()`. The controller creates its own local optical scene in the DOM automatically, so it can be placed in a Sheet / native Modal outside the global scene, with no need for the business layer to move panel or message DOM.

- Within the effective travel, thumb displacement tracks local finger displacement 1:1; beyond the endpoint, resistance increases as `L × (1 − exp(−d/L))`, with `L=4 CSS px` by default, and `maxElasticOffset` may only be adjusted within 0–4px. No matter how far the pointer moves, the centre never goes more than 4px past the endpoint.
- Bound the spring position, the limited-velocity input, and the final expansion/velocity-stretch profile separately: by default the full horizontal profile extends at most 10px beyond the track and the vertical at most 6px. Keep a slight rebound when the bound is reached; do not disable dragging, turn off glass expansion, or cut the entire animation to pass tests.
- Pointer vectors are converted through the inverse matrix of ancestor 2D transforms; nested scrolling and 2D scale/rotation do not change local travel. Perspective/3D projection is outside this approximation model and needs separate verification.
- `controller.state` adds `travel`, `elasticLimit`, `bounds` for continuous interaction tests; `phase/x/velocity/morph/value/material` are still retained. `refreshColors()` re-samples the real background after external changes to custom local styles; `destroy()` releases local optical resources.

## Stable trailing area in settings rows

`[MUST]` The leading text may wrap, the trailing accessory must not shrink, and it must always align to the content's trailing edge. Multiple trailing values and the chevron are merged into one `.ios-row__trailing`; do not rely on the text's natural width, hand-written spaces, or a different margin per row. Example:

```html
<div class="ios-row">
  <span class="ios-row__content">接收新消息时保留消息内容预览</span>
  <span class="ios-row__trailing">
    <button class="ios-switch" role="switch" aria-checked="true"
            aria-label="消息内容预览"></button>
  </span>
</div>
<div class="ios-row">
  <span class="ios-row__content">消息保留时间</span>
  <span class="ios-row__trailing"><span>永久</span><span data-ios-icon="chevron-right" aria-hidden="true"></span></span>
</div>
```

The CSS text area uses `flex:1 1 0;min-width:0;overflow-wrap:anywhere`, and the trailing area uses `margin-inline-start:auto;flex:0 0 auto`, RTL-compatible. A single direct child switch, `.row-value` / `.ios-row__value`, or a chevron is also pushed to the trailing edge automatically; new structures should prefer explicit content/trailing to avoid mistakenly applying text flex rules to icons or status. Do not clip dynamic type with a fixed row height.


## Functional vector assets and auditing `[MUST]`

`ios-icons.js` bundles open-source vectors from the same family, unified to a 24×24 viewBox, round terminals/joins, and a 1.8px stroke width; `reply/copy/delete/forward/more/close/search/check/quote` and others cover common actions completely, rather than fixing only three particular symbols. Follow the semantics and optical balance of system symbols, and do not claim these SVGs are SF Symbols.

```js
IOSIcons.svg('reply');                       // 内联字符串；未知名称抛错
button.append(IOSIcons.create('reply'));     // 装饰图标，按钮自己有名称
IOSIcons.render(document);                  // [data-ios-icon="reply"]
const issues = IOSIcons.audit(document);    // 功能图标槽与纯符号按钮
// 新图标须是审核过的 24×24 SVG；不能用文本/Emoji 补洞。
IOSIcons.register('custom-action', vettedSVG);
```

The audit rejects text/Emoji in functional icon slots, missing vectors, and symbol-only functional buttons. It does not replace visual inspection: check size, optical weight, stroke width, baseline, and light/dark contrast side by side. Message bodies, reaction areas with `data-ios-content="emoji"`, and `data-react/data-emoji/data-toggle-react` buttons are content exceptions; user avatars are separately and explicitly marked as content. Ordinary text-only actions do not require icons to be added.


## Switch tap tempo and crystal material (switch-tempo-crystal.1)

Only the switch is adjusted; menu, floating island, navigation, and glass button parameters are unchanged.

- `tapping` is a separate tap path: when there has been no drag and the press before release lasts less than 140ms, release synchronously commits `aria-checked` / `change` and the track colour. On the 200ms timeline, displacement uses a monotonic cubic ease-out, with slight glass deformation and recovery in parallel, peaking at about 0.55; it does not go through the "full expansion → settle → shrink" waiting chain. The actual end of the display is quantised by one sampled frame, so record the measured value; do not pass on a constant-declared duration.
- The initial press first enters a slight deformation, and a sustained press beyond 140ms automatically expands fully; crossing the existing drag threshold immediately enters the full drag path. Long press/drag still use the existing colour blending, local sampling, velocity projection, spring attraction, and recovery. Pressing again immediately takes over the current position and form and clears the current tap timeline; it does not queue, and it does not use a delayed task that waits for the morph to reach 0.92.
- Enter, arrow keys, assistive clicks, and animated `setChecked` also use the immediate-commit path; holding Space can still present the full form. `setChecked(...,{animate:false})` and cancel/destroy clear the tap timeline; `ctrl.state.phase` gains `tapping`, and the remaining fields are unchanged.
- Switch mount passes `opticalPreset:'switch-crystal'` explicitly, and it takes effect only on the `localScene + continuous` branch: highly sharp transmission, saturation 1, low neutral tint, a narrower blur kernel, and a soft directional highlight. The green/grey comes from the actual track texture, not an inherent glass fill; the glass Canvas still covers by geometry and does not become transparent through global opacity.
- Based on the actual boundary of the track pill, smoothly converge refraction strength outside the track, keep the pronounced magnification/bending inside the track, and let the expanded part show the actual surrounding surface. It is not a fixed colour ring or a pre-made green texture. The local scene, opaque panel isolation, 4px centre elasticity, and full-profile bounds keep their original constraints.

The original full tap-form assertion conflicts with the new requirement, so the original file is kept at `tests/baseline/press-feedback-before-tempo.mjs`; the current check changes that assertion to the compact tap form and makes the condition detection for the two waiting states recognise the new tapping path; the original reverse result, single-change count, and full long-press/drag assertions are unchanged. No long-press, cancel, velocity, count, bounds, local sampling, or other component checks were removed.
