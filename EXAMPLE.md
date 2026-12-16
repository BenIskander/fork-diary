[← Fork Diary](README.md)

# Why does my app retry when I set retries to zero?

**Standalone example** · JavaScript · Default values · Beginner

You set `retries: 0` to make a request run just once. The application still retries three times. Before investigating the request handler, check how it reads the setting.

## The one-line fix

```diff
- const retries = options.retries || 3
+ const retries = options.retries ?? 3
```

The first expression uses the fallback whenever the left side is falsy. Zero is falsy, so the code discards a deliberate choice. The second expression uses the fallback only when the setting is `null` or `undefined`.

## Try it

With Node.js installed, run the [example](examples/retries.cjs) from the repository root.

```sh
node examples/retries.cjs
```

| Setting | Before | After | Expected |
| --- | ---: | ---: | ---: |
| Omitted | 3 | 3 | 3 |
| Zero | 3 | 0 | 0 |
| Two | 2 | 2 | 2 |
| Null | 3 | 3 | 3 |

The original passes three of four checks. The correction passes all four.

## Apply it to your code

Ask which values mean “missing.” If zero means “disable retries,” keep it. If your API rejects negative numbers or strings, validate those separately. The fallback operator alone cannot tell you whether an input is valid.

*Original teaching example prepared and tested with AI assistance. No outside project or fork is involved.*
