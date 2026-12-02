# Cross-Device Adaptation, Size Classes, and Safe Areas (Adaptive Layout)

- **Load when**: designing multi-device responsive breakpoints, wide-screen split columns (Split View / Sidebar), keyboard and mouse hover compatibility, four-edge Safe Area avoidance, or dynamic yielding by a bottom floating bar.
- **Skip when**: only adjusting details inside a single card or a static colour contrast.

---

## 1. Rebuild the Wide-Screen Layout by Size Classes `[MUST]` + `[CONTEXTUAL]`

**Stop forcing every desktop web app into a narrow phone strip centred in the page (never a lonely narrow list in the middle of a `1440px` screen)** `[MUST]`. Route by available viewport width and content form `[CONTEXTUAL]`:

- **Pure reading / single-column long-form flow**: use `.readable-column` (`max-width: var(--readable-max, 42rem)` ≈ `672px`) to limit the line width for optimal readability.
- **Multi-zone / master-detail workspace (`>=900px`)**: `.app-shell` expands the left sticky `248px` `.app-sidebar` and hides the mobile floating top bar/bottom bar; the content area uses two-column comparison or single-column vertical stacking according to the content structure (see [composition-and-lists.md](composition-and-lists.md) in detail).
- **Master-detail list and detail Split View (`>=1120px`)**: the list and the right-hand detail Inspector sit side by side on the same screen; **only in this kind of wide-screen left/right split** keep the `.is-selected` selection background on the currently active list row; **a mobile narrow-screen single-column index list must never persistently highlight the first row** `[MUST]` (because what the user taps opens is a navigation or a modal, and a permanent grey background misleadingly implies "currently open").

---

## 2. Touch-First and Fine-Pointer Dual-Mode Adaptation `[MUST]` + `[DEFAULT]`

- **Touch baseline** `[MUST]`: interaction hit areas on mobile and tablet are **≥`44×44px`**; **never rely on mouse `hover` to reveal key functions or action buttons**.
- **Fine-pointer isolation and keyboard reachability** `[DEFAULT]`:
  - use `@media (hover: hover) and (pointer: fine)` to wrap `:hover` row highlighting, preventing a sticky hover state after a touch tap;
  - fully preserve the keyboard `Tab` order, the `2px` `:focus-visible` focus ring, `Escape` to close overlays, and arrow-key control for charts/segments; dense desktop tool widgets may be tightened appropriately to `28–36px`.

---

## 3. Four-Edge Safe Area, Landscape Notch, and Dynamic Bottom Avoidance `[MUST]`

- **viewport and horizontal overflow prevention**: the HTML declares `viewport-fit=cover`; the main container uses `100dvh` to accommodate the dynamic address bar, and uses **`overflow-x: clip`** (never `overflow-x: hidden`, which breaks the `position: sticky` Sidebar and sticky-header interactions).
- **Four-edge safe area (especially phone landscape `844×390`)**: in landscape the notch/Dynamic Island sits on the left and right sides, so all page left and right padding must take `max(var(--page-pad), env(safe-area-inset-left))` and `right`; never handle only the bottom Home Bar.
- **Dynamic bottom floating avoidance (replacing hard-coded fixed pixels)**: use the `ResizeObserver` inside `IOSUIKit.initChromeObservers` to measure the occupied height of `.js-bottom-floating` in real time and write it to `--floating-bottom-h`; the bottom whitespace of the main content and `.secondary-band` takes `calc(var(--floating-bottom-h, 82px) + 38px)`, ensuring the last item of content still scrolls fully above the bottom bar at 200% text size with ≥`24px` clearance retained.
- **Foldable and dual-screen progressive enhancement** `[CONTEXTUAL]`: when the outer screen's aspect ratio is short and wide, move the primary navigation to the side; when `@media (horizontal-viewport-segments: 2)` is supported, use `env(viewport-segment-*)` to avoid the centre-axis crease.

- **Verification method**: measure actual rendering at `320 / 375 / 393 / 430 / 768 / 1024 / 1440` widths and in `844×390` landscape, with `document.documentElement.scrollWidth <= window.innerWidth` passing across the board; scroll to the very bottom of the page and check that the last row keeps ≥`24px` clearance from the floating bottom bar, and check that the mobile single-column list has no persistent selection highlight.
- **Reference sources**: [HIG Layout](https://developer.apple.com/design/human-interface-guidelines/layout#Size-classes) · [HIG Split views](https://developer.apple.com/design/human-interface-guidelines/split-views) · [HIG Pointing devices](https://developer.apple.com/design/human-interface-guidelines/pointing-devices) · [WWDC25/356](https://developer.apple.com/videos/play/wwdc2025/356/)
