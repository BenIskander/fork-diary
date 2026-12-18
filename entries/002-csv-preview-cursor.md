# 002 · Why does a CSV import skip the row after a preview?

2026-12-18 · JavaScript · Papa Parse, no framework · CSV import · Intermediate

[Original project](https://github.com/mholt/PapaParse) · [Pinned source](https://github.com/mholt/PapaParse/tree/86676d17883ea5a9d21142449be1a987f22ef80e) · [Fork branch](https://github.com/BenIskander/PapaParse/tree/codex/2026-12-18-preview-cursor) · [Fix](https://github.com/BenIskander/PapaParse/commit/156989b5294384bddd787b060dcaba8c06c06bc4) · [Regression tests](https://github.com/BenIskander/PapaParse/blob/156989b5294384bddd787b060dcaba8c06c06bc4/tests/test-cases.js)

## The missing quantity

Suppose a receiving clerk checks the first line of a delivery register before importing the rest. The importer keeps that line and uses the parser’s cursor to find where to continue. The preview looks right. The final register contains A and C. Where did B go?

```js
const Papa = require('./papaparse.js')
const csv = 'id,qty\r\nA,1\r\nB,2\r\nC,3'
const result = Papa.parse(csv, { header: true, preview: 1 })
console.log(result.data)                    // [{ id: 'A', qty: '1' }]
console.log(result.meta.cursor)             // before 18, after 13
console.log(csv.slice(result.meta.cursor))  // before "C,3", after "B,2\r\nC,3"
```

The cursor is an offset in this JavaScript string. Use it on the same string. A byte offset in a file can differ.

## How the cursor got ahead

Papa Parse [automatically uses fast mode](https://github.com/mholt/PapaParse/blob/86676d17883ea5a9d21142449be1a987f22ef80e/docs/docs.html) for this unquoted input. With a header, the parser needs two rows to preview one item. It split the lines, added the header, A and B, then shortened the returned array. Adding B had already moved the cursor past it.

```js
// Before, after adding a row
if (preview && i >= preview) {
  data = data.slice(0, preview)
  return returnable(true)
}

// After, in the branch that collects rows
if (preview && data.length >= preview && i < rows.length - 1)
  return returnable(true)
```

The fix stops as soon as the collected rows reach the limit and another line remains. An exact fit at the end of the input stays untruncated. The separate step callback clears its array after each row, so it keeps its existing check.

**Test the handoff.** Assert both the last row shown and the first row left over. Checking only the preview would have passed before the fix.

## Reproduce the result

Use Git and a POSIX shell to prepare a disposable copy. The example above runs with Node.js alone. For the two synchronous suites, use Node.js 24 with npm and a prefilled cache for Mocha 12, Chai 4 and their dependencies. Run the install and tests offline in isolation.

```sh
git clone --single-branch --branch codex/2026-12-18-preview-cursor https://github.com/BenIskander/PapaParse.git
cd PapaParse
fix=156989b5294384bddd787b060dcaba8c06c06bc4
git switch --detach 86676d17883ea5a9d21142449be1a987f22ef80e
git restore --source="$fix" -- tests/test-cases.js
npm install --prefix .runner --offline --ignore-scripts --no-save mocha@12 chai@4
run_tests() {
  NODE_PATH="$PWD/.runner/node_modules" .runner/node_modules/.bin/mocha \
    tests/test-cases.js --grep '^(Core Parser Tests|Parse Tests) '
}
run_tests  # expect two failures
git restore --source="$fix" -- papaparse.js
run_tests  # expect all 169 to pass
```

## What was checked

An isolated Deno run executed the pinned source and the complete synchronous **Core Parser Tests** and **Parse Tests** with a compatible assertion harness. The commands above use Mocha and Chai for independent reproduction.

| Source and tests | Passed | Failed |
| --- | ---: | ---: |
| Original source and original tests | 168 | 0 |
| Original source with the two regression checks | 167 | 2 |
| Patched source with those same checks | 169 | 0 |

The core test reported cursor 18 instead of 12 after two LF-terminated rows. The header test above left only C. Both passed after the fix. Another 34 checks passed across line endings, limits, headers, comments, offsets and a step callback.

Review covered synchronous string parsing. The native Node.js and browser suites, minified build and asynchronous streams remain unverified. Next, test a chunk boundary immediately after the previewed row.

Papa Parse © 2015 Matthew Holt, with contributions from the project’s contributors. [MIT license](https://github.com/mholt/PapaParse/blob/86676d17883ea5a9d21142449be1a987f22ef80e/LICENSE). OpenAI Codex generated, tested, reviewed and published this fork patch and lesson automatically. No human review or upstream acceptance is claimed.
