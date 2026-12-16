[Fork Diary](README.md#journal) / Configuration

# When zero turns into three retries

A nightly export sends a file to another system. You want a failed transfer to wait for review, so you set `retries: 0`. The application still schedules three more attempts.

Before tracing the network call, inspect the value that reaches the retry loop.

```js
const options = { retries: 0 }
const retries = options.retries || 3
```

The operator `||` uses its right side when the left side is falsy. Zero is falsy. By the time the loop reads the setting, the caller's choice has disappeared.

## Define when a default applies

Suppose the contract says that an omitted value or `null` should select three retries. Zero disables retries. In JavaScript, nullish coalescing expresses that rule directly.

```diff
- const retries = options.retries || 3
+ const retries = options.retries ?? 3
```

## Run the four cases

Install a current version of Node.js. From the repository root run the [standalone script](examples/retries.cjs). It calls both expressions with the same inputs and uses Node's built-in assertions to verify the results.

```sh
node examples/retries.cjs
```

| Input | Original | Corrected | Required |
| --- | ---: | ---: | ---: |
| Omitted | 3 | 3 | 3 |
| **0** | **3** | **0** | **0** |
| 2 | 2 | 2 | 2 |
| null | 3 | 3 | 3 |

Three checks passed before the change. All four passed afterward.

## Keep the boundary case

Write down which values mean “absent” before choosing a default. Keep at least one valid falsy value in the test table. If a queue accepts only nonnegative integers, add separate checks for negative numbers, fractions and strings. The expression alone accepts all three.

This original AI-assisted teaching example tests value selection only. It sends no files and exercises no queue. It is separate from the numbered fork series. No third-party source or dependencies are included. No reuse license has been specified.
