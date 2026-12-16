const assert = require('node:assert/strict')

const before = options => options.retries || 3
const after = options => options.retries ?? 3
const cases = [
  ['omitted', {}, 3],
  ['zero', { retries: 0 }, 0],
  ['two', { retries: 2 }, 2],
  ['null', { retries: null }, 3],
]

const failures = []
for (const [label, options, expected] of cases) {
  const oldValue = before(options)
  const newValue = after(options)
  console.log(label, { before: oldValue, after: newValue, expected })
  if (oldValue !== expected) failures.push(label)
  assert.equal(newValue, expected, label)
}
assert.deepEqual(failures, ['zero'])
console.log('Original passed 3/4. Correction passed 4/4.')
