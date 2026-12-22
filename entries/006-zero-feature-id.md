# 006 · Why does Turf say a point with ID 0 has no ID?

2026-12-22 · TypeScript · @turf/helpers · GeoJSON validation · Beginner

## The first survey point

Imagine a survey crew numbers its markers starting at zero. An import tool builds a map point for each row, checks its identifier and sends rows with missing IDs back for correction. The first row would land in that queue even though the map point still has its ID.

```ts
import { point, validateId } from "@turf/helpers";

const marker = point([10, 30], {}, { id: 0 });
console.log(marker.id);  // 0
validateId(marker.id);   // throws "id is required" on the original revision
```

The last line matters. Turf exports [`validateId`](https://github.com/Turfjs/turf/blob/2a848d933366ce1fc3427d989fbbda4eacf53d19/packages/turf-helpers/index.ts#L939-L968) but marks it private. Creating a point alone does **not** trigger the error. This example describes a caller that explicitly runs the check.

## Follow the identifier

Turf's [ID type](https://github.com/Turfjs/turf/blob/2a848d933366ce1fc3427d989fbbda4eacf53d19/packages/turf-helpers/lib/geojson.ts#L10) allows strings and numbers. The [existing point test](https://github.com/Turfjs/turf/blob/2a848d933366ce1fc3427d989fbbda4eacf53d19/packages/turf-helpers/test.ts#L667-L675) already checks that the feature constructor preserves numeric zero. The validator then checks whether the value is falsy before it checks the type. Both `0` and `undefined` take that first exit.

**Before**

```ts
if (!id) throw new Error("id is required");
```

**After**

```ts
if (!id && id !== 0) throw new Error("id is required");
```

The strict comparison lets numeric zero reach the type check. Validation now returns normally for the first marker. An absent ID still throws. Converting the key to the string `"0"` would change how a JavaScript `Map` looks it up.

## Reproduce the result

Use a disposable environment with Git, Node.js 24 and pnpm 12.25.1. Run these commands from a new directory. The locked workspace installation supplies `tsx` to load TypeScript and Tape to run the assertions. The fix adds no dependency.

```sh
git clone --single-branch --branch codex/2026-12-22-validate-zero-feature-id https://github.com/BenIskander/turf.git
cd turf
git switch --detach 2a848d933366ce1fc3427d989fbbda4eacf53d19
pnpm install --frozen-lockfile
git restore --source=e9606ff7a2691cadd139e75e6684d45a3d51eb39 -- packages/turf-helpers/test.ts
pnpm --filter @turf/helpers run test:tape
```

That first run pairs the [original code](https://github.com/Turfjs/turf/blob/2a848d933366ce1fc3427d989fbbda4eacf53d19/packages/turf-helpers/index.ts#L961-L968) with the [new test](https://github.com/BenIskander/turf/blob/e9606ff7a2691cadd139e75e6684d45a3d51eb39/packages/turf-helpers/test.ts#L686-L691). Expect the assertion that the point's ID passes validation to fail. Keep the same test and change only the implementation.

```sh
git restore --source=e9606ff7a2691cadd139e75e6684d45a3d51eb39 -- packages/turf-helpers/index.ts
pnpm --filter @turf/helpers run test:tape
```

**Observed results.** The automated check ran the helper test bodies in offline Deno with TypeScript annotations removed and a small assertion adapter in place of Tape. One of 164 active assertions failed with `id is required` before the fix. All 164 passed afterward across 28 test groups. One existing assertion stayed skipped. Of 32 additional checks, six failed before and all passed afterward. The six covered `0` and `-0` after JSON round trips for points, lines and features with null geometry.

The native commands above are reproduction instructions. Native Tape, type checking and the wider Turf suite remain unverified.

## A test worth keeping

Pass the identifier produced by the constructor straight to the next check. Pair a real zero with a missing value so that removing the guard entirely also fails the test. Next, try a round trip through an actual import table and verify that numeric `0` and text `"0"` still select their own rows. Collection IDs are a separate case and this patch leaves them unchanged.

## Source and review

[Turf](https://github.com/Turfjs/turf) by the Turf authors and contributors · [MIT license](https://github.com/Turfjs/turf/blob/2a848d933366ce1fc3427d989fbbda4eacf53d19/LICENSE), copyright © 2019 Morgan Herlocker · [Independent fork](https://github.com/BenIskander/turf) · [Exact fix and test](https://github.com/BenIskander/turf/commit/e9606ff7a2691cadd139e75e6684d45a3d51eb39)

AI generated the patch, test and lesson. Automated checks and diff review preceded automatic publication. No human review or upstream acceptance is claimed. No upstream pull request was opened.
