# Overlays, menus, and modal windows (Overlays, Sheets, Popovers & Menus)

- **Load condition**: read when designing or implementing a Sheet (bottom/centered modal panel), Popover (anchored bubble), Context Menu, Toolbar pull-down menu, Action Sheet, or Alert confirmation dialog.
- **Skip condition**: skip when the page has no overlays, dialogs, pull-down menus, or press-and-hold interactions.

---

## 1. Quick selection among four overlay types `[CONTEXTUAL]` + `[MUST]`

| Component | Responsibility | Narrow screen (`<768px`) behaviour | Wide screen (`>=768px`) behaviour |
|---|---|---|---|
| **Sheet (worksheet `.ios-sheet`)** | Subtasks related to the current context with clear boundaries (create, edit, detail panel) | Slides in from the bottom with a large concentric corner radius (supports `medium` / `large` detents) | Centered Form/Page Sheet (max width about `540–620px`, corner radius `34px`) |
| **Popover (`.adaptive-popover`)** | Lightweight property settings or a quick tool menu opened from the trigger control | `[MUST]` **automatically falls back to a bottom Sheet** (never force a small bubble with a pointed tip onto a narrow screen) | Pops out anchored tightly to the trigger source; clicking outside closes it automatically and **keeps the changes made** |
| **Pull-Down / Context Menu** | View-level sorting/preferences, or high-frequency quick actions for a target item | Expands from the trigger button or the press-and-hold target anchor (at most 1 level of submenu) | Anchored or right-click menu; interaction is immediately available, and a brief scale/opacity transition does not block input |
| **Action Sheet / Alert** | Branching confirmation or blocking irreversible crises (e.g. `.action-dialog`) | Pops out anchored at the trigger point, or a centered blocking dialog | Anchored at the same trigger point, or a centered Alert |

---

## 2. Sheet: Modal / Nonmodal, Grabber, and button symmetry `[MUST]` + `[DEFAULT]`

- **Modal vs Nonmodal** `[CONTEXTUAL]`: a `Modal Sheet` carries a translucent dimming scrim (`.overlay-backdrop`) that blocks interaction behind it; a `Nonmodal Sheet` lets the user adjust the canvas behind it while watching, and as it is dragged to full height the material tends toward opaque to signal focus.
- **Detents and Grabber** `[DEFAULT]`: a Sheet with adjustable height provides a `36×5px` **Grabber** at the top (embedded in a `≥44px` tall touch button `.ios-sheet__grabber-hit` with `aria-label="调整或关闭面板"` for keyboard and screen-reader toggling).
- **Single-layer and Dark Elevated constraints** `[MUST]`: show only one Sheet at a time; never nest a second multi-level navigation or a second Sheet inside a Sheet (only a lightweight confirmation Alert may be triggered); **in dark mode, Sheet/Popover/Dialog must use `.surface-elevated` (`#1C1C1E` / `#2C2C2E`)**, and must never continue laying down pure black `#000000`.
- **Button symmetry rule** `[DEFAULT]`: a Single-step Sheet places `取消` at the top left and `完成 / 保存` at the top right (`.is-prominent`); when `Done` exists, pair it with `Cancel` or, in multi-step flows, `Back`; **never show `Cancel + Back + Done` as three buttons at once**; if there are unsaved changes, prompt on close to save draft / discard changes / continue editing.

---

## 3. Popover and menu details `[MUST]` + `[DEFAULT]`

- **Popover lifecycle** `[DEFAULT]`: clicking anywhere outside the trigger closes it immediately and keeps the selected changes; at most one Popover is shown at a time (clicking another tool button switches directly).
- **Context Menu hard rules** `[MUST]`: triggered by press and hold (about `450–500ms`, suppressing system selection) or desktop right-click; include only common commands and hide unavailable items outright (group count `<=3`, at most 1 level of submenu, destructive items marked red and placed at the bottom); **it must never be the only entry point to core functionality**; the Toolbar or a visible area of the page must provide an alternative entry.
- **Toolbar Pull-Down / More `···` menu** `[DEFAULT]`: houses view preferences, unit switching, export, and secondary entries; within a group, pair concise icons only where necessary, and do not pad the list to fill it out.
- **Restrained use of Alerts** `[MUST]`: only for irreversible data destruction, authorization, or blocking failures; buttons `<=3` and using concrete verbs (`删除记录` / `保留`), no vague `OK`, and never set the destructive item as the default primary button.

- **Acceptance method**: at `393px` and `1024px`, open `.ios-sheet` and `.adaptive-popover` respectively and check narrow-screen fallback and wide-screen centering/anchoring; in dark mode verify the Elevated background sits above the underlying `#000000` canvas; test that `Escape` closes and that focus returns exactly to the trigger button after closing.
- **References**: [HIG Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) · [HIG Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers) · [HIG Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus) · [HIG Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)


## Reusable context menu (context-menu-icons.1)

An ordinary settings row container is not a Context Menu. Load `ios-ui-kit.css` and `ios-context-menu.css`, then load in order shapes → liquid-glass → ui-kit → press-feedback → icons → context-menu; place the readability module before the first mount.

```js
const menu=IOSContextMenu.create({label:'消息操作'});
const commands=[
 {id:'reply',label:'引用回复',icon:'reply',group:'message',action:reply},
 {id:'copy',label:'拷贝文本',icon:'copy',group:'message',action:copy},
 {id:'delete',label:'删除消息',icon:'delete',group:'danger',destructive:true,action:remove}
];
menu.bind(messageElement,{items:commands}); // 480ms 长按、右键、Shift+F10
moreButton.onclick=()=>menu.open({anchor:messageElement,items:commands});
// 独立内容表面可显式声明，不能指定为被它遮挡的页面：
menu.open({anchor:panelButton,items:commands,sceneRoot:opaquePanel});
menu.close(); menu.destroy();
```

- A standalone `.ios-context-menu`, 26px full continuous curvature, with background/clipping/shared optical outline in agreement; icons are on the left by default, the icon column is 24px, the vector is 22px, and the label starting point is fixed. Other reasonable system layouts may provide a dedicated variant, but the starting point of each item must not drift arbitrarily.
- A semantic separator appears only when `group` changes; do not mechanically draw a line for every item. Pressing an ordinary item changes only its fill; a destructive item is red and sits in the last group, and where necessary only its icon/text gets a local solid backing for protection, rather than thickening the whole glass.
- `reactions:[{emoji,label,action}]` is the emoji content area; it is kept separate from functional commands/icon slots and allows user Emoji. Core commands also have a clickable entry or keyboard entry and do not rely on press-and-hold as the only channel.
- Press and hold on an element for 480ms; movement >10px, scrolling, or pointercancel clears the timer; repeated system contextmenu and click-through after release are suppressed. Keyboard supports up/down/Home/End/first-character navigation, Enter/Space native button activation, and Escape/Tab to close and return to the trigger. An outside click only closes and does not perform the underlying action; outside scrolling closes, while scrolling inside the menu is preserved.
- Only one menu is kept per page; opening and closing are interruptible, and a new menu is not cleared by an old exit callback. Appearance takes about 230ms (slight overshoot), exit 140ms; with Reduce Motion it is 100ms opacity and no scale. Text and commands are operable immediately; do not wait for an animation lock.
- Use the Popover top layer; inside a native dialog, remain in the dialog's DOM subtree so inert is handled correctly. Position is re-measured against the real anchor/pointer point, visualViewport, and a 12px safe margin; when bottom space is insufficient it expands upward; on narrow screens / at 200% text, internal scrolling is preserved.
- The default sampling root is the dialog / aria-modal panel / `data-ios-optical-scope` containing the trigger, otherwise `#glass-scene`. The root must not default to body, and sampling must not reach outward from an opaque panel into the chat. The glass body and the overlay are excluded from self-sampling; on exit, temporary GPU resources and observers are released.

### Exact boundaries of scoped optics

`mount(...,{sceneRoot})` goes through an independent, destroyable scoped render that interleaves background and text drawing in subtree order and stably sorts same-level positioned siblings by z-index; parent clipping applies, and opaque surfaces drawn later cover earlier text. This differs from the switch's root-local ordered track source and does not change the existing default sampling path of navigation.

This is a Web DOM raster approximation with a constrained scope, not a full browser compositor. Complex blending, perspective, pseudo-elements, cross-origin images, and SVG filters should be verified separately; unsupported complex scenes should provide a reliable solid fallback, and sampling the background through a panel to pass it off as correct glass is not allowed. Normally supported paths keep real refraction and soft highlights, compensating locally only for actual foreground interference.

Verification: [app menu regression](../tests/context-menu.html), [chat demo](../tests/chat-context-demo.html), [automated check](../tests/context-menu-check.mjs).
