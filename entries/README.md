# Fork Diary index

[Journal](../README.md#journal) · [How changes are checked](../README.md#how-fixes-are-checked)

Use your browser's Find command to search for a symptom, language or framework. Each numbered entry covers one verified change in a public fork and links the test to the exact source revision.

<!-- index:start -->
| Date | Symptom and correction | Language | Framework | Category | Difficulty |
| --- | --- | --- | --- | --- | --- |
| 2026-12-16 | [001 · Does a decimal reading exactly at the tolerance pass?](001-decimal-close-to.md) | JavaScript | decimal.js | API enhancement | Intermediate |
| 2026-12-18 | [002 · Why does a CSV import skip the row after a preview?](002-csv-preview-cursor.md) | JavaScript | Papa Parse | CSV import | Intermediate |
| 2026-12-19 | [003 · Why does the average of two positive rates come back as zero?](003-harmonic-mean-overflow.md) | JavaScript | Simple Statistics | Numerical accuracy | Intermediate |
| 2026-12-20 | [004 · Why does 7 p.m. come back as 7 a.m. in Egyptian Arabic?](004-egyptian-evening-hours.md) | TypeScript | date-fns | Localized time parsing | Intermediate |
| 2026-12-21 | [005 · Why does a tiny negative number print as -0?](005-tiny-negatives.md) | JavaScript | Ramda | Number formatting | Beginner |
| 2026-12-22 | [006 · Why does Turf say a point with ID 0 has no ID?](006-zero-feature-id.md) | TypeScript | @turf/helpers | GeoJSON validation | Beginner |
| 2026-12-23 | [007 · Why does a point disappear from a map filter near 180°?](007-longitude-wrap.md) | JavaScript | Leaflet | Coordinate accuracy | Beginner |
| 2026-12-24 | [008 · Why does an empty rectangle still overlap a floor plan?](008-empty-box-overlap.md) | JavaScript | Three.js | 2D geometry | Beginner |
| 2026-12-25 | [009 · Why does a blank CSV cell contain JavaScript?](009-missing-csv-field.md) | JavaScript | d3-dsv | CSV export | Beginner |
| 2026-12-26 | [010 · Why does a route end with an earlier reading?](010-line-endpoint.md) | JavaScript | OpenLayers | Route interpolation | Beginner |
| 2026-12-27 | [011 · Why does a missing reading change from two dots to one?](011-missing-labels.md) | JavaScript | d3-format | Number formatting | Beginner |
| 2026-12-28 | [012 · Why does a column with two readings come back empty?](012-blank-column-key.md) | JavaScript | chroma.js | Data analysis | Beginner |
| 2026-12-29 | [013 · Why do two valid map corners produce NaN?](013-object-corners.md) | TypeScript | MapLibre GL JS | Coordinate conversion | Beginner |
| 2026-12-29 | [014 · Why does ExcelJS lose the last row when two rows remain?](014-last-row-after-splice.md) | JavaScript | ExcelJS | Worksheet editing | Beginner |
| 2026-12-29 | [015 · Why does a quoted item name split into two CSV fields?](015-spaces-before-quotes.md) | JavaScript | Papa Parse | CSV compatibility | Intermediate |
| 2026-12-30 | [016 · Why do two crossings disappear when a polygon closes?](016-repeated-vertices.md) | TypeScript | Fabric.js | Line and polygon intersection | Beginner |
| 2026-12-30 | [017 · Why do activities that never overlap still collide on a construction schedule?](017-compact-gantt.md) | TypeScript | Mermaid v13 | Gantt layout | Advanced |
| 2026-12-31 | [018 · Why does −150,000 round to almost −200,000?](018-negative-precision.md) | TypeScript | es-toolkit | Numerical accuracy | Intermediate |
| 2027-01-01 | [019 · Why does an invisible circle still register a hit?](019-invisible-circle.md) | TypeScript | PixiJS | Hit testing | Beginner |
| 2027-01-02 | [020 · Why does a batch of 100s rank below a batch of 10s?](020-geometric-mean.md) | JavaScript | Plotly.js | Numerical accuracy | Intermediate |
<!-- index:end -->

## Further reading

These examples sit outside the numbered series.

- **Configuration** · [Preserving zero in JavaScript](../EXAMPLE.md) follows one option from input to effective value.
- **Parsing** · [Finding a duplicate in a Rust enum](https://github.com/BenIskander/engineering-lab/tree/main/2026-12-15-codepact) compares what reaches the analyzer before and after a parser change.
