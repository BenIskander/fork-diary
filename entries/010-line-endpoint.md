# Why does a route end with an earlier reading?

**010 · 2026-12-26 · JavaScript · OpenLayers · Route interpolation · Beginner**

Imagine a field crew records a position at minute 5 and finishes an inspection at minute 8 without moving. A dispatcher checking whether the stop lasted three minutes needs both times. A map pin alone cannot tell them which reading they have.

## Same location, different record

[OpenLayers](https://github.com/openlayers/openlayers) defines [fraction 1 as the end of a line](https://github.com/openlayers/openlayers/blob/75d013426241e047b5806420375a784407f589a2/src/ol/geom/LineString.js#L201-L220). In this example, each row holds X, Y and a measure M in elapsed minutes. Use the explicit `XYM` layout so the third number carries the measure.

```js
import LineString from './src/ol/geom/LineString.js';

const route = new LineString([[0, 0, 0], [3, 4, 5], [3, 4, 8]], 'XYM');
console.log(route.getCoordinateAt(1));
```

Run this example as an ES module in the repository root after installing dependencies. The expected result is `[3, 4, 8]`. The [original helper](https://github.com/openlayers/openlayers/blob/75d013426241e047b5806420375a784407f589a2/src/ol/geom/flat/interpolate.js) produced `[3, 4, 5]`. A check of X and Y alone would pass.

`getCoordinateAt` passes the flattened rows and their width to `interpolatePoint`. The helper measures distance in two dimensions. Here the cumulative distances are `[0, 5, 5]`. At fraction 1 the target is 5. The binary search finds the first 5, so the helper copies the arrival record. The last row is the departure record.

## Use the stored endpoint

**Before**, lines with three or more vertices used a distance lookup even at the end.

```js
const target = fraction * length;
const index = binarySearch(cumulativeLengths, target);
```

**After**, the [patched helper](https://github.com/BenIskander/openlayers/blob/4d723e0238b2abad41d72811cdfeec4275b36112/src/ol/geom/flat/interpolate.js#L28-L31) chooses the final row directly for a nonempty line at fraction 1.

```js
if (n > 0 && fraction === 1) {
  o = end - stride;
}
```

`end` points just past the last row. Subtracting one row width lets the existing copy loop preserve every requested component. This also fixes a two-point case. Interpolating from 10 to 0.1 at fraction 1 gave `0.09999999999999964`. Copying the stored endpoint returns exactly `0.1`. Interior fractions still use the original logic.

## Reproduce both failures

Use a disposable environment with Git, Node.js 24 and npm. The lockfile supplies Vitest and Chai. The fix adds no dependency. Start with the [pinned source](https://github.com/openlayers/openlayers/tree/75d013426241e047b5806420375a784407f589a2) and bring in only the [regression tests](https://github.com/BenIskander/openlayers/blob/4d723e0238b2abad41d72811cdfeec4275b36112/test/node/ol/geom/flat/interpolate.test.js#L62-L71). The first run should fail twice. Then bring in the one source change and repeat.

```sh
git clone --branch codex/2026-12-26-preserve-line-endpoint --single-branch https://github.com/BenIskander/openlayers.git
cd openlayers
base=75d013426241e047b5806420375a784407f589a2
fix=4d723e0238b2abad41d72811cdfeec4275b36112
spec=test/node/ol/geom/flat/interpolate.test.js
git switch --detach "$base"
npm ci
git restore --source="$fix" -- "$spec"
npm run test-node -- "$spec"
git restore --source="$fix" -- src/ol/geom/flat/interpolate.js
npm run test-node -- "$spec"
```

**Observed results.** An isolated offline Deno run used the source functions and complete interpolation test file with a small adapter for the test callbacks and array assertions. The nine existing tests passed before the change. Both new tests failed with the values above. All 11 passed after the change. Another 653 checks covered empty lines, offsets, different row widths, reused output arrays, repeated positions and interior fractions. Mismatches fell from 54 to zero.

The native Vitest commands above, full `LineString` example, browser suite and lint remain unverified. The next check is to run the example through a browser route import and compare the endpoint with the last imported row.

**Test to keep.** Give the last two records identical positions and different measures. Compare the whole endpoint to the last record. Use the original records to calculate time spent stopped. A distance fraction cannot distinguish every sample during the stop.

## Credits and review

[Independent fork](https://github.com/BenIskander/openlayers) · [Exact fix and tests](https://github.com/BenIskander/openlayers/commit/4d723e0238b2abad41d72811cdfeec4275b36112) · [BSD 2-Clause license and notices](https://github.com/openlayers/openlayers/blob/75d013426241e047b5806420375a784407f589a2/LICENSE.md)

Copyright 2005–present, OpenLayers Contributors. The fork retains the original license and notices. OpenAI Codex generated the patch, tests and lesson, reviewed the diff and published automatically. Review was AI-only. No upstream pull request was opened or acceptance claimed.
