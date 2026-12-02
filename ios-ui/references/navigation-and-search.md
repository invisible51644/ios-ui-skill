# Navigation Architecture, Native-Style Chrome, and Search (Navigation & Search)

- **Load when**: designing or implementing a floating bottom Tab Bar, a floating top Toolbar (including the circular glass action orb and Large Title collapse), a desktop Sidebar, page drill-down, or search interaction.
- **Skip when**: the work is a standalone local card or a form modal with no navigation bar and no search function.

---

## 1. Three native navigation topologies `[CONTEXTUAL]`

Choose by the breadth and depth of the product's information; do not force in extra fake Tabs or meaningless floating orbs:

1. **Tab Bar (flat, multiple areas)**: `2–5` peer top-level functional areas; each Tab keeps its own scrolling and state, and **never disguise action buttons such as "share / new / refresh" as Tabs** `[MUST]`.
2. **Hierarchical Stack + Top Toolbar (hierarchical drill-down)**: progressive movement from the main list → detail page, with a `<` back icon at the top left (do not write a redundant "Back" label, and do not put a circular outline around the back arrow).
3. **Split View + Sidebar (wide-screen multi-column)**: on Regular wide screens (`>= 900px`) automatically switch to a sticky `Sidebar` on the left (tree of ≤2 levels), and hide the mobile floating glass top and bottom bars.

---

## 2. Verified native-style floating navigation components (assets ready to reuse) `[DEFAULT]`

[assets/ios-ui-kit.css](assets/ios-ui-kit.css) and [assets/ios-ui-kit.js](assets/ios-ui-kit.js) already contain the following native-style components, verified across multiple viewports:

### 2.1 Compact floating bottom capsule Tab Bar (WebGL Liquid Glass)
- **Dimensions and proportions**: outer frame width `min(calc(100% - 40px), 348px)` (avoid it becoming too wide and touching the edges), height `58px`, padding `4px`, corner radius `29px` (the `"rounded"` optical engine).
- **Internal interaction**: `IOSUIKit.initSlidingTabBar` drives the continuous sliding capsule indicator `.tabbar-indicator` (`--tab-idx`) plus two-layer touch `.tab-btn`; the active item uses `--sys-blue` (icon and label in the same colour), stacked vertically in portrait with short, clear labels (never an icon-only Tab Bar with no labels).
- **Accessory / Prominent Tab** `[CONTEXTUAL]`: if a persistent accessory bar is needed (such as a media MiniPlayer), it may attach above the tab bar and minimise as the page scrolls; the far right may carry an independent search or core action entry per task; a create button is still an action and is not disguised as a navigation Tab. Never put a one-off, single-page action into the global Accessory slot `[MUST]`.

### 2.2 Three-zone floating top bar, Large Title collapse, and the circular glass action orb
- **Three-zone grid (`.ios-toolbar`)**: `Leading` (back / view actions; brand only when it has recognition value), `Center` (`.tb-title` compact title), `Trailing` (action buttons / menu entry).
- **Large Title dynamic collapse and Scroll Edge**: `IOSUIKit.initChromeObservers` observes the title sentinel `#titleSentinel` and the scroll threshold: once the initial `34px` (`2.125rem`) large title scrolls out of the viewport, `body.is-title-collapsed` smoothly reveals the top bar's `17px Semibold` centred title; after the page scrolls down, `body.is-scrolled` fades in the `.scroll-edge-top` top isolation scrim, so scrolling body text does not interfere with the top bar controls.
- **Circular action orb (`.lg-lens--circle`)** `[CONTEXTUAL]`: when the mobile view genuinely needs a high-frequency floating action (such as a global quick-create `+`, a view tools menu `···`, or a single-point control on an immersive canvas), place it in `.tb-trailing` and mount `IOSLiquidGlass.mount(..., "circle")`, which automatically provides `3×–4×` supersampled WebGL refraction and a vector `.lg-orb-rim` highlight ring; **do not force a useless theme toggle orb permanently into the top-right corner of every page that has no need for one** (the theme follows `prefers-color-scheme` by default unless the user explicitly asks to switch the preview).

### 2.3 Toolbar grouping and mixing hard rules `[MUST]`
1. Related high-frequency icons share one capsule backing, and the whole bar should hold **≤3 capsule groups**;
2. **Never put text-only buttons (such as `选择` / `编辑`) on the same capsule backing as icon buttons**; multiple text buttons each form their own capsule;
3. The whole Toolbar has at most **1 `.is-prominent` tinted primary action**, placed at the trailing end; the Window title is short, and a second-level drill-down page does not let a Brand Logo take over the centred title slot.

---

## 3. The four Search placements and software-keyboard avoidance `[CONTEXTUAL]` + `[MUST]`

| Placement | Where it applies | Interaction details |
|---|---|---|
| **Bottom Toolbar search** | Single-handed list apps with no Tab Bar (Mail / Notes) | When the same bar holds >2 other buttons, collapse to a magnifier; tapping expands it, and it rises with the software keyboard |
| **Top Toolbar search** | The bottom is already taken by a card stack or playback controls | Place it in the top bar; on a desktop Split View put it on the right of the top bar or at the top of the Sidebar |
| **Dedicated Search Tab in the Tab Bar** | Global search across multiple sections | Exploratory use takes a standard Tab; direct-access use takes a separate `Prominent` button on the right |
| **Inline search in the content area** | **Filters only the current list**, or several independent lists exist (such as a records index page `.search-bar-wrap`) | Place it flush with the top of the target list, clearly conveying the local scope |

- **Four elements of the component** `[DEFAULT]`: magnifier icon + meaningful placeholder + a clear button `.search-clear` (`×`) shown after input + a cancel button `.search-cancel` shown on focus; when there are no results, **you must echo the search term and give a clear hint about the conditions**; a blank whole page is forbidden `[MUST]`.
- **Software-keyboard avoidance** `[MUST]`: a bottom-pinned search field or floating tab bar must sync `--kb-offset` through `window.visualViewport` (already built into `IOSUIKit.initChromeObservers`), so the phone's virtual keyboard does not cover the input field.

- **Acceptance checks**: verify every top/bottom bar button hit area is `≥44×44px`; scroll to verify Large Title collapse and Scroll Edge engagement; at the `900px` breakpoint verify that the floating mobile bars and the desktop Sidebar switch over cleanly; test the Inline search no-results empty state and keyboard focus reachability.
- **Reference sources**: [HIG Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars) · [HIG Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) · [HIG Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)

## 4. Optional scroll transformation `[CONTEXTUAL]`

For long content and immersive browsing, the independent module in [scroll-chrome.md](scroll-chrome.md) can be enabled; static navigation remains a valid default. It handles actual width, foreground recomposition, direction debounce, reverse expansion, focus, and the safe area, and does not replace the existing sliding Tab and two-layer touch implementation.
