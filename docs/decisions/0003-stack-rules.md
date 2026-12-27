---
id: DEC-0003
status: accepted
date: 2026-12-27
supersedes: null
invariants:
  - The dialog stack keeps the eight rules of this record, each with a unit test; enforced by `pnpm evidence`.
review_by: 2027-12-27
enforce_owner: Andrii Bohdanov
---

# DEC-0003: the rules of the dialog stack

## Context

All dialogs of an app share one stack, wherever they render. Each rule below is easy to break with
a change that looks harmless.

## Decision

1. Every `open()` settles exactly once: also when the component throws, on the server, and when the
   host unmounts.
2. An entry joins the stack in `open()`, not on render. A re-render never changes the order.
3. A dialog leaves the stack by identity, so a lower one can close first.
4. Any depth works: three nested dialogs close one by one from the top.
5. `closeTop()` with nothing open does nothing and fires no hook.
6. `closeAll()` works on a snapshot from the top down. A dialog opened in response stays open.
7. Two `open()` calls in one tick give two entries in call order.
8. `open()` before the host mounts waits and then shows.

The stack belongs to one Nuxt app and never to a module: on the server, requests share modules.

## Consequences

- The stack lives in code that renders nothing, so that a unit test can hold it to each rule.
- There is no code yet. Until those tests exist, `pnpm evidence` passes without checking this.
