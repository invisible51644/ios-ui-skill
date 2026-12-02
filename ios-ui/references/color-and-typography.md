# Colour hierarchy, font weight, and localisation

Read when defining colour Tokens, status hierarchy, or text and unit formatting. The concrete values are still decided by the existing product design system.

## Local competition, not a global count

`[DEFAULT]` First identify the areas the user will scan together, for example the same card, the same list group, or a heading and the chart immediately next to it. Ask "which signal changes the user's action right now?":

| Information role | Default expression | When to use colour |
|---|---|---|
| Routine success, completed, normal value | Text, position, a checkmark, or neutral font weight | The user has just triggered the action and needs brief confirmation; a real business encoding requires it |
| Warnings and pending items | State the cause and the next step clearly, preferring local emphasis | It genuinely affects the task or carries risk; a risk-free "22GB of space left" does not automatically turn amber |
| Danger, irreversible actions | An explicit verb and risk semantics | Red may stay permanently, but do not paint the whole card, value, icon, and background red |
| Ordinary selection | Neutral shared backing, font weight, shape | May be overridden when brand or business needs it; check whether it competes for weight with the primary action |
| Navigation position and lightweight actions | The selected icon/label or a text link | Default to an independent, readable interactive colour; avoid spreading it to unrelated borders |
| Primary action | An explicit verb, the highest local weight | Use a solid emphasis only when a real hierarchy exists within the same scanning area; the number follows the task, not a global quota |
| Multi-category data, Health, labels | Stable series mapping, legend, and values | Keep colour when it genuinely shortens the path to understanding; multiple colours are allowed and are not subject to status neutralisation |
| Brand identity | Only where it has recognition value | An independent brand token; do not add a wordmark merely because the token exists |

`[MUST]` Do not convey errors, warnings, rises and falls, or series differences by colour alone. Pair colour with text, symbols, line style, or position; respect regional conventions for rises and falls. Semantic colour may be neutralised; semantic content must not be deleted.

The reusable `.ios-status` is neutral by default; `data-priority="attention|critical|confirmation"` explicitly decides local emphasis. Ordinary status does not automatically map to red, amber, or green, and colour is not stripped from all descendants or charts. Compare against [color.html](../tests/color.html).

## Tokens and surfaces

Continue with the six independent roles in `ios-ui-kit.css`: ordinary selection `--seg-thumb/--cal-thumb-bg/--row-selected`, positioning/graphics `--sys-*`, readable links `--link-fg`, primary action `--btn-primary-*`, status `--status-*-*`, brand `--brand-*`. Keep graphic colour separate from the small-text foreground; do not assume a colour meets the bar on the current background just because it is named "system blue".

`[DEFAULT]` The bundled palette keeps the v3.1 values (such as Blue light `#0088FF` / dark `#0091FF`, link `#0066CC` / `#4DA6FF`); they are reference values inside the package and must not be treated as an Apple specification that never changes. The Dark Base pure-black reading canvas and Elevated overlays use a brighter solid level, so overlays do not blend into the layer beneath. Custom brands, photographic backgrounds, and Increase Contrast all require real measurement.

`[MUST]` Body text 4.5:1, large text / necessary graphics 3:1. On glass, verify against the composited background, not just by computing token contrast against pure white. For finer local compensation see [glass-readability.md](glass-readability.md).

## Font weight, spacing, and units

`[DEFAULT]` The system font stack and semantic scale continue: Large Title `2.125rem/700`, Title `1.75/1.375/1.25rem`, Body `1.0625rem/400`, Headline at the same size with 600, secondary text starting at `.8125rem`. Chinese body text uses a line height of 1.5–1.65; avoid negative letter spacing or an over-thin font weight for small Chinese text. These are starting points; dense data or brand typography may adjust them to context.

- Prefer 400/500/600 to distinguish body text, selection, and headings; do not set every number, unit, and heading to 700. Values and units are related, but units are usually lighter and smaller; small secondary text still needs contrast.
- Align text in the same row on the baseline, rather than making the top edges of the unit and the number flush. Use tabular-nums for changing data; static large headings do not all need to be monospaced.
- Use `Intl.NumberFormat(locale,{style:'unit',unit:'kilometer',unitDisplay:'short'})`, `Intl.DateTimeFormat(locale,...)`; the input for percentage style:'percent' is 0–1. Temperature, energy, distance, and decimal places are decided by the user's region and measurement precision; do not hard-code English units into data strings. Measurement-unit conversion must be done by the business layer; Intl only formats.
- Chart axes keep their units and time basis; the number of ticks follows the width, avoiding repeated units and overly dense labels. Numeric precision matches data precision; missing measurements and zero are kept separate. A continuous line may use a non-zero domain but must mark its range; bar charts comparing magnitude start at zero.
- At 200% text scaling, allow wrapping and extra height; do not clip multilingual names with a fixed 44px row height. Check icon hit areas together with text growth.

Sources: [Apple Color](https://developer.apple.com/design/human-interface-guidelines/color), [Typography](https://developer.apple.com/design/human-interface-guidelines/typography), [WCAG Contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
