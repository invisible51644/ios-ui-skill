# Optional scroll-driven navigation

Load only when there is long content, immersive reading and genuine floating navigation. Workbenches that switch sections frequently, editor pages and desktop sidebars usually stay expanded. Apple's onScrollDown is an opt-in option, not an obligation for every Tab Bar; this module is a Web behavior model and does not claim a frame-by-frame replica of the native animation.

## Wiring

Load `ios-ui-kit.css` and `ios-scroll-chrome.js`; load the engine separately if you need glass. A complete standalone example is in [scroll.html](../tests/scroll.html).

```html
<nav id="dock" class="ios-scroll-chrome lg-lens lg-lens--rounded" aria-label="栏目" data-glass-ignore>
  <canvas id="dockCanvas" aria-hidden="true"></canvas>
  <div class="lg-content">
    <div data-chrome-expanded><!-- 所有栏目；每项名称与选中语义 --></div>
    <button data-chrome-compact aria-label="展开全部栏目">当前栏目 ⌃</button>
  </div>
</nav>
<script>
const chrome = IOSScrollChrome.attach(document.querySelector('#dock'), {
  collapseThreshold:40, expandThreshold:12, startAt:96,
  expandedWidth:348, compactWidth:156,
  // source: scrollElement, reserveRoot: document.documentElement,
  // 可用 onFrame 将 --chrome-edge 应用到外部底缘隔离层。
});
// chrome.expand(); chrome.collapse(); chrome.state; chrome.destroy();
</script>
```

## Behavior contract

- By default the bar collapses only after 40px of continuous downward scrolling and more than 96px from the top; 12px in the reverse direction expands it; a single jitter under .8px is ignored, and a direction reversal restarts accumulation; within 32px of the top it expands, and overscroll readings are clamped to the valid range.
- Container width is driven by a real spring integration (k220, damping 27, step cap 25ms); icons are not scaled with scaleX. The expanded list fades out first, then the compact current item fades in, avoiding two sets of text overlapping in intermediate frames. The width can be interrupted by a new target with no animation lock; a size change makes the engine rebuild the optical boundary via ResizeObserver.
- `prefers-reduced-motion` or `data-reduced-motion=true` skips the spring. The hidden group uses inert and aria-hidden; focus entering the compact button expands the bar, and after activation focus moves to the selected section. The compact state must have an explicit "Expand all sections" name.
- The module writes `--chrome-progress` and `--chrome-edge`. The edge value approaches 0 within 32px of the top/bottom and is only for a local isolation layer between content and fixed navigation; do not fade the body text or an entire clickable control. The external edge layer sits outside the clipped glass and does not block clicks; its strength adapts to the background.
- Fixed positioning uses the bottom and left/right safe areas and `--kb-offset`. Content padding-bottom uses `calc(var(--floating-bottom-h,82px) + 38px)`. Keep the height fixed and change only the width, to avoid feedback between blank space and the scroll threshold.
- When the software keyboard is needed, pair it with `IOSUIKit.initChromeObservers`; call destroy when a breakpoint hides the navigation or the page unloads. When disabled, keep a static expanded navigation. Do not use automatic collapse as an excuse to save space on every tab.

Tuning thresholds is a contextual decision; you must verify micro-scrolling, reverse and rapid direction changes, nested scroll sources, the Tab key, avoidance of the last row, and Reduce Motion. Real-device touch, the browser's dynamic toolbar and hardware frame rate are verified separately.
