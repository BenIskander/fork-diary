# 001 · Does a decimal reading exactly at the tolerance pass?

2026-12-16 · JavaScript and TypeScript declarations · decimal.js, no framework · API enhancement · Intermediate

[Original project](https://github.com/MikeMcl/decimal.js) · [Pinned source](https://github.com/MikeMcl/decimal.js/tree/1e47da9b59d55499a0338804a1bb5ae1e2597602) · [Fork branch](https://github.com/BenIskander/decimal.js/tree/codex/2026-12-16-decimal-close-to) · [Patch](https://github.com/BenIskander/decimal.js/commit/33f71b14c7908b36809b4eb95e978722da116cfb) · [Tests](https://github.com/BenIskander/decimal.js/blob/33f71b14c7908b36809b4eb95e978722da116cfb/test/modules/closeTo.js)

## The decision at the boundary

Suppose an import test expects a reading of `1` and allows an absolute difference of `0.00000001`. A reading of `1.00000001` lands exactly on the limit. Using a strict less-than comparison would reject it.

In [issue 257](https://github.com/MikeMcl/decimal.js/issues/257), a developer asked for a shorter way to write the inclusive check. The existing expression already works. The fork gives that expression a name and keeps the tolerance visible at each call.

```js
const x = new Decimal('1.00000001')
const delta = '0.00000001'

// Before
x.minus(1).abs().lte(delta)  // true

// With the fork
x.closeTo(1, delta)          // true
x.closeTo(1, '0.000000009')  // false
x.eq(1)                      // false
```

The method subtracts the reference, takes the absolute value and compares it with the supplied limit. Both JavaScript builds use the same three operations. No new dependency or default tolerance is involved.

**Keep the rounding case in your tests.** At three significant digits with rounding toward positive infinity, `1.004 − 0` rounds to `1.01`, while `0 − 1.004` rounds to `-1.00`. At a tolerance of `1`, reversing the operands changes the answer. The helper preserves this behavior. Use `eq` for exact equality. For a rule that requires symmetry, first decide how to handle rounding.

## Reproduce the check

Use Git, a POSIX shell and a current Node.js in a disposable environment. Clone the fork into a fresh directory. No package installation is needed. Run the tests offline with no credentials or personal files available.

```sh
git clone --branch codex/2026-12-16-decimal-close-to https://github.com/BenIskander/decimal.js.git
cd decimal.js
git switch --detach 33f71b14c7908b36809b4eb95e978722da116cfb
mkdir baseline
git archive 1e47da9b59d55499a0338804a1bb5ae1e2597602 | tar -x -C baseline
cp test/modules/closeTo.js baseline/test/modules/
node baseline/test/modules/closeTo.js
```

The last command should fail with `x.closeTo is not a function`. Then run the patched tests from the same repository root.

```sh
node test/modules/closeTo.js
node test/test.js
node --input-type=module -e "import D from './decimal.mjs'; console.log(new D('1.00000001').closeTo(1, '1e-8'))"
```

Expect 25 focused assertions to pass and the module example to print `true`.

## What was verified

An isolated Deno run reproduced the missing method on both original builds. The 60 modules listed by the original runner passed 24,293 assertions per build. With the new module, all 24,318 assertions passed per build, including the 25 new checks. The modules ran in four batches per build with the project’s assertion helpers and an in-memory loader. Static checks passed for both TypeScript declarations. The Node commands above are reproduction instructions. Native Node and browser runs remain a follow-up.

[Michael Mclaughlin and the decimal.js contributors](https://github.com/MikeMcl/decimal.js/graphs/contributors) provide the original library under the [MIT license](https://github.com/MikeMcl/decimal.js/blob/1e47da9b59d55499a0338804a1bb5ae1e2597602/LICENCE.md). AI generated the patch, tests and lesson, reviewed the diff and automated publication. No human or upstream review of this patch has been recorded. No pull request was submitted.
