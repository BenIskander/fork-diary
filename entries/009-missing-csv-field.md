# 009 · Why does a blank CSV cell contain JavaScript?

2026-12-25 · JavaScript · D3 (d3-dsv) · CSV export · Beginner

Imagine a project coordinator exporting a job list. The `constructor` column names the builder. A blank means the coordinator still needs to assign one. A filter for empty cells misses job 2 in this export.

```csv
id,constructor
1,Acme
2,function Object() { [native code] }
```

## Follow one missing field

Try this from the repository root with the [original formatter](https://github.com/d3/d3-dsv/blob/485751b00344f95f0fd9aee75e262ee09eef7f88/src/dsv.js#L122-L139) or the [patched formatter](https://github.com/BenIskander/d3-dsv/blob/e958fd6f852a87f3fe1d4385fc3e48884d1ab831/src/dsv.js#L122-L142).

```js
import dsvFormat from "./src/dsv.js";

const csv = dsvFormat(",");
const jobs = [{id: 1, constructor: "Acme"}, {id: 2}];
const text = csv.format(jobs);
console.log(text);
console.log(csv.parseRows(text)[2][1]); // Should be the empty string.
```

D3 collects the column names across both rows. The first row supplies `constructor`, so the formatter looks it up on the second row too. In JavaScript, a lookup can keep going after it runs out of fields on the row. Here it finds the built-in `Object` function. The formatter turns that function into text.

Before, the shared formatter for exports with and without headers passed the lookup straight through.

```js
return formatValue(row[column]);
```

After, it leaves the cell blank when the row inherits the matching built-in function.

```js
var value = row[column];
if (typeof value === "function" && !Object.prototype.hasOwnProperty.call(row, column) && value === Object.prototype[column]) return "";
return formatValue(value);
```

The last line of the CSV now reads `2,`. The comma matters. Reading the line back gives two cells, and a blank-cell filter can find the second one. The ownership check preserves a value the row supplies explicitly, even if it happens to be the same function. Inherited data such as a shared site name still works.

## Reproduce the change

Use Git, Node.js 24 and pnpm 10 in a disposable environment. The example above imports the source directly and needs no installed packages. The project's tests use Vitest and the dependencies in the lockfile. Provision those in isolation, then run the tests offline. These commands use a POSIX shell and a fresh copy of the [fork](https://github.com/BenIskander/d3-dsv).

```sh
git clone --branch codex/2026-12-25-blank-missing-dsv-fields https://github.com/BenIskander/d3-dsv.git
cd d3-dsv
fix=e958fd6f852a87f3fe1d4385fc3e48884d1ab831
base=485751b00344f95f0fd9aee75e262ee09eef7f88
git switch --detach "$fix"
pnpm install --frozen-lockfile --ignore-scripts
export TZ=America/Los_Angeles
# Keep the new tests while switching only the source back.
git restore --source="$base" -- src/dsv.js
pnpm exec vitest run test/csv-test.js -t 'missing constructor|missing methods'
# Both regressions should fail. Restore the patch and run all formatting tests.
git restore --source="$fix" -- src/dsv.js
pnpm exec vitest run test/csv-test.js test/tsv-test.js test/dsv-test.js -t 'csvFormat|tsvFormat|\.format'
```

**Observed results.** Both [new tests](https://github.com/BenIskander/d3-dsv/blob/e958fd6f852a87f3fe1d4385fc3e48884d1ab831/test/csv-test.js#L234-L241) failed on the original code. After the [fix](https://github.com/BenIskander/d3-dsv/commit/e958fd6f852a87f3fe1d4385fc3e48884d1ab831), all 50 formatting tests passed with 67 assertions across comma, tab and pipe delimiters. An additional 327 checks went from 315 mismatches to zero. They covered missing fields, explicit values, quoting and reading cells back.

The run used offline Deno with the source and formatting tests combined in memory. A small adapter ran the synchronous tests and compared the output strings. The native Vitest commands above are for reproduction. Native Node, lint, browser and full parser runs remain unverified.

## A test to keep

Include a row that **omits** a field entirely. Setting it to `null` creates an own property and hides this bug. Check the exported text and the cell after import.

The guard compares functions by identity. A row created in another browser frame can inherit a different copy of the built-in function. A useful next test is to export a row from an iframe alongside a local row.

## Credits

[d3/d3-dsv](https://github.com/d3/d3-dsv) by Mike Bostock and contributors. Copyright 2013–2026 Mike Bostock. The fork retains the [ISC license and notice](https://github.com/d3/d3-dsv/blob/485751b00344f95f0fd9aee75e262ee09eef7f88/LICENSE).

OpenAI Codex generated the patch, tests and lesson, reviewed the diff and published automatically. No human review or upstream acceptance is claimed. No upstream pull request was opened.
