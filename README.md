# iOS UI Skill

An [Agent Skill](https://agentskills.io/) for building, refining, and auditing iOS/iPadOS-style web interfaces — with genuinely refractive liquid glass, continuous-curvature shapes, tactile controls, and zero runtime dependencies.

The skill ships as plain Markdown plus a small set of browser-ready JavaScript and CSS files. There is no build step, no package manager, and no network access at runtime. Copy the folder into an agent's skills directory and it is installed.

> Status: **v3.3.0-candidate**. The rule set and asset API are usable, but this is a candidate release rather than a final 3.3.0.

---

## What it does

Most "iOS-style" web UI stops at translucent panels and a large border radius. This skill encodes the decisions that make the result read as iOS rather than as a theme:

- **A rule hierarchy instead of a mood board.** Every instruction is marked `[MUST]`, `[DEFAULT]`, or `[CONTEXTUAL]`, so an agent knows what is a hard constraint, what is a default that a project may override, and what depends on the task.
- **Real optical glass.** A WebGL engine renders refraction, chromatic dispersion, volume shading, edge highlights, and HiDPI antialiasing. CSS blur is used only as a capability fallback, never presented as equivalent to refraction.
- **Continuous curvature.** Shapes are generated from measured size and role — capsules, continuous rounded rectangles, concentric nesting — instead of one global radius.
- **Tactile interaction.** Press feedback distinguishes content controls from glass containers; the liquid switch commits on release and finishes its geometry in 200 ms while remaining interruptible.
- **Complete component coverage.** Grouped lists, buttons, segmented controls, switches, sliders, context menus, scroll chrome, tab bars, sheets, and an inline vector icon registry.
- **Verification built in.** Twelve browser pages exercise the components, including dark/light themes, 200% text, WebGL fallbacks, occluded glass, and touch emulation. The skill explicitly forbids claiming visual correctness from class names or a successful build.

## What's inside

| Path | Contents |
| --- | --- |
| `SKILL.md` | Entry point: decision framework, rule levels, task routing |
| `references/` | 15 focused guides — composition, materials, controls, motion, menus, navigation, color, accessibility, data visualization |
| `references/assets/` | 9 JavaScript modules and 2 stylesheets, all dependency-free |
| `references/liquid-glass.js` | WebGL liquid-glass engine (`window.IOSLiquidGlass`) |
| `tests/` | 12 standalone component pages used for visual and interaction checks |
| `VALIDATION.md` | What was verified, how, and what remains unverified |
| `LICENSE`, `THIRD-PARTY-NOTICES.md` | MIT licence and upstream attributions |

The assets are ordinary `<script>` and `<link>` files. They do not import a framework, contact a CDN, or require a bundler.

## Requirements

- An agent that supports the Agent Skills format (for example Claude Code, Codex, or Hermes Agent).
- A browser with WebGL 1 for the full glass effect. Without WebGL, an explicit CSS fallback is used.
- Nothing else. Python is only needed if you want to run the optional validator.

## Install

### From a release archive (recommended)

Download `ios-ui-skill-v3.3.0-candidate-minimal.zip` from the [latest release](../../releases/latest), then unpack it into your agent's skills directory:

```bash
mkdir -p ~/.claude/skills
unzip ios-ui-skill-v3.3.0-candidate-minimal.zip -d ~/.claude/skills
# Result: ~/.claude/skills/ios-ui/SKILL.md
```

For a single project, use `.claude/skills/` in that project instead. Other agents use their own skills root; the directory must be named `ios-ui` and contain `SKILL.md` at its top level.

Verify the archive before unpacking:

```bash
shasum -a 256 -c ios-ui-skill-v3.3.0-candidate-minimal.zip.sha256
```

### From source

```bash
git clone https://github.com/invisible51644/ios-ui-skill.git
mkdir -p ~/.claude/skills
cp -R ios-ui-skill/ios-ui ~/.claude/skills/ios-ui
```

Do not edit the installed copy. Keep changes in your checkout and reinstall.

### Validate the installation

```bash
pip install skills-ref
skills-ref validate ~/.claude/skills/ios-ui
```

A valid installation prints `Valid skill: ios-ui`. The full procedure, including project-level and non-Claude agents, is in [INSTALL.md](INSTALL.md).

## Use

Once installed, describe the interface you want. The agent loads the skill and follows its routing table:

```text
Use ios-ui to build an iPhone settings screen in dark mode with grouped lists,
a liquid-glass switch, and a context menu on long press.
```

To use the assets directly in your own page, load them in this order:

```html
<link rel="stylesheet" href="ios-ui/references/assets/ios-ui-kit.css" />

<script src="ios-ui/references/assets/ios-shapes.js"></script>
<script src="ios-ui/references/liquid-glass.js"></script>
<script src="ios-ui/references/assets/ios-ui-kit.js"></script>
<script src="ios-ui/references/assets/ios-press-feedback.js"></script>
<script src="ios-ui/references/assets/ios-liquid-switch.js"></script>

<button class="ios-button ios-button--filled">Continue</button>
```

Optional modules — readability probing, scroll chrome, and context menus — are documented in `references/assets/README.md` with their own loading conditions. `tests/index.html` is a component gallery you can open directly in a browser.

## Optional companion: Liquid Glass Studio

[Liquid Glass Studio](https://invisible51644.github.io/liquid-glass-studio/) is a standalone browser tool for tuning the glass materials used by this skill: refraction, dispersion, blur, edge treatment, shape, and motion, with live diagnostics and side-by-side presets. It requires no installation and is not part of the skill archive.

## Scope and limitations

- **Web approximation, not a native port.** The skill describes how to approximate Apple's visual language in HTML/CSS/JS. It does not generate SwiftUI, UIKit, or native applications, and it is not affiliated with or endorsed by Apple.
- **No Apple proprietary assets.** The package contains no SF Symbols export, system font files, or Apple design resources. Icons are an inline registry derived from Lucide (ISC) and Feather (MIT); Apple names are used descriptively only.
- **Instructions are in English.** The generated interface and its copy must follow the user's requested language; the skill does not force English UI text.
- **Not every environment is covered by automation.** `VALIDATION.md` separates checks that were actually run from items that still need a physical device, and the package does not claim the latter.
- **Candidate status.** Interfaces may change before 3.3.0 final.

## Repository layout

This repository is the public release surface, not the author's full development workspace:

```text
ios-ui/                  the skill itself (single source of truth)
README.md                this file
INSTALL.md               installation and validation guide
CHANGELOG.md             release history
LICENSE                  MIT
THIRD-PARTY-NOTICES.md   upstream licences and attributions
```

Demos, internal audits, benchmarks, release tooling, and the separate Liquid Glass Studio are intentionally not part of this repository.

## License

MIT — see [LICENSE](LICENSE). Third-party components and their licences are listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). If you redistribute the skill, keep the copyright and licence notices in the source files and in that document.
