# Why does an invisible circle still register a hit?

2027-01-01 · 019 · TypeScript · PixiJS · Hit testing · Beginner

Imagine a plan editor that shrinks a circular marker by a fixed margin. A two-pixel marker with a three-pixel margin ends up with a radius of −1. PixiJS skips the circle when building the drawing. A tool that calls the circle’s outline test directly can still select it, leaving the operator wondering which marker will move.

## Try the same point three ways

With the PixiJS source available, try this in a TypeScript example at the repository root. The last argument to `strokeContains` sets the alignment. Omitting it centers the stroke on the outline.

```ts
import { Circle } from './src/maths/shapes/Circle';

const marker = new Circle(10, 20, -1);

marker.contains(10, 20);             // false in both versions
marker.strokeContains(10, 20, 4);    // true before, false after
marker.strokeContains(11, 20, 2, 0); // true before, false after
```

The [geometry builder](https://github.com/pixijs/pixijs/blob/faa85b9db4656c4cfcca7ad21a2d0049b18ff85b/src/scene/graphics/shared/buildCommands/buildCircle.ts) stops at a radius of zero or less. The [batch builder](https://github.com/pixijs/pixijs/blob/faa85b9db4656c4cfcca7ad21a2d0049b18ff85b/src/scene/graphics/shared/utils/buildContextBatches.ts) then skips that shape. The [original Circle class](https://github.com/pixijs/pixijs/blob/faa85b9db4656c4cfcca7ad21a2d0049b18ff85b/src/maths/shapes/Circle.ts) uses the same rule for the fill, but the stroke test only stopped at exactly zero.

A centered four-pixel stroke extends two pixels outward. Adding those two pixels to −1 produces an outer radius of **1**. Both the center and a point one pixel away can now pass the distance check. The fix checks the original radius before doing any stroke arithmetic.

```diff
- if (this.radius === 0) return false;
+ if (this.radius <= 0) return false;
```

Keep a positive control. A real circle with radius 5 and a centered stroke of width 10 should still include its center. Rejecting a zero **inner** radius would break that case.

## Reproduce the regression

Use a disposable environment with Git, Node.js 24, npm and a display for the project’s Jest/Electron runner. The commands below use a POSIX shell. Install the locked dependencies once. The first run applies only the [new test](https://github.com/BenIskander/pixijs/blob/60f951b0e1a5b78d26f6d556062c7182e565217d/src/maths/__tests__/Circle.test.ts) to the [original revision](https://github.com/pixijs/pixijs/commit/faa85b9db4656c4cfcca7ad21a2d0049b18ff85b). Expect one failure. The second run adds the [one-line fix](https://github.com/BenIskander/pixijs/commit/60f951b0e1a5b78d26f6d556062c7182e565217d).

```sh
git clone --single-branch --branch codex/2027-01-01-reject-negative-circle-radius https://github.com/BenIskander/pixijs.git pixi-circle
cd pixi-circle
fix=60f951b0e1a5b78d26f6d556062c7182e565217d
git switch --detach faa85b9db4656c4cfcca7ad21a2d0049b18ff85b
npm ci
git restore --source="$fix" -- src/maths/__tests__/Circle.test.ts
npm run test:unit -- --testPathPattern=Circle.test.ts
git restore --source="$fix" -- src/maths/shapes/Circle.ts
npm run test:unit -- --testPathPattern=Circle.test.ts
```

**Observed results.** The tests ran offline in isolated Deno with TypeScript annotations removed and a small adapter for the Jest assertions. The full Circle test file had one failure before the fix. The center returned `true` when the test expected `false`. Afterward all seven tests passed, including 59 assertions. A separate comparison used the geometry builder and checked 8 radii, 6 stroke widths, 5 alignments and 15 horizontal offsets. Mismatches fell from 356 of 3,600 to zero.

**Review scope.** The native Jest/Electron commands above are for reproduction and were not run here. The check covered shape methods and geometry generation. Type checking, lint, the wider suite and browser rendering remain open. The [event path](https://github.com/pixijs/pixijs/blob/faa85b9db4656c4cfcca7ad21a2d0049b18ff85b/src/scene/graphics/shared/GraphicsContext.ts) checks overall bounds first. Next, put a valid marker and a collapsed marker in one graphics object and check whether a pointer over the collapsed marker alone triggers a hit inside those bounds.

## Credits

[PixiJS](https://github.com/pixijs/pixijs) and its contributors. [MIT license](https://github.com/pixijs/pixijs/blob/faa85b9db4656c4cfcca7ad21a2d0049b18ff85b/LICENSE), copyright © 2013–2023 Mathew Groves and Chad Engler. The [independent fork](https://github.com/BenIskander/pixijs) retains the original notices. AI generated the change, regression test and lesson, then reviewed the diff and test results. Publication was automated. No human review or upstream submission is claimed.
