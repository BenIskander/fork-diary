# Reproduce the compact Gantt comparison

[Read the lesson](../../entries/017-compact-gantt.md) · [Original](https://github.com/mermaid-js/mermaid/commit/8816152368322bfe6c617ceeafe4269b9c83e7ee) · [Fork patch](https://github.com/BenIskander/mermaid/commit/d78dca2d826f119d5fb4ed046288d64c8b0bc63c)

The [short handoff example](handoff.mmd) mirrors the test where Survey and Review must both put their names on the left to fit the pour on the same row. Use the 1,200 px width in the example.

The school and every activity in [school.mmd](school.mmd) are fictional. It uses calendar days. The six other inputs in the geometry files come from [#4683](https://github.com/mermaid-js/mermaid/issues/4683), [two](https://github.com/mermaid-js/mermaid/issues/4683#issuecomment-6965202797) [reposts](https://github.com/mermaid-js/mermaid/issues/4683#issuecomment-7812561826), [#7603](https://github.com/mermaid-js/mermaid/issues/7603), its [follow-up](https://github.com/mermaid-js/mermaid/issues/7603#issuecomment-7824786945) and [#6946](https://github.com/mermaid-js/mermaid/issues/6946). Copy the diagram from the linked editor in #4683. Save each example in a separate UTF-8 file, such as `4683-original.mmd`, using the corresponding filename stem in the measurements with the width suffix removed.

## Run the regression

Use two separate clean checkouts of the [personal fork](https://github.com/BenIskander/mermaid), one per revision. Stage Node.js 24.24.0, pnpm 12.26.0, the dependencies from the frozen lockfile and Chromium in a disposable, offline environment without credentials. The project uses Node 26 in CI. Local measurements used Node 24 on Windows. Run these shell commands from the root of each checkout with the package cache populated. Fetch the branch [fix/4683_gantt-compact-label-collisions](https://github.com/BenIskander/mermaid/tree/fix/4683_gantt-compact-label-collisions) in both checkouts so both Git objects are available. Use a shell with POSIX syntax and line feeds in the working tree.

```sh
base=8816152368322bfe6c617ceeafe4269b9c83e7ee
fix=d78dca2d826f119d5fb4ed046288d64c8b0bc63c
git switch --detach "$base"
pnpm install --offline --frozen-lockfile --ignore-scripts
spec=packages/diagram-gantt/src/layout/layout.spec.ts
git restore --source="$fix" -- "$spec"
pnpm vitest run "$spec"
```

The original with the new tests fails nine cases in each time zone. For the second checkout use the complete patch.

```sh
git switch --detach "$fix"
pnpm install --offline --frozen-lockfile --ignore-scripts
pnpm vitest run packages/diagram-gantt packages/conformance/src/gantt
pnpm vitest run packages/conformance/src/capture/captured.spec.ts -t gantt
pnpm vitest run packages/conformance/src/yaml-tree.spec.ts
pnpm --filter @mermaid-js/diagram-gantt typecheck
pnpm --filter @mermaid-js/conformance typecheck
pnpm eslint --quiet packages/diagram-gantt packages/conformance/src/gantt
```

## Recreate the images

The measurements use Node to produce an SVG with a fixed clock and Chromium 159.0.8154.112 to paint it on a white background. Each SVG is displayed at its viewBox size in a 2,800 × 1,800 CSS pixel viewport at 2× pixel density. The same font stack is used on both sides. The school sets a 14 px task font. Exact measurements can vary with installed fonts. Use the same machine for both checkouts.

Set `ASSETS` to this folder, `RESULTS` to an empty output folder and `GANTT_CHROME` to a compatible Chromium executable. Export all three as absolute paths. Copy the harness into the disposable checkouts so Node finds the workspace dependencies. In each one set `version` to `before` or `after` as appropriate.

```sh
mkdir -p samples
cp "$ASSETS/school.mmd" samples/
cp "$ASSETS/capture.mjs" "$ASSETS/bench.mts" "$ASSETS/stress.mjs" packages/conformance/
export TZ=UTC
node --conditions=mermaid-source --import tsx packages/conformance/capture.mjs samples "$RESULTS/$version"
node --expose-gc --conditions=mermaid-source --import tsx packages/conformance/bench.mts "$RESULTS/bench-$version.json"
```

Add the issue examples to `samples` before capture to include them. For the published timing protocol, replace the single benchmark run per revision with the four runs described below. Save them in order as `bench-before1.json`, `bench-after1.json`, `bench-after2.json` and `bench-before2.json` in `RESULTS`. Run `python3 -B "$ASSETS/aggregate.py"` there with Python 3.10 or later to create the combined JSON and CSV.

After both versions have been captured, copy [portfolio.mjs](portfolio.mjs) to one checkout root and run `node portfolio.mjs` there. It reads the actual PNGs, metrics and benchmark summaries from `RESULTS`. The site detail is a crop of the same drawing. Only the surrounding captions and charts are composed.

## Read the data

- [Original geometry](geometry-before.json) and [corrected geometry](geometry-after.json) contain all browser rectangles, pair IDs, SVG hashes and seven timed Node renders per input after a first render. `ll` counts unique intersecting label pairs and `lb` counts a label intersecting another task's bar. Both require positive intersection area in the browser's bounding rectangles. Rotated milestones use their bounding rectangles. Strokes, axes, marker text, section titles and text over its own bar are outside this count.
- [Summary CSV](performance.csv) · [Original samples](bench-before.json) · [Corrected samples](bench-after.json). [bench.mts](bench.mts) generates a separate workload at 1,440 px with up to 100 tasks in each section. Its overlap count uses Mermaid's measured layout intervals. Parsing and SVG writing are part of render time. Layout starts from the parsed model and includes scheduling. Neither includes browser painting.
- To repeat the recorded timing protocol, run the benchmark four times in fresh processes in original, fork, fork, original order, with a different output file each time. After five warmups per size in each run, combine the two runs for each version. Sort the 42 samples for each metric, average the two middle values for the median and select the 40th for p95. Percentage changes compare medians. At 250 tasks the fork runs differed noticeably, with 3.30 and 4.45 ms median render time. The largest input's 899 rows also illustrate the tradeoff in chart height.
- A [separate 250-task repeat](warm-250.json) kept the same source and SVG hashes. In a copy of the benchmark change `sizes` to `[250]`, `warmups` to 100 and `repetitions` to 101. Repeat the four-process order. The 202 samples per version gave render medians of 1.976 and 1.872 ms, with layout medians of 1.328 and 1.344 ms. This check varied both warmup and workload order. It shows why the first 45% increase should not be treated as a stable penalty or the second run as evidence of a speedup.
- Memory samples run separately after forced garbage collection. They measure heap and process resident memory at render return, with the SVG still live. The collector can run mid-render, particularly on the largest input. These figures cannot establish peak memory or an allocation saving.
- [stress.mjs](stress.mjs) generates 500 additional charts and a simultaneous-task workload. Run it with the same Node flags as capture, passing an output JSON path. For the patched run, add the original output path as a second argument. It checks repeatability, schedule and normal-layout digests and cross-task horizontal intersections, including bar pairs. These checks use the layout model, separate from the browser counts.

The code in this folder is a reproduction harness for the diary. The [Mermaid license](https://github.com/mermaid-js/mermaid/blob/8816152368322bfe6c617ceeafe4269b9c83e7ee/LICENSE) remains in the fork. OpenAI Codex generated these examples and the analysis.
