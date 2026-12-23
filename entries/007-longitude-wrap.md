# 007 · Why does a point disappear from a map filter near 180°?

2026-12-23 · JavaScript · Leaflet · Coordinate accuracy · Beginner

## A marker at the edge of the map

Imagine a field coordinator filtering a list of survey markers to the strip from 179° east to 180°. One marker passes the filter. After the app wraps its longitude into the standard range, the same filter drops it.

Here is the decision in Leaflet. Save this snippet as `marker.mjs` at the root of the checkout below and run `node marker.mjs`.

```js
import {LatLng} from './src/geo/LatLng.js';
import {LatLngBounds} from './src/geo/LatLngBounds.js';

const strip = new LatLngBounds([-1, 179], [1, 180]);
const marker = new LatLng(0, 179.99999999999997);
const wrapped = marker.wrap();
console.log(strip.contains(marker), wrapped.lng, strip.contains(wrapped));
```

| Revision | Inside before wrapping | Wrapped longitude | Inside after wrapping |
| --- | --- | --- | --- |
| Original | true | −180 | false |
| Fixed | true | 179.99999999999997 | true |

The two ends of the world map meet at the same meridian. A numeric filter still treats −180 as outside the interval from 179 to 180. The result changes which records appear in the list.

## Where the precision goes

[`LatLng.wrap()`](https://github.com/Leaflet/Leaflet/blob/56414c49f2aba2cd42231677a4a91892155d4d08/src/geo/LatLng.js#L175-L177) passes the longitude to [`Util.wrapNum`](https://github.com/Leaflet/Leaflet/blob/56414c49f2aba2cd42231677a4a91892155d4d08/src/core/Util.js#L65-L76) with a range of `[-180, 180]` and permission to keep the upper endpoint. The [coordinate system](https://github.com/Leaflet/Leaflet/blob/56414c49f2aba2cd42231677a4a91892155d4d08/src/geo/crs/CRS.js#L157-L169) uses the same helper to bring out-of-range coordinates back into bounds.

**Before**

```js
return num === max && includeMax ? num : ((num - min) % d + d) % d + min;
```

The test value is the closest JavaScript number below 180. Subtracting −180 rounds the result to exactly 360. The remainder after division by 360 is zero. Adding the lower limit gives −180.

**After**

```js
if ((num >= min && num < max) || (num === max && includeMax)) { return num; }
const d = max - min;
return ((num - min) % d + d) % d + min;
```

An in-range coordinate can pass through unchanged. Exactly 180 still wraps to −180 when the caller excludes the upper endpoint. A longitude of 540 still wraps to −180 even when the caller allows 180.

## Reproduce the result

Use Git, Node.js 26 and npm in a disposable environment. The example above needs only the source files. For [Leaflet's browser tests](https://github.com/Leaflet/Leaflet/blob/56414c49f2aba2cd42231677a4a91892155d4d08/CONTRIBUTING.md#running-the-tests), npm installs the locked dependencies, Vitest runs the specs and Playwright supplies Chromium. The patch adds no dependency.

```sh
git clone --single-branch --branch codex/2026-12-23-preserve-in-range-longitudes https://github.com/BenIskander/Leaflet.git
cd Leaflet
git switch --detach 56414c49f2aba2cd42231677a4a91892155d4d08
npm ci
npx playwright install chromium
git restore --source=ae8eddebfb4f23e1b942af88b3296be75aa659c7 -- spec/suites/core/UtilSpec.js
npm test -- spec/suites/core/UtilSpec.js spec/suites/geo/crs/CRSSpec.js
```

This pairs the original helper with the [new tests](https://github.com/BenIskander/Leaflet/blob/ae8eddebfb4f23e1b942af88b3296be75aa659c7/spec/suites/core/UtilSpec.js#L41-L52). Expect the longitude just below 180 to fail. Keep the tests in place and change only the helper.

```sh
git restore --source=ae8eddebfb4f23e1b942af88b3296be75aa659c7 -- src/core/Util.js
npm test -- spec/suites/core/UtilSpec.js spec/suites/geo/crs/CRSSpec.js
```

**Observed results** came from offline Deno with adapters for assertions, spies and timers. The run covered the full utility spec and the EPSG3857 wrapping groups for points and bounds. One of 29 tests failed before the change. All 29 passed afterward, with 93 assertions. Of 149 extra checks covering coordinates, containment, altitude and integer wrapping, 29 failed before and all passed afterward.

The browser commands are for reproduction. Native Vitest, browser rendering, lint and the full Leaflet suite remain unverified.

## A test worth keeping

Test the last representable value inside an interval as well as the endpoint. Then run the downstream filter again. A check that only asks whether the result falls between −180 and 180 would pass on both revisions.

This change leaves arithmetic for out-of-range inputs alone. Next, check the same marker against a visible map's bounds while panning across the date line.

## Source and review

[Leaflet](https://github.com/Leaflet/Leaflet) by Volodymyr Agafonkin and contributors · [BSD 2-Clause license](https://github.com/Leaflet/Leaflet/blob/56414c49f2aba2cd42231677a4a91892155d4d08/LICENSE), copyright © 2010–2026 Volodymyr Agafonkin and © 2010–2011 CloudMade · [Independent fork](https://github.com/BenIskander/Leaflet) · [Exact fix and tests](https://github.com/BenIskander/Leaflet/commit/ae8eddebfb4f23e1b942af88b3296be75aa659c7)

AI generated the patch, tests and lesson. Automated testing and diff review preceded automatic publication. No human review or upstream acceptance is claimed. No upstream pull request was opened.
