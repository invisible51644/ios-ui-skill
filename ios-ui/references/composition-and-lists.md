# Composition, Hierarchy Rhythm, and List Division of Labour (Composition & Lists)

- **Load when**: planning the overall page structure, secondary extension sections, single-column or two-column arrangement, grouped forms, list information density, or concentric corner radius.
- **Skip when**: only adjusting local colour, a single button state, or pure WebGL parameters.

---

## 1. First principle: visual structure follows content structure `[MUST]`

- **Do not make content fit a rigid template**: neither force every page into the same single column or a homogenised multi-card SaaS tile grid, nor, in pursuit of "formal consistency", hard-cut a grey background onto a page that has no extension content, or cram charts of unequal height or width into a narrow column.
- **UI layer and content layer stay separate but continuous**: business body copy, brand visuals, and lists go into the full-screen scrolling content area `#glass-scene`, so the floating glass top and bottom bars float naturally above it; do not use an opaque solid top or bottom bar to clamp black bands onto the top and bottom of the frame (Letterboxing).

```css
.app-content {
  min-height: 100dvh;
  padding-top: calc(62px + env(safe-area-inset-top));
  padding-left: max(var(--page-pad), env(safe-area-inset-left));
  padding-right: max(var(--page-pad), env(safe-area-inset-right));
}
```

---

## 2. Choosing among the four base composition archetypes `[CONTEXTUAL]`

Choose one, or mix them by section, according to the page's task model and viewport size class:

| Composition archetype | Where it applies | Canvas and surface combination | Counter-example where it does not apply (when to switch) |
|---|---|---|---|
| **Flat / Editorial flowing reading** | News feeds, articles, email body, the canvas carrying a metric's headline conclusion | Light `#FFFFFF` / Dark `#000000` main canvas + `0.5px` inset separators | Multi-group settings forms (missing group boundaries; switch to `Inset-Grouped`) |
| **Inset-Grouped embedded groups** | Settings pages, account preferences, structured forms, monthly history indexes | Light `#F2F2F7` / Dark `#000000` base + `#FFFFFF` / `#1C1C1E` borderless group blocks | Long-form reading flows (wrapping the whole page in cards creates a fragmented feel) |
| **Card / Collection summary grid** | Dashboard extension sections, photo albums, size-matched data comparison areas | `.secondary-band` continuous grey background + borderless solid rounded cards | High-frequency scanning of plain-text indexes (wrapping every row in a card amplifies visual noise) |
| **Split View + Sidebar multi-column** | Regular wide screens (`>=900px`) workbench, master list and detail pages | `Sidebar` on the left + list + detail area (or a `42rem` readable single column) | Narrow-screen mobile views or single-task linear modals |

---

## 3. Continuous secondary sections and single/two-column rules `[CONTEXTUAL]`

- **When to switch `.secondary-band`**:
  - The main reading canvas (pure white / pure black) directly carries the core conclusion and the primary interactive charts. **Only when the core content is followed by extension analysis sections that are rich enough and share a common theme** do you switch to the full-width continuous secondary background `.secondary-band` (light `#F2F2F7` / dark `#121214`, with borderless cards inside), and extend it through `flex: 1 0 auto` to the bottom of the viewport, eliminating the trailing background discontinuity and blank space.
  - If the page is already a native index list, a settings group, or has only a small amount of supplementary text after the main content, keep the original canvas; **never mechanically switch to a grey background to manufacture extra sections**.
- **Single-column vertical vs desktop two-column side by side**:
  - **Equal-height horizontal comparison modules** → two columns at `>= 640px` (`.band-cards-grid` with `align-items: start`, automatically single column on mobile); if there are 3 cards in total and the first card is an overview, set the first card to `.band-card--wide` (full width across), avoiding a hole on the right of the 2nd row of the 2-column grid.
  - **Extension sections that are unequal in height, lean toward continuous narrative, or contain wide trend charts** → force single-column vertical layout at every breakpoint (`.band-cards-grid--stack`), avoiding short cards being stretched taller and leaving large blank areas, or wide charts being squeezed out of shape by a narrow column.

---

## 4. Removing the web look: borderless cards and concentric geometry `[DEFAULT]`

- **Remove CSS borders and diffuse shadows**: solid cards in the content area (`.band-card`) and group containers (`.inset-group`) **take no CSS `border` and no diffuse `box-shadow` by default**; separation relies only on the lightness difference between canvas and card, internal entries use `0.5px` hairline separators (`transform: scaleY(0.5)`), and a `1px` auxiliary stroke returns only under `@media (prefers-contrast: more)`.
- **Restrained single boundary layer** `[MUST]`: build only one grouping boundary at the same level, and avoid repeated card boundaries that carry no extra grouping meaning; genuine sub-groups of complex data may be kept.
- **Grouped list outer outline** `[DEFAULT]`: an ordinary single-item settings group defaults to close to a full capsule; multi-item groups use a full large-radius continuous rectangle, with the group height extending as items are added and the radius set from row height with an upper bound. Count actual visible semantic items, and re-measure after dynamic insertion, removal, hiding, wrapping, or font changes. For an over-tall single item, prioritise complete text; ordinary content cards keep an independent shape and do not follow this rule. Reuse `IOSShapes.bindListGroup / bindListGroups`; wiring and edge cases are in [shapes.md](shapes.md#grouped-lists-adapt-to-their-entries-default).
- **Adaptive shape and concentric outline** `[DEFAULT]`: do not copy fixed radius ranges from component names. Choose the shape by short edge, ratio, and purpose; for wiring of continuous curvature and concentric inset see [shapes.md](shapes.md). Ordinary rounded nesting can approximate with `max(0,r-p)`; a continuous curve needs a shared outline normal offset, and you cannot merely subtract the radius and then claim the geometry is concentric.

---

## 5. Information-architecture division of labour and list semantics `[DEFAULT]` + `[CONTEXTUAL]`

| Page / module role | Responsibility boundary | Presentation principle | Anti-patterns not to reproduce |
|---|---|---|---|
| **Overview page (Overview)** | Answers "what is the overall state right now"; establish a single main focus before drilling down | The main canvas states the core conclusion directly plus 2–3 minimal summaries | Spreading the home page into a homogenised multi-card SaaS dashboard |
| **Raw/history index list (Index)** | High-frequency scanning by time or category with drill-down (for example, an index by date) | **Omit repeated icons and badges when text is already enough to identify the item**; a lightweight index may use a single `48px` row showing "type / primary name + core value + date + `>`" | Giving every row a `40×40` rainbow circular icon plus location / duration / calories / star rating all crammed into one row (like a miniature detail card) |
| **Detail page / detail panel (Detail)** | Fully carries all rich information and actions for a single record | Carries icon badges, geographic routes, interval charts, note editing, and undo-style deletion | Cramming fields that belong on the detail page back into the index list |

- **Choosing between a conventional rich list and a minimal index list** `[CONTEXTUAL]`: when the list serves a task that needs multi-dimensional preview, such as choosing mail, messages, or tracks, surface the core scanning metadata directly (sent time, unread dot, duration, amount; set numbers with `tabular-nums`; avoid too many parallel information anchors) rather than hiding it behind `···`; when the list serves as a pure history scanning index, prefer icon-less minimal index rows (`.ios-index-row`).
- **Trailing accessory responsibilities and DOM compliance** `[MUST]`: `>` for drill-down, `(i)` for viewing metadata, `✓` for selection confirmation, `Switch` for a boolean list toggle, `···` for low-frequency actions. When a right-hand A–Z letter index is present, do not add `>` or buttons; do not nest `<button>` inside `<button>`. For a row with a 40px icon on the left, inset the separator from the left to align with the text start (`left: 68px`).

- **Reference sources**: [HIG Layout](https://developer.apple.com/design/human-interface-guidelines/layout) · [HIG Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) · [WWDC25/356](https://developer.apple.com/videos/play/wwdc2025/356/)


### Settings-row trailing alignment fix

Switches, values, and chevrons have an independent trailing area; the left-hand text takes only the remaining width and may grow taller and wrap. Reuse `.ios-row__content` and `.ios-row__trailing`; within one group, trailing elements align along the same content trailing edge, and long text must not push the trailing area beyond the available width. For structures with multiple accessories, compatibility selectors, and examples see [controls.md](controls.md#stable-trailing-area-in-settings-rows). Measure with different name lengths, 200% text, and different sizes; do not check only a single short string.
