---
AIGC:
    Label: "1"
    ContentProducer: 001191440300708461136T1XGW3
    ProduceID: e0f83ab07f924a526a3b36281849ab64_15d66935ee4e11f1b0c5525400cd780f
    ReservedCode1: 5DZjTkW2u/mUZuE9Hsh8H2Nke+OAVGHWYovBiAB4wxqnJDjW6bk3nyCYtj23b8diNB6kodZuuy7PHTLIzWc5nlv0u4jcBk910da6Y0DZCpA1iMU9UVsBZr/97N4WsxEQUBW84hKzmX/Iu4ZVoPsj5pomFwqHVcVk44IWS2oL/HnaUbyK6E6gnFxHzmI=
    ContentPropagator: 001191440300708461136T1XGW3
    PropagateID: e0f83ab07f924a526a3b36281849ab64_15d66935ee4e11f1b0c5525400cd780f
    ReservedCode2: 5DZjTkW2u/mUZuE9Hsh8H2Nke+OAVGHWYovBiAB4wxqnJDjW6bk3nyCYtj23b8diNB6kodZuuy7PHTLIzWc5nlv0u4jcBk910da6Y0DZCpA1iMU9UVsBZr/97N4WsxEQUBW84hKzmX/Iu4ZVoPsj5pomFwqHVcVk44IWS2oL/HnaUbyK6E6gnFxHzmI=
---

# Third-Party Notices

本文件列出 `ios-ui` Skill 中复用或派生自第三方项目的组件，及其原始许可证与版权声明。
项目自身代码以 MIT 许可发布，见 [LICENSE](./LICENSE)。

分发、再发布或以压缩包形式提供本 Skill 时，**必须完整保留**下列声明及对应源文件头部的版权与许可段落，不得删除或改写。

---

## 1. Lucide（图标矢量路径）

- 使用文件：`references/assets/ios-icons.js`
- 许可证：**ISC License**
- 版权声明（与文件头一致）：
  > Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.
- 上游仓库：https://github.com/lucide-icons/lucide
- 核验依据：上游仓库根 `LICENSE` 为 ISC License（`Copyright (c) 2026 Lucide Icons and Contributors`）。GitHub API 返回的 `license` 字段为 `NOASSERTION`，因此**未**以接口字段或源码内注释作为判断依据，而是逐一核对仓库内 LICENSE 正文。
- 使用形态：仅取用图标 path 数据并在文件内联为注册表；不含上游构建产物、字体或 npm 依赖。ISC 要求的版权与许可声明已完整保留在文件头。

## 2. Feather（图标矢量路径）

- 使用文件：`references/assets/ios-icons.js`（经 Lucide 传承的 Feather 部分）
- 许可证：**MIT License**
- 上游仓库：https://github.com/feathericons/feather
- 使用形态：同 Lucide 条目，版权归属已在文件头的 Lucide 声明句中一并保留。

## 3. gentpan/liquidglass（折射玻璃算法参考）

- 使用文件：`references/liquid-glass.js`
- 许可证：**MIT License**
- 上游仓库：https://github.com/gentpan/liquidglass
- 核验依据：仓库根 LICENSE 文件为 MIT。
- 使用形态：WebGL 折射与高光近似的实现思路与算法结构参考，本项目重写为 `window.IOSLiquidGlass` 自有实现。

## 4. lucaperullo/simple-liquid-glass（折射玻璃算法参考）

- 使用文件：`references/liquid-glass.js`
- 许可证：**MIT License**
- 上游仓库：https://github.com/lucaperullo/simple-liquid-glass
- 核验依据：仓库根 LICENSE 文件为 MIT。
- 使用形态：同上。

## 5. ybouane/liquidglass（折射玻璃算法参考）

- 使用文件：`references/liquid-glass.js`
- 许可证：**MIT License**
- 上游仓库：https://github.com/ybouane/liquidglass
- 核验依据：该仓库**未提供独立的 LICENSE 文件**；MIT 声明来自仓库 `package.json` 的 `"license": "MIT"` 字段与 README 的 License 段。此项为许可证中证据强度最弱的一条，已记录在项目仓库的发布报告 `docs/release-report-2026-12-02.md` 未解决事项中（该文档不随 Skill 安装包分发）。
- 使用形态：同上。

> 上述三个上游项目均在 `references/liquid-glass.js` 文件头以注释形式列出仓库地址与 MIT 全文，版权归属表述为 "respective upstream authors"。

---

## 6. 未包含的 Apple 专有资源

本项目**不包含**任何 Apple 专有资源：

- 无 SF Symbols 导出集或字形文件；
- 无 macOS / iOS 系统字体文件（`.ttf` / `.otf` / `.woff`）；
- 无 Apple 官方设计资源包或其派生二进制。

视觉语言参考 Apple Human Interface Guidelines 的公开设计原则，实现为纯 HTML/CSS/JS 的独立近似，与 Apple 无隶属或背书关系。"iOS"、"iPadOS"、"SF Symbols" 等为 Apple Inc. 的商标或产品名称，仅作描述性使用。

## 7. 本项目自有资产

以下文件由本项目独立实现，零外部运行时依赖，采用 MIT 许可，无第三方代码：

- `references/assets/ios-ui-kit.css`、`references/assets/ios-ui-kit.js`
- `references/assets/ios-shapes.js`
- `references/assets/ios-press-feedback.js`
- `references/assets/ios-liquid-switch.js`
- `references/assets/ios-glass-readability.js`
- `references/assets/ios-scroll-chrome.js`
- `references/assets/ios-context-menu.css`、`references/assets/ios-context-menu.js`

---

## 变更记录

| 日期 | 说明 |
| --- | --- |
| 2026-12-02 | 首次建立。逐项核对上游仓库实际许可证文件，而非仅依据源码内许可标记。 |
*（内容由AI生成，仅供参考）*
