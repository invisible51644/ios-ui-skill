---
AIGC:
    Label: "1"
    ContentProducer: 001191440300708461136T1XGW3
    ProduceID: e0f83ab07f924a526a3b36281849ab64_57515f6ced6f11f1b13a525400de85a5
    ReservedCode1: sVsNNP3A+VfWVMuo5ggcIuYmmVgMzij4f2m3ty1kqxiDF0wAHHyOELlmYe27uPn0N9BxasBwi4T/txueJysFMnBDzdPf9DquzqrquLWqU9qWnY/Xcbrgv/9VYpLXTqS/TlmFcbLipCP4TrvD691ADJkzFnEC3TMGfpMNsnBQKBR1VYNCrWPQ8jdKMcU=
    ContentPropagator: 001191440300708461136T1XGW3
    PropagateID: e0f83ab07f924a526a3b36281849ab64_57515f6ced6f11f1b13a525400de85a5
    ReservedCode2: sVsNNP3A+VfWVMuo5ggcIuYmmVgMzij4f2m3ty1kqxiDF0wAHHyOELlmYe27uPn0N9BxasBwi4T/txueJysFMnBDzdPf9DquzqrquLWqU9qWnY/Xcbrgv/9VYpLXTqS/TlmFcbLipCP4TrvD691ADJkzFnEC3TMGfpMNsnBQKBR1VYNCrWPQ8jdKMcU=
---

# CHANGELOG

## 2026-12-02 · 英文版 Skill（english-edition.1）

- `ios-ui/SKILL.md` 与 `references/` 下 16 份 Agent 技术指南翻译为英文；`[MUST]` / `[DEFAULT]` / `[CONTEXTUAL]` 数量与位置、数值、代码标识符、文件路径、链接目标一致。
- 新增语言条款：指令为英文，生成界面与文案的语言遵循用户要求。
- 所有 JS/CSS/光学引擎/动效参数未改动；脚本级哈希前后对比通过。
- 中文原文保留在 `docs/zh-CN/ios-ui/`，并可从标签 `v3.2.0-candidate` 获取；不创建第二个 Skill。
- 版本升至 `3.3.0-candidate`，重新构建两个发布包；安装包条目数保持 47。

## 2026-12-02 · 公开发布准备（Git 仓库与英文文档）

- 新增英文 `README.md` 与 `INSTALL.md`：项目定位、安装、验证、限制与示例；原中文工作区 README 留存于 `docs/internal-readme-zh-2026-12-02.md`（不随公开仓库分发）。
- `.gitignore` 改为白名单：仅放行 `ios-ui/`、`README.md`、`INSTALL.md`、`LICENSE`、`THIRD-PARTY-NOTICES.md`、`CHANGELOG.md`。原黑名单把注释写在规则行尾，Git 不识别行尾注释，实测会把 `docs/`、`tools/`、`demos/` 等内部资产全部纳入提交；已修正并复核为 202 个文件、9.2 MB。
- 未改动 `ios-ui/` 内任何文件；安装包与完整包未重建，哈希保持 `3339d0eb…` / `c232d23e…`。
- 公开仓库与 Release 仍待账号授权后创建；仓库保持私有，直至所有者确认公开范围。

## 2026-12-02 · 收尾：散件归位、安装包引用净化、哈希复核

- 根目录散件 `liquid-glass-button-compare.html` 移入 `benchmarks/`，与既有 `preview-github.html`、`preview-mine.html` 同处；未删除。
- `tools/build-minimal-skill.py` 增加构建期包内引用净化：指向 `tests/evidence/`、`tests/baseline*`、`scripts/`、`*.mjs` 的 Markdown 链接在安装包副本中降级为纯文本标注（保留原路径），构建后自检悬空链接，非零即失败。
- 安装包内 Markdown 相对链接由 129 条（悬空 28）变为 101 条（悬空 0）；`VALIDATION.md` 的分发说明同步改写为与净化后状态一致，历史验证结论未改。
- 重新运行 `ios-ui/scripts/validate.py`、`tests/run-tests.sh`、`tools/verify-release.sh` 与 `skills-ref 0.1.1 validate()`（源码与安装包）均通过。
- 两个发布包重建：完整包哈希不变（`c232d23e…`，证明源码侧无功能变动），安装包因净化更新为 `3339d0eb…`（47 项，248,031 字节）。
- 核实并澄清上一轮"零改动"表述：实际为**运行代码零改动**，改动集中在 1 处元数据、1 处许可证、1 份新增第三方声明、1 份验证文档。
- 未新增功能、未重构引擎、未删除任何文件、未执行 `git init` 或任何远程操作（交由 Hermes 负责）。

## 2026-12-02 · 发布格式化与本地发布准备

- 新增 `THIRD-PARTY-NOTICES.md`：逐项登记 Lucide（ISC）、Feather（MIT）与三个 liquid-glass 上游（MIT）的来源、版权归属与仓库级核验依据；不凭源码内许可标记直接判定可发布。
- `LICENSE` 版权行改为 `Copyright (c) 2026 ios-ui contributors`，并补充第三方组件范围声明；仓库根与 `ios-ui/` 两份内容保持一致。
- `SKILL.md` frontmatter 的 `author` 由个人账号改为 `ios-ui contributors`，其余元数据（`name`/`description`/`version`/`status`/`revision`/`baseline`）未改动。
- 新增安装包 `dist/ios-ui-skill-v3.2.0-minimal.zip`（47 项，仅运行必需）：保留 `SKILL.md`、`LICENSE`、`THIRD-PARTY-NOTICES.md`、`VALIDATION.md`、`references/` 全量、组件页与轻量支撑；排除 `tests/evidence/`、`tests/baseline/`、`tests/*.mjs`、`scripts/`、`CHANGELOG.md`、`UPGRADE.md`。
- 两个发布包均生成 `.sha256` 校验记录；完整包重建后与 `ios-ui/` 逐字节全等。
- `VALIDATION.md` 增加安装包分发说明，解释证据与开发脚本引用在安装包内为空属设计内行为。
- `tools/verify-release.sh` 扩展为双包校验：196 文件、无 `.DS_Store`、完整包逐字节全等、安装包严格子集（47 项）与官方 `skills-ref` 规范校验、哈希记录一致。
- 新增 `.gitignore` 与 README 第十节「公开发布范围」，明确只有 `ios-ui/` 与根级发布文档进入公开仓库。
- README 安装章节重写：手动安装（个人级 / 项目级 / 源码）、插件市场方式当前不可用的说明、官方 `skills-ref` 校验、最简使用示例；不再断言不存在的安装 CLI。
- 未改动任何视觉实现与功能逻辑，未删除任何文件，未创建远程仓库、未执行 push。

## 2026-12-02 · 开关轻点节奏与水晶材质

- 候选修订 `switch-tempo-crystal.1`：200ms并行轻点、即时轨道状态、可中断反向；长按拖动完整路径保留。
- 仅开关启用中性高通透光学预设，维持局部采样、遮挡与几何边界；聊天CSS和其它组件保持原样。
- 757项浏览器检查通过，更新截图、聊天连续触控录屏及验证记录；完整包 `dist/ios-ui-skill-v3.2.0-switch-tempo-crystal.zip`。

## 2026-12-02 · 功能矢量纪律与上下文菜单

- 候选源修订 `context-menu-icons.1`：MUST 禁止功能图标 Emoji/符号回退；新增内联矢量注册表与审计、独立上下文菜单和作用域光学遮挡处理。
- 当前聊天接入验证产物为 `chat-context-demo.html`；其余视觉样式保留。详细回归与截图见候选目录 `VALIDATION.md`。
- 完整包输出 `dist/ios-ui-skill-v3.2.0-context-menu-fix.zip`，保留上一轮完整开关修复与全部旧测试/证据。


## 2026-12-02 · v3.2.0 液态玻璃开关应用场景修复

- 在 `ios-ui-v3.2.0-candidate/` 更新开关局部光学、有限弹性、列表尾部布局及真实应用回归；版本修订标记 `switch-local-optics.1`。
- 完整资产和测试从当前分发 ZIP 恢复到候选源后修改；不覆盖正式 v2.2 源、历史包或既有应用。
- 完整修复包：`dist/ios-ui-skill-v3.2.0-switch-fix.zip`；详细验证与证据入口见候选目录 `VALIDATION.md`。


本文件只记录能够由仓库内文件内容、文件修改时间或 `online-preview/` Git 历史证实的事项。
无证据可查的更早版本不做推测性补录。

---

## 2026-12-01 — 完成 Vital 经验沉淀并建立 `v3.1.0-rc.1` 独立候选目录与分发包

- 完整保护 `ios-ui/`（`2.2.0`）、`~/.hermes/skills/creative/ios-ui/`、`ios-ui-v3.0.0-candidate/`（`3.0.0-rc.1`）、`vital-v4.html` 与 `dist/ios-ui-skill.zip`，上述受保护产物均保持未修改。
- 基于 `VITAL-SKILL-HANDOFF.md` 与定稿版 `vital-v4.html` 构建独立候选目录 `ios-ui-v3.1.0-candidate/`（`metadata.version: "3.1.0-rc.1"`）：
  - 将约束体系收敛为 `[MUST]` / `[DEFAULT]` / `[CONTEXTUAL]` 三级，保护作者高通透、明显真实折射 WebGL Liquid Glass 默认审美立场并明确禁止退化为普通 CSS 毛玻璃。
  - 合并消除 `references/*.md` 规则冲突（包含高精度解析圆片 + SVG 外轮廓、双层触控反馈、集合控件连续滑动底托、六角色色彩纪律、视觉服从内容构图、概览/索引/详情分离、诚实空态与图标克制），并将 Vital 独有产品决策隔离在通用规则之外。
  - 升级 `references/liquid-glass.js` 并新增可复用零依赖 MIT 套件 `references/assets/`（`ios-ui-kit.css`、`ios-ui-kit.js`、`README.md`）。
  - 在 `SKILL.md` 固化基于真实渲染结果（含圆片 `4×` 放大检查与三条降级路径）的防视觉回归验收门禁。
- 新增 `docs/v3.1.0-candidate-report.md` 与候选分发包 `dist/ios-ui-skill-v3.1.0-candidate.zip`（内部保持标准 `ios-ui/` 安装结构），同步更新 `README.md` 与 `MAINTENANCE.md`。

---

## 2026-12-01 — 完成研究建档并建立 `v3.0.0-rc.1` 独立候选目录

- 保留并完整保护 `ios-ui/`（`2.2.0`）、`~/.hermes/skills/creative/ios-ui/`、`design.md`、`benchmarks/`、`demos/`、`dist/` 与 `research/`，上述受保护文件 SHA-256 保持不变，未修改 `liquid-glass.js` 且未生成新的 HTML 页面。
- 基于 `research/` 证据库构建独立候选目录 `ios-ui-v3.0.0-candidate/`（`metadata.version: "3.0.0-rc.1"`）：
  - 重构 `SKILL.md` 为核心原则、四级规则分类（`Must / Default / Tunable / Style`）、构图与材质路由及验收门禁。
  - 按主题拆分 10 份渐进式 `references/*.md`（构图与列表、材质、WebGL 引擎接入与 Legacy 预设、解耦色彩与排版、导航与搜索、控件、浮层与菜单、动效与手势、跨设备适配、数据可视化），并逐字节复制保留 `liquid-glass.js`。
  - 剥离候选 Skill 内的个人本机路径与双副本同步指令，集中迁入根目录 `MAINTENANCE.md`。
- 新增 `docs/v3.0.0-candidate-report.md`，更新 `README.md`；候选版本暂不安装或发布，待后续独立对照测试后再评估转正。

---

## 2026-12-01 — 目录规范化整理（不改内容）

- 建立标准结构：`benchmarks/`、`demos/`、`dist/`、`archive/`（含 `archive/qa/`、`archive/deployments/`、`archive/legacy/`）。
- 归位文件：
  - `preview-mine.html`、`preview-github.html` → `benchmarks/`
  - `preview.html`、`ios27-player-optimized.html` → `demos/`
  - `ios-ui-skill.zip`、`player-final-deployment.tar.gz` → `dist/`
  - `SKILL.md`、`references/`（旧根目录重复副本）→ `archive/legacy/`
  - `preview-v2.html` → `archive/`
  - `player-deployment.tar.gz`、`online-preview-deployment.tar.gz`、`online-preview-orb-deployment.tar.gz` → `archive/deployments/`
  - `qa/`、`qa-orb/`、`qa-player/`、`qa-preview/`、`qa-v2/` ~ `qa-v5/` → `archive/qa/`
- 原位保留：`ios-ui/`（正式源）、`online-preview/`（线上部署源，含 `.git`）、`design.md`（根级设计文档）。
- 未删除任何文件，未修改任何文件内容；整理前后按 SHA-256 校验，`ios-ui/SKILL.md`、`ios-ui/references/liquid-glass.js`、`ios-ui/references/liquid-glass.md`、`design.md` 哈希不变，与 Hermes 安装副本 `~/.hermes/skills/creative/ios-ui/` 仍完全一致。
- 新增 `README.md`、`CHANGELOG.md`。

---

## 当前版本：2.2.0

- 版本号来源：`ios-ui/SKILL.md` frontmatter `metadata.version: "2.2.0"`。
- 该版本包含：结构选择与材质层级规则、iOS 原生控件与层级约束、可选液态玻璃材质（`references/liquid-glass.md` + `references/liquid-glass.js`）。
- 仓库内无版本号变更历史记录，2.2.0 之前的变更不可考证。

---

## 2026-12-01 — 部署与实验时间线（依据文件时间与 Git 提交）

| 时间 | 事件 | 证据 |
|---|---|---|
| 00:01 | `preview-v2.html` 生成 | 文件 mtime；已归档至 `archive/preview-v2.html` |
| 00:17 | `online-preview-deployment.tar.gz` 打包；Git 提交 `0b122d8 Update Site source` | 压缩包 mtime；Git 历史 |
| 00:28 | `preview.html` 生成（即 `online-preview/dist/index.html`，75,129 B） | 文件 mtime + SHA-256 一致 |
| 00:29 | `online-preview-orb-deployment.tar.gz` 打包；Git 提交 `5efcfc9` | 压缩包 mtime；Git 历史 |
| 01:29 | `player-deployment.tar.gz` 打包；Git 提交 `524e262` | 压缩包 mtime；Git 历史 |
| 01:31 | `ios27-player-optimized.html` 与 `player-final-deployment.tar.gz` 生成；Git 提交 `459fcae` | 文件 mtime；Git 历史 |
| 16:02 | `ios-ui/SKILL.md`、`references/*`、`ios-ui-skill.zip` 更新（三者在同一时间点） | 文件 mtime |
| 17:18 | `preview-github.html`（GitHub Skill 对照）生成 | 文件 mtime |
| 17:22 | `preview-mine.html`（自有 Skill 对照）生成 | 文件 mtime |

说明：`online-preview/` Git 仓库共 4 次提交，提交信息均为 `Update Site source`，无 remote 配置，工作区干净。因此部署变更只可确定时间顺序，无法从提交信息区分具体内容差异，差异以对应压缩包与 `dist/` 文件的 SHA-256 为准。
*（内容由AI生成，仅供参考）*
