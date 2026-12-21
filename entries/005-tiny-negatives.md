# Why does a tiny negative number print as -0?

2026-12-21 · JavaScript · Ramda · Number formatting · Beginner

## What went wrong

Imagine a simulation developer checking whether a residual has reached zero. The last two readings are `-1e-310` and `-0`. In [Ramda at 18b27a4](https://github.com/ramda/ramda/blob/18b27a4e1a1fb22b1c243d73797e8e2cf5a7ddfa/source/toString.js), both print as `-0`. A report built from those strings hides the difference. Use the original numbers and an explicit tolerance to decide when to stop the simulation.

Ramda says a value should survive conversion to text and back. For a number, we can check that promise with `Number` and `Object.is`, which distinguishes both signs of zero.

```js
const x = -1e-310;
const text = R.toString(x);      // Before "-0", after "-1e-310"
Object.is(Number(text), x);      // Before false, after true
R.toString([x, -0, 0]);          // After "[-1e-310, -0, 0]"
```

## What changed

[The formatter](https://github.com/ramda/ramda/blob/18b27a4e1a1fb22b1c243d73797e8e2cf5a7ddfa/source/internal/_toString.js) handles each array element recursively. For a number it needs to preserve negative zero because JavaScript normally prints both zeros as `"0"`. The old test used the sign of an infinite reciprocal. Dividing 1 by a tiny negative number can also overflow to `-Infinity`.

```js
// Before
1 / x === -Infinity ? '-0' : x.toString(10)

// After
_objectIs(x, -0) ? '-0' : x.toString(10)
```

[Ramda’s existing helper](https://github.com/ramda/ramda/blob/18b27a4e1a1fb22b1c243d73797e8e2cf5a7ddfa/source/internal/_objectIs.js) uses `Object.is` when available. Its fallback first checks equality with zero, so only actual zeros need a reciprocal. The change adds no runtime dependency.

## Reproduce the result

Use Git, Node.js and npm in a disposable environment. Start with a fresh copy of [the fork](https://github.com/BenIskander/ramda) at [the fix](https://github.com/BenIskander/ramda/commit/8860e91a3c5b83f8be3ca095e4b3d9451601b864). The commands install the locked development dependencies, including Mocha and Babel. They keep the [new regression test](https://github.com/BenIskander/ramda/blob/8860e91a3c5b83f8be3ca095e4b3d9451601b864/test/toString.js) in place while switching only the formatter.

```sh
git clone --branch codex/2026-12-21-preserve-tiny-negatives https://github.com/BenIskander/ramda.git
cd ramda
git switch --detach 8860e91a3c5b83f8be3ca095e4b3d9451601b864
npm ci --ignore-scripts
git restore --source=18b27a4e1a1fb22b1c243d73797e8e2cf5a7ddfa -- source/internal/_toString.js
npm run spec -- test/toString.js
# Expect one failure. Restore the fix and repeat.
git restore --source=HEAD -- source/internal/_toString.js
npm run spec -- test/toString.js
```

The first assertion expects `"-5e-324"` for `-Number.MIN_VALUE`. The original code returned `"-0"`. Here are the observed results from an isolated Deno run with the source modules bundled together and a small synchronous test harness.

| Check | Original | Fixed |
| --- | ---: | ---: |
| Formatter tests passed | 22/23 | 23/23 |
| Numeric text and round trips passed | 81/133 | 133/133 |

The extra checks covered both signs of powers of two from 2⁻¹⁰⁷⁴ through 2⁻¹⁰¹⁴, signed zeros, ±1, ±1e-310, the largest finite magnitudes, infinities and NaN. Both rows also passed when the fixed version used the fallback. The native Mocha commands above, lint, browser builds and the full Ramda suite remain unverified.

## What to try in your own code

Keep a negative nonzero value beside both signed zeros. Compare the text to an independent expectation. [Ramda’s shared test helper](https://github.com/ramda/ramda/blob/18b27a4e1a1fb22b1c243d73797e8e2cf5a7ddfa/test/shared/eq.js) formats both operands before comparing them, so it could hide this very bug. The regression uses strict string assertions. A useful next check is to run the same cases against the browser bundle.

## Credits

[Ramda](https://github.com/ramda/ramda) by Scott Sauyet, Michael Hurley and contributors · [MIT license](https://github.com/ramda/ramda/blob/18b27a4e1a1fb22b1c243d73797e8e2cf5a7ddfa/LICENSE.txt), copyright 2013–2026 Scott Sauyet and Michael Hurley.

OpenAI Codex generated and reviewed the patch, tests and lesson. Publication was automated. This independent fork has no recorded human review or upstream submission.
