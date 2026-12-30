# Why does ExcelJS lose the last row when two rows remain?

2026-12-29 · 014 · JavaScript · ExcelJS · Worksheet editing · Beginner

A site administrator removes a cancelled delivery from the bottom of a workbook. The sheet still has a header and one delivery. The export checks `lastRow` to find the last quantity, gets `undefined` and takes the empty-sheet path.

That scenario illustrates the lookup reported by [cyberflower777 in #2638](https://github.com/exceljs/exceljs/issues/2638) and [greggman in #674](https://github.com/exceljs/exceljs/issues/674#issuecomment-686249883). You can reproduce it without an Excel file.

```js
const ExcelJS = require('./excel.js');
const book = new ExcelJS.Workbook();
const sheet = book.addWorksheet('Deliveries');
sheet.addRows([['Item', 'Qty'], ['Bolts', 12], ['Cancelled', 8]]);
sheet.spliceRows(3, 1);

console.log(sheet.rowCount);                    // 2 on both revisions
console.log(sheet.lastRow?.getCell(2).value);   // before undefined, after 12
console.log(sheet.lastRow === sheet.findRow(2)); // before false, after true
```

## Two ways to find the bottom

The [original splice code](https://github.com/exceljs/exceljs/blob/5bed18b45e824f409b08456b59b87430ded023ab/lib/doc/worksheet.js#L486-L514) clears a slot by assigning `undefined`. The array still has three slots. [The getter](https://github.com/exceljs/exceljs/blob/5bed18b45e824f409b08456b59b87430ded023ab/lib/doc/worksheet.js#L346-L379) reads the third one.

```js
// Before, when the array has at least one slot
return this._rows[this._rows.length - 1];
```

ExcelJS already answers the same question for `rowCount` and for choosing where to append a row. Its `_lastRowNumber` helper walks back past cleared slots. The [corrected getter](https://github.com/BenIskander/exceljs/blob/491310cb89fb830e4631ffd9f9df30cb0063517d/lib/doc/worksheet.js#L360-L366) asks once and converts the one-based row number to an array index.

```js
const lastRowNumber = this._lastRowNumber;
if (lastRowNumber) {
  return this._rows[lastRowNumber - 1];
}
return undefined;
```

The distinction matters on a sparse sheet. An editable row can be blank and still have a height or a style. Counting nonempty rows would skip it. Calling `getRow` to check an absent row can create one and hide the problem. Use `findRow` when checking identity.

## Reproduce the change

Use Git, Node.js 20 or 24, npm and a POSIX shell in a disposable environment. Install the project's dependencies, then run the tests offline. The example above runs from the repository root. The patch adds no dependencies.

```sh
git clone --single-branch --branch codex/2026-12-29-last-row-after-splice https://github.com/BenIskander/exceljs.git
cd exceljs
base=5bed18b45e824f409b08456b59b87430ded023ab
fix=491310cb89fb830e4631ffd9f9df30cb0063517d
git switch --detach "$base"
npm install --ignore-scripts --no-audit --no-fund
git restore --source="$fix" --worktree -- spec/unit/doc/worksheet.values.spec.js
check_rows() {
  node node_modules/mocha/bin/mocha --require spec/config/setup \
    --require spec/config/setup-unit spec/unit/doc/worksheet.values.spec.js --grep lastRow
}
check_rows  # three failures and one passing control
git restore --source="$fix" --worktree -- lib/doc/worksheet.js
check_rows  # four passes
npm run test:unit
npm run test:integration
npm run test:end-to-end
```

## What passed

The [four regression tests](https://github.com/BenIskander/exceljs/blob/491310cb89fb830e4631ffd9f9df30cb0063517d/spec/unit/doc/worksheet.values.spec.js#L342-L384) cover repeated tail removal, shifting a middle row, a sparse sheet and the transition from one row to none. The first three failed on upstream. All four passed with the [fork commit](https://github.com/BenIskander/exceljs/commit/491310cb89fb830e4631ffd9f9df30cb0063517d).

Native Mocha runs in offline Windows Sandbox gave the same counts on Node.js 20.20.2 and 24.24.0. The runs used preloaded dependencies. The npm installation above is a reproduction route.

| Suite | Pinned upstream | With patch |
| --- | --- | --- |
| Unit | 883 passed, 1 pending | 887 passed, 1 pending |
| Integration | 194 passed, 1 failed | 194 passed, 1 failed |
| End-to-end | 1 passed | 1 passed |

The same [streaming reader test](https://github.com/exceljs/exceljs/blob/5bed18b45e824f409b08456b59b87430ded023ab/spec/integration/issues/issue-1328-xlsx-worksheet-reader-date.spec.js) failed on both revisions. It received a shared-string reference where it expected the text `Date`. The document worksheet checks passed, including 192 sparse deletion cases and a write/read round trip that kept the formula, cached result, number format and row height. The changed files passed lint. Browser and distribution builds were outside this review.

## Keep the two failures separate

This getter can only report rows that still exist in memory. In the [bulk deletion example from #674](https://github.com/exceljs/exceljs/issues/674), deleting 200 rows from row 3 of 233 leaves a count of 202 on both revisions. It should be 33. The getter can now return that stale row. Verify the retained records before relying on a large deletion.

On a sheet with a long cleared tail, each lookup scans the gap. Read the row once if several cells are needed before the next edit. A useful follow-up is to compare the retained row IDs with an independent list after bulk deletion.

## Credits and review

[ExcelJS](https://github.com/exceljs/exceljs) © 2014–2019 Guyon Roche, with contributions from the project’s contributors. The [fork](https://github.com/BenIskander/exceljs/tree/codex/2026-12-29-last-row-after-splice) retains the [MIT license](https://github.com/exceljs/exceljs/blob/5bed18b45e824f409b08456b59b87430ded023ab/LICENSE). The helper approach comes from #2638. OpenAI Codex generated the code, tests and lesson. A separate AI agent reproduced the failure, applied the patch to a clean checkout and passed five independent tests after all five failed before. Publication was automated. No human review, upstream submission or acceptance is claimed.
