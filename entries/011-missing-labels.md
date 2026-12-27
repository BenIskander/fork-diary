# Why does a missing reading change from two dots to one?

2026-12-27 · JavaScript · d3-format · Number formatting · Beginner

Imagine a field report where `..` means “no reading received” and `.` means “not applicable.” A coordinator uses the first label to decide which crews to call. With the default formatter, both labels come out as a single dot. The stored readings haven't changed, but the report has lost a distinction.

## Try it

From the project root, run this as an ES module with Node.js. The formatter itself has no runtime dependencies.

```js
import {formatLocale} from "./src/index.js";

const show = formatLocale({nan: ".."}).format("");
console.log(show(undefined)); // Before "."    After ".."

const fixed = formatLocale({nan: "N.A."}).format(".2~f");
console.log(fixed(NaN));      // Before "NA."  After "N.A."
console.log(fixed(1.2));      // Both "1.2"
```

## Where the dot went

The [locale tests](https://github.com/d3/d3-format/blob/36eed1a337bac2e38b5b4d70cf7cb127f5de554f/test/locale-test.js) expect the configured `nan` label for an undefined input. The [formatter](https://github.com/d3/d3-format/blob/36eed1a337bac2e38b5b4d70cf7cb127f5de554f/src/locale.js) converts that input to a number, gets `NaN` and substitutes the label. The empty format enables trimming automatically. The [trimmer](https://github.com/d3/d3-format/blob/36eed1a337bac2e38b5b4d70cf7cb127f5de554f/src/formatTrim.js) starts at the second character and treats the second dot as a decimal point with nothing after it.

Skipping trimming alone left another failure. With a decimal comma and `.2f`, the next step replaced the first dot and produced `,.`. The [fix](https://github.com/BenIskander/d3-format/commit/6b8abad53dffb56c603468b3dc4afb6b0c346314) remembers whether the input was missing before converting it to text. Both operations use that information.

```js
// Before
value = isNaN(value) ? nan : formatType(Math.abs(value), precision);
if (trim) value = formatTrim(value);

// After
var missing = isNaN(value);
value = missing ? nan : formatType(Math.abs(value), precision);
if (trim && !missing) value = formatTrim(value);
```

The decimal separator check likewise changes from `c === 46` to `c === 46 && !missing`. A real number still gets its local decimal separator.

## Reproduce the regression

Use a disposable checkout with Git, Node.js 24 and pnpm 10. The [fork](https://github.com/BenIskander/d3-format) branch is `codex/2026-12-27-preserve-missing-labels`. These commands put the [new tests](https://github.com/BenIskander/d3-format/blob/6b8abad53dffb56c603468b3dc4afb6b0c346314/test/format-trim-test.js) on the [original revision](https://github.com/d3/d3-format/commit/36eed1a337bac2e38b5b4d70cf7cb127f5de554f), then change only the formatter. Vitest resolves the package to its source.

```sh
git clone https://github.com/BenIskander/d3-format.git
cd d3-format
git switch --detach 36eed1a337bac2e38b5b4d70cf7cb127f5de554f
git restore --source=6b8abad53dffb56c603468b3dc4afb6b0c346314 -- test/format-trim-test.js
pnpm install --frozen-lockfile
pnpm exec vitest run test/format-trim-test.js
# Expect three failures. Then run the complete suite with the fix.
git restore --source=6b8abad53dffb56c603468b3dc4afb6b0c346314 -- src/locale.js
pnpm exec vitest run
```

**Observed in isolation** · All 24 test files ran in offline Deno with an assertion adapter and 59 in-memory locale files. The original failed the three new tests. The patch passed all 171 tests and 1,082 assertions. Of 256 additional checks, 92 failed originally, 26 failed after the trim-only change and none failed after both checks. Native Vitest, lint and browser rendering remain unverified.

**Keep a pair of labels in your tests.** Check that two different statuses still look different after formatting. Try a second decimal separator and a real number in the same column. The next check is a browser table with localized digits. This change covers trimming and decimal substitution only.

## Credits and review

[d3-format](https://github.com/d3/d3-format) by Mike Bostock and contributors. Copyright 2010–2026 Mike Bostock. The [ISC license and notice](https://github.com/d3/d3-format/blob/36eed1a337bac2e38b5b4d70cf7cb127f5de554f/LICENSE) remain in the fork. OpenAI Codex generated and reviewed the patch, tests and lesson for automated publication. This is an independent fork. No human review or upstream acceptance is claimed.
