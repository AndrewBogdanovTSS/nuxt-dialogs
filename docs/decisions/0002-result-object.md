---
id: DEC-0002
status: accepted
date: 2026-12-27
supersedes: null
invariants:
  - The result of `open()` is an object with a `status`, never a bare value; enforced by `pnpm evidence`.
review_by: 2027-12-27
enforce_owner: Andrii Bohdanov
---

# DEC-0002: `open()` returns a result object

## Context

A dialog ends in two ways: it resolves with a value, or it is dismissed - by the user, by a
navigation, by an error. If `open()` returned `T | { closedReason }`, then `if (await open())` would
treat a page navigation as consent, and the types would not object.

## Decision

```ts
type DialogResult<T> =
  | { status: 'resolved', value: T }
  | { status: 'dismissed', reason: DismissReason, error?: unknown }

type DismissReason = 'user' | 'close' | 'replaced' | 'navigation' | 'unmounted' | 'ssr' | 'error'
```

`value` cannot be read until `status` is checked. The reasons:

- `user`: the dialog or its presentation emitted `dismiss`;
- `close`: the app closed it, with `close()`, `closeTop()`, `closeAll()` or the model of its host;
- `replaced`: another dialog, or a second `open()` of the same one, took its place;
- `navigation`: the path changed;
- `unmounted`: its host, its anchor or the dialog that holds the anchor went away, or the error page of Nuxt
  took the place of the app;
- `ssr`: `open()` was called on the server;
- `error`: the component threw before it was shown, or failed to render after that, and `error` has what
  it threw. Any other later error, such as one in a click handler, goes to the app and leaves the dialog
  open. In development, an edit that breaks an open dialog or its presentation counts as such a failure.

## Consequences

- The result is always truthy, so `if (await open())` is still a mistake. Code that uses the answer
  does not compile without the check, but a dialog whose answer is only yes or no stays exposed.
  The README has to show the `status` check first.
- `test/stack.test.ts` and `test/runtime.test.ts` hold `open()` to this. The type tests in `test/types` hold
  the type of `value` to the component.
