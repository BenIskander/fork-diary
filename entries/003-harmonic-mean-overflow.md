# 003 · Why does the average of two positive rates come back as zero?

2026-12-19 · JavaScript · Simple Statistics, no framework · Numerical accuracy · Intermediate

[Original project](https://github.com/simple-statistics/simple-statistics) · [Pinned source](https://github.com/simple-statistics/simple-statistics/blob/cc130a5adac67d13fe775d98739b6692aaee379a/src/harmonic_mean.js) · [Fork branch](https://github.com/BenIskander/simple-statistics/tree/codex/2026-12-19-harmonic-mean-overflow) · [Exact fix](https://github.com/BenIskander/simple-statistics/commit/9bbc60456d3a1106a84ff81b40a45ad91a1f0c5b) · [Regression tests](https://github.com/BenIskander/simple-statistics/blob/9bbc60456d3a1106a84ff81b40a45ad91a1f0c5b/test/harmonic_mean.test.js)

## When zero changes a decision

Imagine an analyst checking a simulation that reports how many units a machine processes per second. For batches of equal size, the harmonic mean gives the combined rate. A zero could send the analyst looking for a stalled process. First, try averaging a rate with itself.

```js
import { harmonicMean } from "./index.js";

harmonicMean([1e-308, 1e-308]); // before 0, after 1e-308
```

This deliberately extreme input isolates the error. The average of two identical rates must equal either rate. JavaScript can store the answer here. The trouble starts one step earlier.

## Follow the denominator

The [original implementation](https://github.com/simple-statistics/simple-statistics/blob/cc130a5adac67d13fe775d98739b6692aaee379a/src/harmonic_mean.js) adds the reciprocals, then divides the number of rates by that sum. For these two inputs, each reciprocal is about `1e308`. Adding them gives `Infinity`, so the division returns zero.

**Before**, the last step always used the original sum.

```js
return x.length / reciprocalSum;
```

**After**, the [function](https://github.com/BenIskander/simple-statistics/blob/9bbc60456d3a1106a84ff81b40a45ad91a1f0c5b/src/harmonic_mean.js) retries only when the sum reaches positive infinity.

```js
if (reciprocalSum === Number.POSITIVE_INFINITY) {
    const scale = min(x);
    let scaledSum = 0;
    for (let i = 0; i < x.length; i++) {
        scaledSum += scale / x[i];
    }
    return scale * (x.length / scaledSum);
}
return x.length / reciprocalSum;
```

The library's own `min` helper supplies the smallest rate. Dividing that rate by each input keeps every term at most one. For the equal pair the terms are now `1` and `1`. Multiplying the final quotient by the scale restores the units. Computing the ratio directly also works when even one reciprocal would overflow.

## Reproduce the result

Use Git and a current Node.js release with the built-in test runner in a disposable environment. The two files below use Node's built-in assertions and the repository source. No package installation or build is needed. Fetch the branch first, then run the checks offline in the clone.

```sh
git clone --single-branch --branch codex/2026-12-19-harmonic-mean-overflow https://github.com/BenIskander/simple-statistics.git
cd simple-statistics
git switch --detach cc130a5adac67d13fe775d98739b6692aaee379a
git restore --source=9bbc60456d3a1106a84ff81b40a45ad91a1f0c5b -- test/harmonic_mean.test.js
node --test test/harmonic_mean.test.js
```

Expect two failures. Now bring in the matching source change and repeat with the helper tests.

```sh
git restore --source=9bbc60456d3a1106a84ff81b40a45ad91a1f0c5b -- src/harmonic_mean.js
node --test test/harmonic_mean.test.js test/minmax.test.js
```

| Input | Original | Fixed |
| --- | --- | --- |
| Two copies of `1e-308` | `0` | `1e-308` |
| `2u` and `6u`, where `u = Number.MIN_VALUE` | `0` | `3u` (`1.5e-323`) |

**Observed results.** In isolated, offline Deno, three existing harmonic mean tests passed and both new cases failed on the baseline. After the change, all five harmonic mean tests and all nine min/max suite tests passed. Another 42 checks covered repeated rates, input order, mixed magnitudes and invalid values. The run combined the source modules in memory and used synchronous callbacks for `describe` and `it` with Node-compatible strict assertions. Native Node module loading, lint and the full project suite remain unverified.

## A test worth keeping

Keep the equal-input check at more than one scale. Include a pair where only the sum overflows and a pair where the individual reciprocals overflow. The fallback adds two linear passes in the overflow case. Ordinary floating-point rounding still applies. A useful next check is to compare long lists of very different rates with a higher-precision reference.

## Credits and review

[Issue 920](https://github.com/simple-statistics/simple-statistics/issues/920) by deliquidate reports the equal-rate example. Simple Statistics is by Tom MacWright and contributors, © 2014 Tom MacWright, under the [ISC license](https://github.com/simple-statistics/simple-statistics/blob/cc130a5adac67d13fe775d98739b6692aaee379a/LICENSE). The fork retains the license and notice.

AI generated the patch, tests and lesson, reviewed the diff and published this independent fork example automatically. No human review or upstream acceptance is claimed. No upstream pull request was submitted.
