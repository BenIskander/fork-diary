# Why do two valid map corners produce NaN?

2026-12-29 · 013 · TypeScript · MapLibre GL JS · Coordinate conversion · Beginner

Imagine a site planner adding a delivery area to a map of the work zone. The planner needs to see both areas before choosing a view to share. The delivery system supplies two corners as objects. Each corner works on its own, but passing both to `extend()` throws `Invalid LngLat object: (NaN, NaN)`.

## Which edges should move?

Try this with MapLibre GL JS in a project that imports the library. Coordinates are in longitude, latitude order.

```ts
import {LngLatBounds} from 'maplibre-gl';

const view = new LngLatBounds([0, 0], [10, 10]);
view.extend([{lng: -5, lat: 2}, {lon: 8, lat: 15}]);
console.log(view.toArray()); // [[-5, 0], [10, 15]] with the fix
```

Only the west and north edges move. The original area already reaches farther south and east. Checking all four edges also catches an implementation that replaces the original area with the delivery area.

## How two corners become one point

At [revision 890a480](https://github.com/maplibre/maplibre-gl-js/blob/890a480ae473bf0565a7dcf97ee909e71b975b8e/src/geo/lng_lat_bounds.ts), `LngLatBoundsLike` accepts a pair of [coordinates](https://github.com/maplibre/maplibre-gl-js/blob/890a480ae473bf0565a7dcf97ee909e71b975b8e/src/geo/lng_lat.ts). Each can be a numeric pair, a `LngLat` instance or an object with `lat` and either `lng` or `lon`.

The outer array has two elements in both `[5, 2]` and `[southwest, northeast]`. After checking for a flat four-number box, the old code recognized a corner pair only when both corners were arrays.

```ts
// Before
(obj as any[]).every(Array.isArray)

// After
obj.every(corner => typeof corner === 'object' && corner !== null)
```

Previously, the pair fell through to `LngLat.convert`, which called `Number` on each whole object. Both conversions produced `NaN`. The new check sends the pair through `LngLatBounds.convert`. Its constructor converts each corner separately, then `extend` combines the edges. Numeric points still use the single-point path. The change adds no dependency.

## Reproduce the failure and fix

Use Git, Node.js 26 and npm in a disposable environment. Fetch the [fork](https://github.com/BenIskander/maplibre-gl-js) and prepare the locked dependencies in an isolated setup. Run the tests offline. The first run uses the original implementation with the [two new tests](https://github.com/BenIskander/maplibre-gl-js/blob/16634f8121584fe1238254ed30f76dafb8eb1939/src/geo/lng_lat_bounds.test.ts#L114-L124). Expect both to fail. Then apply just the source file from the [fix](https://github.com/BenIskander/maplibre-gl-js/commit/16634f8121584fe1238254ed30f76dafb8eb1939) and repeat.

```sh
git clone --single-branch --branch codex/2026-12-29-extend-object-corners https://github.com/BenIskander/maplibre-gl-js.git
cd maplibre-gl-js
base=890a480ae473bf0565a7dcf97ee909e71b975b8e
fix=16634f8121584fe1238254ed30f76dafb8eb1939
git switch --detach "$base"
npm ci
git restore --source="$fix" --worktree -- src/geo/lng_lat_bounds.test.ts
npm run test-unit -- src/geo/lng_lat_bounds.test.ts

git restore --source="$fix" --worktree -- src/geo/lng_lat_bounds.ts
npm run test-unit -- src/geo/lng_lat_bounds.test.ts
```

**Observed results** come from an isolated JavaScript run with TypeScript annotations removed and a small assertion adapter in place of Vitest.

| Check | Original | Fixed |
| --- | --- | --- |
| Existing bounds tests without the tile helper | 44 passed | 44 passed |
| Object pair and mixed pair | Both threw the NaN error | Both passed |
| Additional checks across six boxes, empty and populated views, and different input formats | 180 of 264 failed | 264 passed |

The 46 passing tests made 145 assertions. The extra checks also verified that the inputs stayed unchanged and that the result contained both outer corners. The native commands above, the world-tile test, type checking, lint, browser rendering and the full suite remain unverified.

## Keep a mixed pair in the tests

When an API accepts several formats for one value, try them in both positions of a pair. Keep a plain numeric point as a control. Next, run the native suite and check that a browser map fitted to the result shows both areas. The patch covers the declared coordinate forms. It does not validate arbitrary objects.

## Credits and review

[MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) is distributed under the [BSD 3-Clause license and included notices](https://github.com/maplibre/maplibre-gl-js/blob/890a480ae473bf0565a7dcf97ee909e71b975b8e/LICENSE.txt), including copyright 2023 MapLibre contributors and 2020 Mapbox. AI generated the change, tests and lesson. Review and publication were automated. Human review and upstream acceptance are unverified. No upstream pull request was opened.
