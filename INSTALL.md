# Installation

This skill uses the plain Agent Skills layout: one directory, one `SKILL.md`, no build step. "Installing" means placing the `ios-ui` directory where your agent looks for skills.

## 1. Choose an install location

| Scope | Location | Effect |
| --- | --- | --- |
| Personal (Claude Code) | `~/.claude/skills/ios-ui/` | Available in every project |
| Project (Claude Code) | `<project>/.claude/skills/ios-ui/` | Available only in that project; can be committed with the project |
| Hermes Agent | `~/.hermes/skills/ios-ui/` | Available to Hermes sessions |
| Other agents | the agent's documented skills root | Same rule: the folder `ios-ui` must contain `SKILL.md` |

The directory name must match the `name` field in `SKILL.md` (`ios-ui`). Nesting it one level deeper, such as `skills/ios-ui/ios-ui/SKILL.md`, is the most common installation mistake.

## 2. Install from the release archive

Download both files from the latest GitHub release:

- `ios-ui-skill-v3.3.0-candidate-minimal.zip` — the installable skill (47 files)
- `ios-ui-skill-v3.3.0-candidate-minimal.zip.sha256` — checksum

Verify and unpack:

```bash
shasum -a 256 -c ios-ui-skill-v3.3.0-candidate-minimal.zip.sha256

mkdir -p ~/.claude/skills
unzip ios-ui-skill-v3.3.0-candidate-minimal.zip -d ~/.claude/skills

ls ~/.claude/skills/ios-ui/SKILL.md
```

On Linux, `sha256sum -c` works the same way.

The archive already contains the `ios-ui/` top-level directory, so do not add another one when unpacking.

## 3. Install from a Git checkout

```bash
git clone https://github.com/invisible51644/ios-ui-skill.git ios-ui-skill
mkdir -p ~/.claude/skills
cp -R ios-ui-skill/ios-ui ~/.claude/skills/ios-ui
```

Use the checkout for development; use the release archive for normal installation.

## 4. Validate

### Format validation

```bash
python3 -m pip install --user skills-ref
skills-ref validate ~/.claude/skills/ios-ui
```

Expected output: `Valid skill: ios-ui`.

### Integrity check

The release notes publish the SHA-256 of `SKILL.md`. To confirm that the installed copy matches:

```bash
shasum -a 256 ~/.claude/skills/ios-ui/SKILL.md
```

### Functional check

Open `~/.claude/skills/ios-ui/tests/index.html` in a browser. The component gallery should render, and glass surfaces should show refraction when WebGL is available. If the page renders but the glass looks flat, check whether WebGL is disabled in the browser.

## 5. Update or remove

```bash
# Update
rm -rf ~/.claude/skills/ios-ui
unzip -o ios-ui-skill-vX.Y.Z-minimal.zip -d ~/.claude/skills

# Remove
rm -rf ~/.claude/skills/ios-ui
```

Installed copies are runtime copies. Make changes in a checkout, then reinstall; do not patch the copy inside the skills directory.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| The agent does not see the skill | Wrong directory or nesting | Confirm the exact path `.../skills/ios-ui/SKILL.md` |
| `skills-ref` reports a name mismatch | Folder renamed | Rename the folder to `ios-ui` |
| Glass looks like a flat blur | WebGL unavailable, or the CSS fallback is active | Enable hardware acceleration; check `data-lg-mode` on the element |
| Icons render as empty boxes | The icon registry script was not loaded | Load `ios-icons.js` before the component script |
| A button has no press response | Press-feedback module not initialised | Call `IOSUIKit.initPressFeedback()` after the DOM is ready |

## Package contents

The minimal archive contains:

```text
ios-ui/
├── SKILL.md
├── LICENSE
├── THIRD-PARTY-NOTICES.md
├── VALIDATION.md
├── references/
│   ├── 15 guides (*.md)
│   └── assets/         9 JS modules, 2 stylesheets, README
└── tests/              12 component pages + shared fixtures
```

It deliberately excludes the full development evidence set, baseline snapshots, Node-based browser runners, and packaging scripts. Those remain in the source repository and in the full development archive, not in the installable skill.
