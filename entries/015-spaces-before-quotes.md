# Why does a quoted item name split into two CSV fields?

2026-12-29 · 015 · JavaScript · Papa Parse · CSV compatibility · Intermediate

A supplier sends a three-column order line. The buyer expects an item code, a description and a quantity. A space after the first comma puts the second half of the description in the quantity column.

```csv
A, "Bolts, zinc",12
```

[Issue #941](https://github.com/mholt/PapaParse/issues/941) reports the same split inside addresses. [Issue #731](https://github.com/mholt/PapaParse/issues/731) shows the other clue. A header can keep its surrounding quotes and leading space, so looking up `row.Team` misses the column.

## Decide whether the space is data

The [original parser](https://github.com/mholt/PapaParse/blob/c2a4dc1d00b894c362dc4687db11f28a6253df93/papaparse.js#L1468-L1486) checks for a quote at the very start of a field. Here it sees a space and reads an unquoted value. By the time a `transform` callback can trim that value, the parser has already split the description.

Literal spaces can be intentional. An [earlier proposal](https://github.com/mholt/PapaParse/pull/521) changed the default and closed without merging. This [fork](https://github.com/BenIskander/PapaParse/tree/codex/2026-12-29-spaces-before-quotes) keeps the default and adds a switch for feeds where ASCII spaces before opening quotes are padding.

```js
const Papa = require('./papaparse.js');
const line = 'A, "Bolts, zinc",12';
console.log(Papa.parse(line, {delimiter: ','}).data[0]);
// ['A', ' "Bolts', ' zinc"', '12']

const options = {delimiter: ',', skipSpacesBeforeQuotes: true};
console.log(Papa.parse(line, options).data[0]);
// ['A', 'Bolts, zinc', '12']
console.log(Papa.parse('A,  plain , "  zinc  "', options).data[0]);
// ['A', '  plain ', '  zinc  ']
```

## Look ahead before moving the cursor

Previously, `input[cursor] === quoteChar` was the first check in the field loop. The [new lookahead](https://github.com/BenIskander/PapaParse/blob/9e72fd56d2392ed6c0a5a2273b20aa622e567ecc/papaparse.js#L1481-L1494) tries a second position only when the option is exactly `true`, the field starts with a space and the line does not start with an active comment marker.

```js
var quoteStart = cursor;
while (quoteStart !== nextDelim && input[quoteStart] === ' ')
    quoteStart++;
if (quoteStart !== nextDelim && input[quoteStart] === quoteChar)
    cursor = quoteStart;
```

If the scan finds ordinary text, the original cursor stays put. If it finds a quote, the existing quoted-field logic handles escapes, commas and newlines. The scan stops at a delimiter, even when the delimiter is itself a space. The [delimiter preview](https://github.com/BenIskander/PapaParse/blob/9e72fd56d2392ed6c0a5a2273b20aa622e567ecc/papaparse.js#L1289-L1309) also needs the option. Otherwise it could choose a pipe by counting commas inside descriptions.

The [option](https://github.com/BenIskander/PapaParse/blob/9e72fd56d2392ed6c0a5a2273b20aa622e567ecc/docs/docs.html#L495-L504) leaves tabs alone. Forced fast mode ignores quotes. Use the source file in the example. This branch leaves the minified browser bundle unchanged. No package was released.

## Reproduce the change

Use Git, Node.js 22 or 24, npm and a POSIX shell in a disposable environment. Papa Parse itself needs no runtime dependencies here. Provision Mocha and Chai, then run the tests offline.

```sh
git clone --single-branch --branch codex/2026-12-29-spaces-before-quotes https://github.com/BenIskander/PapaParse.git
cd PapaParse
base=c2a4dc1d00b894c362dc4687db11f28a6253df93
fix=9e72fd56d2392ed6c0a5a2273b20aa622e567ecc
git switch --detach "$base"
git restore --source="$fix" --worktree -- tests/test-cases.js
npm install --prefix .checks --ignore-scripts --no-save mocha@12.0.3 chai@4.5.0
export NODE_PATH="$PWD/.checks/node_modules"
check_quotes() {
  node .checks/node_modules/mocha/bin/mocha tests/test-cases.js \
    --grep 'skipSpacesBeforeQuotes|A space before a quote'
}
check_quotes  # seven failures and two passing controls
git restore --source="$fix" --worktree -- papaparse.js
check_quotes  # nine passes
node .checks/node_modules/mocha/bin/mocha tests/node-tests.js tests/test-cases.js
```

## What changed in the results?

The [test cases](https://github.com/BenIskander/PapaParse/blob/9e72fd56d2392ed6c0a5a2273b20aa622e567ecc/tests/test-cases.js#L181-L242) include escaped quotes, a custom delimiter and an unterminated field. The [detection test](https://github.com/BenIskander/PapaParse/blob/9e72fd56d2392ed6c0a5a2273b20aa622e567ecc/tests/test-cases.js#L1017-L1025) and [one-character chunk test](https://github.com/BenIskander/PapaParse/blob/9e72fd56d2392ed6c0a5a2273b20aa622e567ecc/tests/test-cases.js#L2889-L2908) also failed before the [patch](https://github.com/BenIskander/PapaParse/commit/9e72fd56d2392ed6c0a5a2273b20aa622e567ecc) and passed afterward.

| Full suite | Pinned upstream | Patched source |
| --- | --- | --- |
| Node.js 22.24.0 and 24.24.0, each | 269 passed, 25 pending, 1 failed | 278 passed, 25 pending, 1 failed |
| Headless Chrome 159 | 273 passed, 8 pending | 282 passed, 8 pending |

These runs used preloaded dependencies in offline Windows Sandbox. Chrome ran the browser test page against a guest-local server. The same Node pause/resume test exceeded its 30-second limit on both versions. A separate check verified all 2,001 rows in about 32 seconds on each. Lint and 309 additional checks passed, including one-character Node streams.

**Timing.** With the new option off, 8,192 normally quoted rows took a median 2.08 ms before and 2.11 ms after. The interquartile ranges overlapped at 1.96–2.38 ms and 1.92–2.27 ms. This Node 24 run used a fixed comma and LF, six warmup pairs and 24 alternating timed pairs of 64 parses per side. The difference is too small to claim a speed change. Long padding adds scanning work when enabled.

## Test a complete order line

Keep both a padded quoted name and an unquoted field with meaningful spaces. Check the field count, the exact description and the quantity. A row-count check alone would have passed on the broken import.

Two limits appeared in independent testing and also reproduced on the original parser with quotes directly after delimiters. A backslash-escaped apostrophe with a custom single quote can confuse automatic CRLF detection. Set `newline` explicitly for a known feed. A chunk ending halfway through `::` after a closing quote can report a temporary `InvalidQuotes` even when the final rows are correct. Check callback errors as well as the assembled data.

## Credits and review

[Papa Parse](https://github.com/mholt/PapaParse) © 2015 Matthew Holt and contributors. The fork retains the [MIT notice](https://github.com/mholt/PapaParse/blob/c2a4dc1d00b894c362dc4687db11f28a6253df93/LICENSE). OpenAI Codex generated the patch, tests, documentation and lesson. A separate AI reviewer reproduced the reports, applied the patch to a clean checkout and approved the opt-in behavior after checking the two limitations against upstream. Publication was automated. No human review or upstream acceptance is claimed. No upstream pull request was opened.
