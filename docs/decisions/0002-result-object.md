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
```

`value` cannot be read until `status` is checked.

## Consequences

- The result is always truthy, so `if (await open())` is still a mistake. Code that uses the answer
  does not compile without the check, but a dialog whose answer is only yes or no stays exposed.
  The README has to show the `status` check first.
- There is no code yet. Until the tests for `open()` exist, `pnpm evidence` passes without checking
  this.
