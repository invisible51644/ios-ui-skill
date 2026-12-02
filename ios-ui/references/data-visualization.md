# Data Visualization, Chart Interaction, and Honest Empty States (Data Visualization)

- **Load when**: the page contains trend bars/lines/area charts, segmented proportion bars, timeline scatter plots, donut/progress rings, a summary KPI, or touch scrubbing (Scrubbing) interaction.
- **Skip when**: pure ordinary lists, settings forms, or media playback controls with no data charts.

---

## 1. Choose the Form and the Honest Empty State First `[DEFAULT]` + `[MUST]`

- **When to use a chart vs. plain numbers or a list** `[DEFAULT]`: use a chart to reveal trends over time, comparisons, or structural proportions; with only 2–3 static metrics, set large numbers + a conclusion directly; when precise row-by-row lookup of details is needed, use a sortable list/index.
- **Summary first + progressive disclosure** `[DEFAULT]`: the main canvas first gives a one-sentence conclusion or the core large number (with `.num-tabular`), then presents the main chart; use `.segmented` to switch time granularity or dimension, and do not force every dimension into one chart at once.
- **Show an honest empty state when there is no data** `[MUST]`: when the user switches to a historical date with no records, a future date, or a filter with no matching results, the interface must honestly show an explicit empty-state explanation (and may offer recovery actions such as `回到今日` / `清空筛选`); **it is strictly forbidden to silently fabricate fake data or fall back to showing another date's data as if it were that day's data in order to fill a chart or card**.

---

## 2. Honest Axis Scales, Proportion Control, and an Interactive Proportion Legend `[MUST]` + `[CONTEXTUAL]`

1. **Prefer common, readable charts** `[DEFAULT]`: prefer bar charts, line/area charts, time-window charts, and linear proportion bars; avoid decorative 3D pie charts or complex radar charts.
2. **Honest axis scale and proportion** `[MUST]`:
   - **A bar chart's Y axis must start at `0`**; never truncate the baseline to manufacture a false visual difference;
   - a continuous line chart that focuses only on narrow-range fluctuation may use a dynamic domain (Dynamic Domain), but must explicitly label the upper and lower bound tick values;
   - de-emphasize auxiliary gridlines and axis colours so the data itself carries the highest visual weight.
3. **Proportion colour bar + interactive legend rail (`.legend-rail-group`)** `[CONTEXTUAL]`: when multi-stage/multi-category proportions must be shown (and the main chart may be highlighted by category), use a compact proportion colour bar `.legend-ratio-bar` at the top + a continuous legend rail `.legend-rail` below, separated by thin vertical lines; fade in the sliding backing `.legend-rail__thumb` and de-emphasize the remaining categories in the main chart only when the user activates a single-item filter; **keep each item's real value and proportion, and do not split it into 4 separate large bordered buttons**.
4. **Size constraint for a wide chart in a single column** `[CONTEXTUAL]`: when a wide trend/phase chart is shown in a desktop single-column vertical section, set a reasonable `max-width` (such as `520px`–`680px`) to prevent it from being stretched horizontally without limit and distorted on a `1440px` wide screen.

---

## 3. Scrubbing Without Occlusion, Multi-Channel Encoding, and Screen-Reader Equivalence `[MUST]` + `[DEFAULT]`

- **Fixed readout at the top (preventing thumb occlusion)** `[DEFAULT]`: when the user presses and scrubs left and right on the chart (Scrubbing), pin the highlighted time point and the live value in an **independent readout area above the chart** (add `aria-live="polite"` and `tabular-nums` to prevent digits from jittering); do not put the Tooltip bubble directly under the finger.
- **No reliance on colour alone, and regional colour meaning** `[MUST]`: respect regional colour conventions; keep a `1–2px` gap or lightness layering between stacked bar segments, and pair multi-series lines with point-shape or line-style differences and a clear legend.
- **Screen-reader and keyboard equivalence** `[MUST]`: every `<svg>` / `<canvas>` chart must provide a complete text conclusion + a semantic hidden data table (`.sr-only` `<table>`) or support keyboard `ArrowLeft` / `ArrowRight` point-by-point announcement (note: an inline main chart `<svg>` that uses the native `path/circle/rect/line` attributes is sampled automatically for refraction by `liquid-glass.js`).

- **Verification method**: check the bar chart's zero-baseline proportion; switch to a date with no data and confirm an honest empty state is displayed; drag on a narrow screen and use the keyboard left/right keys to verify that the top readout area does not occlude the curve and the digits do not jitter; verify that the desktop chart is not over-stretched and distorted, and verify that the screen-reader hidden `<table>` is complete.
- **Reference sources**: [HIG Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data) · [HIG Charts](https://developer.apple.com/design/human-interface-guidelines/charts) · [HIG Color#Inclusive-color](https://developer.apple.com/design/human-interface-guidelines/color#Inclusive-color)
