# Fork Diary

A field journal by [Ben Iskander](https://github.com/BenIskander) for developers who maintain business software and the tools behind it.

Why does a CSV import skip a row after a preview? How can a 7 p.m. shift turn into a 7 a.m. start? Each note follows a symptom back to the code and ends with a test worth keeping.

## Journal

Browse the [numbered entries by language, library and topic](entries/README.md). Each entry links the original source, the change in my fork and its regression tests.

<!-- journal:start -->
**2026-12-16 · 001** · [Does a decimal reading exactly at the tolerance pass?](entries/001-decimal-close-to.md) Learn how an inclusive comparison handles rounding in decimal.js.

**2026-12-18 · 002** · [Why does a CSV import skip the row after a preview?](entries/002-csv-preview-cursor.md) Check which row Papa Parse leaves for the next read.

**2026-12-19 · 003** · [Why does the average of two positive rates come back as zero?](entries/003-harmonic-mean-overflow.md) See how a reciprocal sum can overflow in Simple Statistics.

**2026-12-20 · 004** · [Why does 7 p.m. come back as 7 a.m. in Egyptian Arabic?](entries/004-egyptian-evening-hours.md) Follow the evening label from a date-fns schedule export back to the clock.

**2026-12-21 · 005** · [Why does a tiny negative number print as -0?](entries/005-tiny-negatives.md) See how Ramda can lose a nonzero value when formatting a number.

**2026-12-22 · 006** · [Why does Turf say a point with ID 0 has no ID?](entries/006-zero-feature-id.md) Trace a survey marker from point creation to validation.

**2026-12-23 · 007** · [Why does a point disappear from a map filter near 180°?](entries/007-longitude-wrap.md) Follow a Leaflet marker through longitude wrapping and a bounds check.

**2026-12-24 · 008** · [Why does an empty rectangle still overlap a floor plan?](entries/008-empty-box-overlap.md) See when a margin leaves a line and when it leaves no points in Three.js.

**2026-12-25 · 009** · [Why does a blank CSV cell contain JavaScript?](entries/009-missing-csv-field.md) See how D3 fills a missing builder name with function text.

**2026-12-26 · 010** · [Why does a route end with an earlier reading?](entries/010-line-endpoint.md) See how OpenLayers can lose the final time when a crew stops moving.

**2026-12-27 · 011** · [Why does a missing reading change from two dots to one?](entries/011-missing-labels.md) See how d3-format treats punctuation in a missing-value label as a decimal point.

**2026-12-28 · 012** · [Why does a column with two readings come back empty?](entries/012-blank-column-key.md) See why chroma.js skips every room when the column header is blank.

**2026-12-29 · 013** · [Why do two valid map corners produce NaN?](entries/013-object-corners.md) Follow two MapLibre corners through a conversion meant for one point.

**2026-12-29 · 014** · [Why does ExcelJS lose the last row when two rows remain?](entries/014-last-row-after-splice.md) Check which delivery row ExcelJS finds after a deletion.

**2026-12-29 · 015** · [Why does a quoted item name split into two CSV fields?](entries/015-spaces-before-quotes.md) Follow a supplier’s description through Papa Parse with an optional rule for spaces.

**2026-12-30 · 016** · [Why do two crossings disappear when a polygon closes?](entries/016-repeated-vertices.md) See why Fabric.js discards both points when a drawing repeats its first corner.

**2026-12-30 · 017** · [Why do activities that never overlap still collide on a construction schedule?](entries/017-compact-gantt.md) See how Mermaid can fit short activities and their full descriptions on a compact Gantt chart.

**2026-12-31 · 018** · [Why does −150,000 round to almost −200,000?](entries/018-negative-precision.md) Trace a credit into the wrong reporting group and test both sides of the tie in es-toolkit.

**2027-01-01 · 019** · [Why does an invisible circle still register a hit?](entries/019-invisible-circle.md) See how a thick PixiJS outline can make a marker with a negative radius selectable.

**2027-01-02 · 020** · [Why does a batch of 100s rank below a batch of 10s?](entries/020-geometric-mean.md) Follow a Plotly.js ranking back to the reading that restarts the calculation.
<!-- journal:end -->

## Further reading

| Start with the symptom | What to look for | Evidence |
| --- | --- | --- |
| [A setting of zero turns into three retries](EXAMPLE.md) | A default replaces a valid value. | [Four executable cases](examples/retries.cjs) |
| [A checker overlooks a duplicate code](https://github.com/BenIskander/engineering-lab/tree/main/2026-12-15-codepact) | The parser omits a record before validation. | [Patch and regression test](https://github.com/BenIskander/codepact-core/commit/d511bb9af3d44a8bf497769840c49da1b1385dc5) |

The retry example runs on its own. The parser study comes from Engineering Lab.

## Try a case

With a current Node.js installation, download this repository and run the example from its root. It uses the built-in assertion library and needs no packages or network access.

```sh
node examples/retries.cjs
```

The original expression passes three of four checks. The correction passes all four. The example compares configuration values without sending requests or modifying a live service.

## How fixes are checked

1. Pin the original revision. Read the project's expected behavior and look for existing fixes.
2. Reproduce the symptom with a focused test. Follow the input through parsing, defaults and validation.
3. Make one change, run the same test again and check neighboring behavior.
4. Link the exact commit, give the commands and report the scope of review. Name the cases that still need testing.

To reproduce a result, use the exact revisions linked in the entry. A fork’s default branch can differ from the branch that contains the change.

## Credits and limitations

AI assists with research, code, tests and writing. Verified entries may publish automatically. Each entry identifies the source project, license and review status. A personal fork is independent of the upstream project's release process. Original examples have no blanket reuse license. [Suggest a topic](https://github.com/BenIskander/fork-diary/issues) using a short, nonconfidential example.
