# 可选滚动驱动导航

只在有长内容、沉浸阅读与真实悬浮导航时加载。频繁切区的工作台、编辑页、桌面侧栏通常保持展开。Apple 的 onScrollDown 是启用选项，不是每个 Tab Bar 的义务；本模块为 Web 行为模型，不宣称原生动画逐帧复刻。

## 接线

加载 `ios-ui-kit.css`、`ios-scroll-chrome.js`；如需玻璃另加载引擎。完整独立示例见 [scroll.html](../tests/scroll.html)。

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

## 行为契约

- 默认连续下滚40px且离顶超过96px才收缩；反向12px展开；<.8px 单次抖动忽略，方向反转重新累计；距顶部32px内展开，过量回弹读数夹在有效区间。
- 由真实弹簧积分（k220、阻尼27、步长上限25ms）改变容器宽度；图标不做 scaleX。展开列表先淡出，紧凑当前项随后淡入，避免中间帧两套文字重叠。宽度可被新目标打断，无动画锁；改变尺寸会由引擎 ResizeObserver 重建光学边界。
- `prefers-reduced-motion` 或 `data-reduced-motion=true` 跳过弹簧。隐藏组使用 inert 与 aria-hidden；焦点进入紧凑按钮会展开，激活后焦点转到已选栏目。紧凑态必须有显式“展开全部栏目”名称。
- 模块写 `--chrome-progress` 与 `--chrome-edge`。边缘值距顶部/底部32px内趋于0，仅用于内容与固定导航之间的局部隔离层；不要渐隐正文或整个可点击控件。外部边缘层不放在裁切的玻璃内，不阻断点击；强度按背景调整。
- 固定定位使用底部与左右安全区、`--kb-offset`。内容 padding-bottom 使用 `calc(var(--floating-bottom-h,82px) + 38px)`。保留固定高度、只变宽度，避免留白与滚动阈值形成反馈。
- 需要软键盘时与 `IOSUIKit.initChromeObservers` 联用；断点隐藏导航或卸载页面时调用 destroy。禁用后保留静态展开导航。不要把自动收缩作为节省所有标签空间的借口。

调阈值是情境决策；必须验证微滚动、反向与快速换向、嵌套滚动源、Tab键、末行避让和降低动态。真机触摸、浏览器动态工具栏与硬件帧率另行验证。
