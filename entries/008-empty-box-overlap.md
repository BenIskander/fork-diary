# 008 · Why does an empty rectangle still overlap a floor plan?

2026-12-24 · JavaScript · Three.js · 2D geometry · Beginner

Imagine a floor-plan editor that draws the usable part of a storage bay after a planner sets a margin. The editor highlights bays whose usable area touches a selection. A bay two units wide loses all its usable space when the planner reserves two units on each side. Why is it still highlighted?

## Follow the edges

In [Three.js](https://github.com/mrdoob/three.js), `Box2` represents a rectangle with two corner vectors. A negative argument to [`expandByScalar`](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/src/math/Box2.js#L212-L225) moves every edge inward. Start with a selection that covers the original bay.

```js
import { Box2 } from './src/math/Box2.js';
import { Vector2 } from './src/math/Vector2.js';

const bay = new Box2(new Vector2(0, 0), new Vector2(2, 6));
for (const margin of [1, 2]) {
  const usable = bay.clone().expandByScalar(-margin);
  console.log(margin, usable.isEmpty(), bay.intersectsBox(usable));
}
```

| Margin | Remaining x bounds | Remaining y bounds | Empty? | Original overlap | Fixed overlap |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 to 1 | 1 to 5 | No | Yes | Yes |
| 2 | 2 to 0 | 2 to 4 | Yes | Yes | No |

At one unit, the edges meet. A line of points remains. At two units, the edges cross. No x coordinate can be at least 2 and at most 0. [`isEmpty()`](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/src/math/Box2.js#L139-L151) already recognizes this distinction.

## Where the checks disagree

The [original overlap test](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/src/math/Box2.js#L279-L286) compares each edge with the opposite edge of the other box. Here is the x check alone.

**Before**

```js
box.max.x >= this.min.x && box.min.x <= this.max.x
```

With the bay as `this`, the comparisons become `0 >= 0` and `2 <= 2`. Both pass. Neither asks whether the inner edges are in order.

**After**

```js
Math.max(this.min.x, box.min.x) <= Math.min(this.max.x, box.max.x)
```

The [fix](https://github.com/BenIskander/three.js/commit/3502b751173a0b3d82d79104043ac5f4b6f80502) compares the leftmost and rightmost possible coordinates of the overlap. Now the test is `2 <= 0`, which fails. The same rule applies on y. Equality still counts as contact, and neither input changes.

## Reproduce the result

Use Git and a current Node.js installation in a disposable environment. The example imports the source directly and needs no packages or renderer. Get the [fork](https://github.com/BenIskander/three.js) and keep the [regression test](https://github.com/BenIskander/three.js/blob/3502b751173a0b3d82d79104043ac5f4b6f80502/test/unit/src/math/Box2.tests.js#L293-L304) in place while switching just the implementation.

```sh
git clone --depth 2 --single-branch --branch codex/2026-12-24-empty-box-overlap https://github.com/BenIskander/three.js.git
cd three.js
git switch --detach 3502b751173a0b3d82d79104043ac5f4b6f80502
git restore --source=6f694ad364203de760f9bfe917970625eb2267ac -- src/math/Box2.js
```

Save the example above as `bay.mjs` in the checkout root. Run it first against the pinned upstream file, then against the fix.

```sh
node bay.mjs
git restore --source=HEAD -- src/math/Box2.js
node bay.mjs
```

The second row changes from `2 true true` to `2 true false`. The first stays `1 false true`. For the browser unit tests, use `npm ci` to install the locked development dependencies, then run `npm run test-unit` at each step. Puppeteer launches the browser and the test page loads QUnit.

## What was checked

An isolated, offline Deno run used the Box2 test file with a small adapter for QUnit’s synchronous calls. Before the fix, two assertions failed, one for each order of the boxes. Afterward, all 25 tests and 122 assertions passed.

A second check used every combination of four bounds drawn from −1, 0 and 1, plus the default empty box. For each of the 6,724 ordered pairs, it checked whether any of the nine grid points belonged to both boxes. With integer edges on this grid, every nonempty intersection includes a grid point. Disagreements fell from 620 to zero. The result also matched `!a.clone().intersect(b).isEmpty()` for every pair.

**Keep the case where edges meet alongside the case where they cross.** A strict inequality would lose the first case. If the editor requires positive floor area, check width and height separately. The next check is a browser selection that moves across both thresholds. Native Node execution, the browser suite, lint and performance remain unverified. This change covers only Box2.

## Credits and review

[Three.js source at the baseline](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/src/math/Box2.js) · [MIT license](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/LICENSE) · Copyright © 2010–2026 three.js authors.

OpenAI Codex generated the patch, test and lesson, reviewed the diff and published automatically. This is an independent fork with no human review or upstream submission.
