# 浮层、菜单与模态窗口（Overlays, Sheets, Popovers & Menus）

- **加载条件**：需要设计或实现 Sheet（底部/居中模态面板）、Popover（锚点气泡）、Context Menu、Toolbar 下拉菜单、Action Sheet 或 Alert 确认框时读取。
- **跳过条件**：页面无任何浮层、弹窗、下拉菜单或长按交互时跳过。

---

## 1. 四类浮层快速选型 `[CONTEXTUAL]` + `[MUST]`

| 组件 | 职责定位 | 窄屏 (`<768px`) 表现 | 宽屏 (`>=768px`) 表现 |
|---|---|---|---|
| **Sheet（工作表 `.ios-sheet`）** | 与当前上下文相关、边界清晰的子任务（新建、编辑、详情面板） | 底部同心大圆角滑入（支持 `medium` / `large` detent） | 居中 Form/Page Sheet（最大宽约 `540–620px`，圆角 `34px`） |
| **Popover（`.adaptive-popover`）** | 由触发控件引出的轻量属性设置或快捷工具菜单 | `[MUST]` **自动退化为底部 Sheet**（禁止窄屏硬塞带尖角小气泡） | 紧贴触发源锚点弹出，点外部自动关闭并**保留所做修改** |
| **Pull-Down / Context Menu** | 视图级排序/偏好，或目标条目的高频快捷操作 | 从触发按钮或长按目标锚点展开（最多 1 层子菜单） | 锚定或鼠标右键菜单；交互立即可用，短促的缩放/透明度过渡不阻塞输入 |
| **Action Sheet / Alert** | 分支确认或不可逆危机阻断（如 `.action-dialog`） | 从触发点锚定弹出或居中阻断弹窗 | 同触发点锚定或居中 Alert |

---

## 2. Sheet：Modal / Nonmodal、Grabber 与按钮对称 `[MUST]` + `[DEFAULT]`

- **Modal vs Nonmodal** `[CONTEXTUAL]`：`Modal Sheet` 带半透明变暗遮罩（`.overlay-backdrop`）阻断背后操作；`Nonmodal Sheet` 允许边看边调背后画布，拉升至全高时材质趋于不透明以提示专注。
- **Detents 与 Grabber** `[DEFAULT]`：可调高度的 Sheet 顶部提供 `36×5px` **Grabber**（嵌入 `≥44px` 高触控按钮 `.ios-sheet__grabber-hit` 并设 `aria-label="调整或关闭面板"` 供键盘与读屏切换）。
- **单层与 Dark Elevated 约束** `[MUST]`：一次只展示一个 Sheet，绝不在 Sheet 内套第二个多级导航或第二个 Sheet（仅允许触发轻确认 Alert）；**深色模式下 Sheet/Popover/Dialog 必须使用 `.surface-elevated`（`#1C1C1E` / `#2C2C2E`）**，严禁继续铺 `#000000` 纯黑。
- **按钮对称规则** `[DEFAULT]`：Single-step Sheet 左上放 `取消`、右上放 `完成 / 保存`（`.is-prominent`）；存在 `Done` 时配 `Cancel` 或多步中的 `Back`，**禁止同时出现 `Cancel + Back + Done` 三个按钮**；若有未保存改动，关闭时提示保存草稿/放弃更改/继续编辑。

---

## 3. Popover 与菜单细节 `[MUST]` + `[DEFAULT]`

- **Popover 生命周期** `[DEFAULT]`：点击触发器外任意区域立即关闭并保留已选修改；同一时间最多显示一个 Popover（点击另一工具按钮直接切换）。
- **Context Menu 铁律** `[MUST]`：长按（约 `450–500ms` 抑制系统选中）或桌面右键触发；仅放常用命令并直接隐藏不可用项（组数 `<=3`、子菜单最多 1 层、危险项标红置底）；**绝不能是核心功能的唯一入口**，Toolbar 或页面可见区域必须存在替代入口。
- **Toolbar Pull-Down / More `···` 菜单** `[DEFAULT]`：收纳视图偏好、单位切换、导出与次要入口；同一分组仅在必要时配简洁图标，不强行凑数。
- **Alert 克制使用** `[MUST]`：仅用于不可逆数据销毁、授权或阻断故障；按钮 `<=3` 个且使用具体动词（`删除记录` / `保留`），禁止含糊 `OK`，且不把危险销毁项设为默认主按键。

- **验收方法**：在 `393px` 与 `1024px` 分别打开 `.ios-sheet` 与 `.adaptive-popover` 核对窄屏退化与宽屏居中/锚定；深色模式下核验 Elevated 背景高于底层 `#000000` 画布；测试 `Escape` 关闭与关闭后焦点准确回到触发按钮。
- **参考来源**：[HIG Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) · [HIG Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers) · [HIG Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus) · [HIG Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)


## 可复用上下文菜单（context-menu-icons.1）

普通设置行的容器不是 Context Menu。加载 `ios-ui-kit.css` 与 `ios-context-menu.css`，然后按序加载 shapes → liquid-glass → ui-kit → press-feedback → icons → context-menu；可读性模块置于首次 mount 前。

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

- 独立 `.ios-context-menu`、26px 饱满连续曲率，背景/裁切/共享光学轮廓一致；默认图标在左，图标列24px、矢量22px、标签起点固定。其他合理系统布局可以提供专门变体，不能随意漂移每项起点。
- `group` 变化才产生一条语义分隔线，不机械给每项画线。普通项按压仅改变填充；危险项红色且位于末组，必要时仅对其图标/文字提供局部实体底色保护，不把整个玻璃加厚。
- `reactions:[{emoji,label,action}]` 是表情内容区；与功能命令/图标槽分开，允许用户 Emoji。核心命令同时有可点击入口或键盘入口，不依赖长按唯一通道。
- 元素长按480ms，位移>10px、滚动或 pointercancel 清除计时器；抑制重复系统 contextmenu 和松手后的穿透点击。键盘支持上下/Home/End/首字定位、Enter/Space 原生按钮激活、Escape/Tab 关闭并返回触发器。外部点击只关闭，不执行底层操作；外部滚动关闭，菜单内部滚动保留。
- 全页只留一个菜单；开合可中断，新菜单不会被旧退出回调清除。出现约230ms（轻微过冲）、退出140ms；降低动态时100ms透明度，不做缩放。文字与命令立即可操作，不等待动画锁。
- 使用 Popover top layer；原生 dialog 内保持在 dialog 的 DOM 子树以正确处理 inert。位置按真实 anchor/指针点、visualViewport、12px 安全边界重新测量，底部空间不足向上展开，窄屏/200% 字体保留内部滚动。
- 默认采样根为触发器所在的 dialog / aria-modal 面板 / `data-ios-optical-scope`，否则为 `#glass-scene`。根不可缺省到 body，也不能从不透明面板向外采样聊天。玻璃本体与浮层排除自采样，退出时释放临时 GPU 资源与观察器。

### 作用域光学的准确边界

`mount(...,{sceneRoot})` 走独立、可销毁的作用域渲染，按子树顺序穿插画背景与文字，并对同层 positioned siblings 稳定按 z-index 排序；父级裁切生效，后画的不透明表面覆盖前面的文字。它与开关的 root-local 有序轨道源不同，也不会改变既有导航默认采样路径。

这是约束范围的 Web DOM 光栅近似，不是完整浏览器合成器。复杂混合、透视、伪元素、跨域图像及 SVG filter 应另验；不支持的复杂场景应提供可靠实体降级，不允许穿透面板采样背景来冒充正确玻璃。正常支持路径保留真实折射与柔和高光，仅对实际干扰的前景做局部补偿。

验证：[应用菜单回归](../tests/context-menu.html)、[聊天演示](../tests/chat-context-demo.html)、[自动检查](../tests/context-menu-check.mjs)。
