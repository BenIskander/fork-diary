# Why does 7 p.m. come back as 7 a.m. in Egyptian Arabic?

**004 · 2026-12-20 · TypeScript · date-fns · Localized time parsing · Intermediate**

[Original date-fns source](https://github.com/date-fns/date-fns/tree/a9739fb3e5384a810e90d7376446f6d84ecc5029) · [Independent fork](https://github.com/BenIskander/date-fns) · [Exact fix](https://github.com/BenIskander/date-fns/commit/3c195021b06605c8cb3a98bacc3d97c325eccc6f) · [Regression tests](https://github.com/BenIskander/date-fns/blob/3c195021b06605c8cb3a98bacc3d97c325eccc6f/pkgs/core/src/locale/ar-EG/test.ts)

## A shift changes by twelve hours

Imagine a dispatcher exporting a crew schedule in Egyptian Arabic and importing it for the next day. Should the crew arrive before breakfast or after dinner? The exported text still says `7 في المساء` (7 in the evening). The original parser reads it as 07:00.

Here is the round trip using the core package's source files. The reference date supplies the day. The text should supply the hour.

```ts
import { format } from "./pkgs/core/src/format/index.ts";
import { parse } from "./pkgs/core/src/parse/index.ts";
import { arEG } from "./pkgs/core/src/locale/ar-EG/index.ts";

const shift = new Date(2026, 11, 20, 19);
const options = { locale: arEG };
const text = format(shift, "h B", options); // "7 في المساء"
parse(text, "h B", shift, options).getHours(); // before 7, after 19
```

## The parser consumed the words and lost their meaning

`h` is the twelve-hour clock. `B` supplies the part of the day. The locale matcher first takes the entire phrase off the input. Then it uses a second set of patterns to decide which period it found.

The second pass looked for a word starting with `م`. The actual evening phrase starts with `في`. The matcher returned the correct remaining text but an undefined period. The day-period setter fell back to midnight, so the hour setter treated seven as a morning hour.

The [matcher change](https://github.com/BenIskander/date-fns/blob/3c195021b06605c8cb3a98bacc3d97c325eccc6f/pkgs/core/src/locale/ar-EG/_lib/match/index.ts) recognizes all three affected phrases. The existing short night form still works.

**Before**

```ts
morning: /^ص/,
evening: /^م/,
night: /^ل/,
```

**After**

```ts
morning: /^في الصباح/,
evening: /^في المساء/,
night: /^(في الليل|ل)/,
```

A clock-only test misses part of this bug. Two in the morning can still come back as 02:00 when the parser loses the night label. Check both the period and the text left for the next token. For example, matching `في الليل 2` should yield `{ value: "night", rest: " 2" }`.

## Reproduce the change

Use a disposable offline environment with Git, Node.js 26, pnpm and the locked dependencies cached. Start in a clean clone of the fork containing both revisions. The first run adds only the new tests to the original source. Expect ten failures. The second run brings in the matcher and its snapshot expectations. Vitest runs the tests. The fix adds no runtime dependencies.

```sh
base=a9739fb3e5384a810e90d7376446f6d84ecc5029
fix=3c195021b06605c8cb3a98bacc3d97c325eccc6f
git switch --detach "$base"
pnpm install --offline --frozen-lockfile
git restore --source="$fix" -- pkgs/core/src/locale/ar-EG/test.ts
pnpm --dir pkgs/core exec vitest run --project main src/locale/ar-EG/test.ts

git restore --source="$fix" -- pkgs/core/src/locale/ar-EG
pnpm --dir pkgs/core exec vitest run --project main src/locale/ar-EG/test.ts
pnpm --dir pkgs/core exec vitest run --project main src/parse/test.ts src/format/test.ts -t "flexible day period"
```

## What was checked

The commands above are for native reproduction. The recorded run used a disposable offline Deno process with types stripped, the source modules bundled and a small assertion harness in place of Vitest.

| Check | Original | Fixed |
| --- | --- | --- |
| New Egyptian Arabic tests | 3 of 13 passed | 13 of 13 passed |
| Existing flexible day-period format and parse tests | 13 of 13 passed | 13 of 13 passed |
| All 24 hours × five token lengths × both token orders | 170 of 240 passed | 240 of 240 passed |

All 20 flexible-period snapshot rows matched the corrected local clock values. Ten expected values changed. Without a numeric hour, date-fns uses 04:00 for morning and 17:00 for evening. With an hour, it preserves the requested time. Twelve AM, PM, noon and midnight cases and the older night form also passed.

Next, run native Vitest and the full UTC snapshot verifier, then repeat the time round trip in a browser. Those checks, type checking and the full project suite remain unverified. This fix covers formatted Egyptian Arabic phrases. Free-form spellings are outside the test.

## Credits and review

Credit to the date-fns contributors and Egyptian Arabic locale author AbdAllah AbdElFattah. [MIT license](https://github.com/date-fns/date-fns/blob/a9739fb3e5384a810e90d7376446f6d84ecc5029/pkgs/core/LICENSE.md), copyright © 2021 Sasha Koss and Lesha Koss. The fork retains the original notices.

AI generated the patch, tests and lesson, reviewed the diff and published automatically. No human review is recorded. No upstream pull request was opened or acceptance claimed.
