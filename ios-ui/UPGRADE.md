# v3.2.0-candidate 升级说明

本包从 `v3.1.0-rc.1` 独立复制升级。原 `ios-ui-v3.1.0-candidate/` 保留，未替换正式 Skill、未修改任何具体 HTML 应用，未自动安装。

## 安装与使用

ZIP 内顶层为 `ios-ui/`，包含本页、SKILL.md、全部 references、技术资产与 tests。解压到独立暂存目录，确认版本后将完整 `ios-ui` 文件夹复制到所用 Agent 的 skills 目录；例如 Codex 的 `~/.codex/skills/`。已有同名 Skill 时先备份并明确选择版本，避免同时发现两份同名 Skill。候选源目录也可复制后重命名为 `ios-ui` 安装。不要只复制 SKILL.md。

安装后让 Agent 使用 `$ios-ui` 构建或审核 Web UI。核心原则先加载；曲率、滚动、局部可读性按路由读取并复制对应资产。测试页是组件验证夹具，不是要求生成的产品模板。

## 从 v3.1 接入迁移

- 旧 `mount(id,canvas,diag,className,'rounded'|'circle')`、IOSUIKit 接口和原 CSS 类继续可用。小控件默认采用自适应镜面策略；需要诊断原高光时传第六参 `{highlight:'legacy'}`。大型348×58底栏保留原光学参数。
- 增强形体：加载 `ios-shapes.js`，绑定容器，再用 `mount(...,'continuous')`；这个分支也接受已绑定的 pill/rounded/inset 几何。不把宿主CSS改成另一套圆角后继续用旧29px固定折射边界。
- 局部前景：仅有实际干扰时加载 `ios-glass-readability.js` 并标 `data-lg-readable`；不要默认给整个玻璃容器加保护底。
- 滚动形变：按场景加载 `ios-scroll-chrome.js`，接入展开组与当前栏目紧凑组；静态导航无需迁移。完整接线在 `tests/scroll.html`。
- 色彩语义不强制着色；`.ios-status`默认中性。数据系列和需要多色辨识的标签继续使用原有映射。

## 本地验证

在解压后的 Skill 目录运行：

```sh
node tests/run-math.mjs
python3 scripts/validate.py
python3 -m http.server 8763 --bind 127.0.0.1
```

打开 `http://127.0.0.1:8763/tests/`。页面也可直接打开；HTTP更便于统一浏览器、媒体仿真和相对资源诊断。Node验证需要Node18+，静态服务与打包验证需要Python3标准库。Skill资产运行时无第三方依赖、无CDN。

若本机安装 ego-browser，可在本任务的 TaskSpace/Page 上调用 `tests/browser-check.mjs` 导出的 `verify(page,baseURL)`；不要求使用特定浏览器工具，其他浏览器可按 `VALIDATION.md` 中步骤复验。脚本仅自动化其明确断言，不替代截图审查或真机验收。

范围、证据和未验证项见 [VALIDATION.md](VALIDATION.md)，变更见 [CHANGELOG.md](CHANGELOG.md)。

## 同版本分组列表补全

当前目录与版本号仍为v3.2.0-candidate。设置/表单的行式分组不再共用普通卡片圆角：引入ios-shapes.js后调用IOSShapes.bindListGroups()，或单独bindListGroup(el)。已有使用普通bind的分组需先destroy，再交给分组控制器；不用同时运行两套绑定。普通内容卡片无需迁移。可见条目增删、隐藏、换行和字体变化自动更新；CSS无JS回退只覆盖有限静态情境。

新页面为tests/list-groups.html，截图与新增检查在tests/evidence/list-groups-*；现有ZIP以同名更新。
