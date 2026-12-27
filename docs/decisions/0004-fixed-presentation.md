---
id: DEC-0004
status: accepted
date: 2026-12-27
supersedes: null
invariants:
  - An open dialog never changes its presentation; enforced by `pnpm evidence`.
review_by: 2027-12-27
enforce_owner: Andrii Bohdanov
---

# DEC-0004: the presentation is fixed while a dialog is open

## Context

The same content can show as a modal on a wide screen and as a panel on a narrow one. The two are
different components, so a switch between them remounts the content and loses what the user typed.

## Decision

The presentation is chosen by the screen width at the moment the dialog opens. It stays until the
dialog closes, also when the window is resized or the device is turned.

## Consequences

- A dialog opened before a resize can look out of place until it closes. That is the lesser harm.
- There is no code yet. Until the tests for this exist, `pnpm evidence` passes without checking it.
