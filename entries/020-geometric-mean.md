# Why does a batch of 100s rank below a batch of 10s?

2027-01-02 · 020 · JavaScript · Plotly.js · Numerical accuracy · Intermediate

[Original calculation](https://github.com/plotly/plotly.js/blob/f1f8de2b797bd83971f9c88482fffb1274c5c74c/src/lib/stats.js#L50-L53) · [Fix in the fork](https://github.com/BenIskander/plotly.js/commit/95a9bdb84ae2c699e3b5558af51497c519c862d0) · [Regression tests](https://github.com/BenIskander/plotly.js/blob/95a9bdb84ae2c699e3b5558af51497c519c862d0/test/jasmine/tests/lib_test.js#L159-L171)

## A chart that reverses the ranking

Imagine a maintenance planner comparing response times across sites. The dashboard sorts sites by geometric mean so the planner can inspect the slowest group last. Start with a control where every response at a given site takes exactly the same time.

| Site | Response times | Expected mean | Before | After |
| --- | --- | ---: | ---: | ---: |
| A | 200 readings of 100 minutes | 100 | 2.81838 | ≈100 |
| B | 200 readings of 10 minutes | 10 | 10 | 10 |

With `categoryorder: 'geometric mean ascending'`, the [axis ordering function](https://github.com/plotly/plotly.js/blob/f1f8de2b797bd83971f9c88482fffb1274c5c74c/src/plots/plots.js#L2803-L2988) collects the readings, calls `Lib.geometricMean` for each site and sorts the results. It put A first. After the fix it put B first.

## Where the first 155 readings go

The geometric mean of 200 positive readings is the 200th root of their product. The original code forms that product in one pass.

```js
return Math.pow(exports.aggNums(function(a, b) { return a * b; }, 1, data), 1 / len);
```

The 155th multiplication reaches 10³¹⁰, which becomes `Infinity` in JavaScript. The shared reducer uses `fast-isnumeric` to reject invalid values. It treats the infinite running total as missing and starts over at reading 156. That leaves 45 factors of 100, while the root still uses all 200 observations. The result is a plausible-looking **2.82**. In the other direction, multiplying 200 copies of 0.01 rounds the product down to zero.

The [revised helper](https://github.com/BenIskander/plotly.js/blob/95a9bdb84ae2c699e3b5558af51497c519c862d0/src/lib/stats.js#L50-L74) keeps ordinary multiplication while the product fits. When two nonzero factors would produce an infinite or subnormal result, or round to zero, it saves the previous magnitude as a logarithm. It carries the sign into the next product. A real zero stays zero.

```js
// Final step after accumulating partial products
if(logSum && product > 0) {
    return Math.min(Number.MAX_VALUE, Math.exp((logSum + Math.log(product)) / len));
}
return Math.pow(product, 1 / len);
```

Adding logarithms lets the helper combine the partial products without ever constructing 10³¹⁰. A small correction carries rounding error into the next addition. That matters for long runs of extreme values. The shared reducer and chart configuration stay unchanged.

## Reproduce the failure and fix

Use a disposable environment with Git, Node.js 22 or later, npm and Chrome. The [project guide](https://github.com/plotly/plotly.js/blob/f1f8de2b797bd83971f9c88482fffb1274c5c74c/CONTRIBUTING.md) covers the Karma and Jasmine setup. Use the lockfile to install the dependencies. The fork branch contains the correction. Installing a released package alone will not reproduce this comparison.

```sh
git clone --single-branch --branch codex/2027-01-02-stabilize-geometric-mean https://github.com/BenIskander/plotly.js.git
cd plotly.js
git switch --detach 95a9bdb84ae2c699e3b5558af51497c519c862d0
npm ci
# Keep the new tests and restore only the original calculation.
git restore --source=f1f8de2b797bd83971f9c88482fffb1274c5c74c -- src/lib/stats.js
npm run pretest
npm run test-jasmine -- lib --nowatch
# After the expected failures, restore the fixed calculation.
git restore --source=HEAD -- src/lib/stats.js
npm run pretest
npm run test-jasmine -- lib --nowatch
```

For a quick check at either revision, run this from the project root.

```sh
node -e "const g = require('./src/lib/stats').geometricMean; console.log([100, 10, 0.01].map(x => g(Array(200).fill(x))))"
```

Expect approximately `[2.81838, 10, 0]` before and `[100, 10, 0.01]` after. The corrected first value was 100.00000000000004 in the isolated run.

## What was checked

- An offline Deno run used the pinned numeric dependencies, the statistics module and a Jasmine-compatible assertion adapter. Three new tests failed on the baseline, covering two constant batches and a sequence of large and small factors that should cancel. A genuine zero passed on both revisions.
- All 31 statistics tests passed after the change, with 36 assertions. Of 881 additional checks, 321 failed before and none failed after. These included typed arrays, numeric strings, reciprocal pairs and both sort directions. The category check used Plotly's ordering function with synthetic scatter data and a stubbed trace registry.
- The native commands above are reproduction instructions. Native Jasmine, Chrome rendering, lint and the full project suite remain unverified. The change targets finite positive readings and preserves zero. Floating-point results can still differ slightly for mathematical ties.

**A test worth keeping** is to repeat one value until the product crosses the numeric limit. Check both the aggregate and the category labels. Next, render two sites with equal readings but different sample counts and check whether rounding breaks a tie.

## Credits and review

[Plotly.js](https://github.com/plotly/plotly.js) is maintained by Plotly and its contributors. [MIT license](https://github.com/plotly/plotly.js/blob/f1f8de2b797bd83971f9c88482fffb1274c5c74c/LICENSE), copyright © 2016–2024 Plotly Technologies Inc. The [original feature request](https://github.com/plotly/plotly.js/issues/6152) explains the use of geometric means for category ordering.

OpenAI Codex generated the change, tests and lesson, reviewed the diff and published this [independent fork branch](https://github.com/BenIskander/plotly.js/tree/codex/2027-01-02-stabilize-geometric-mean) automatically. No human or upstream review is claimed. No upstream pull request was opened.
