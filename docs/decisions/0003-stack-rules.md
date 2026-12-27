---
id: DEC-0003
status: accepted
date: 2026-12-27
supersedes: null
invariants:
  - The dialog stack keeps the nine rules of this record, each with a unit test; enforced by `pnpm evidence`.
review_by: 2027-12-27
enforce_owner: Andrii Bohdanov
---

# DEC-0003: the rules of the dialog stack

## Context

All dialogs of an app share one stack, wherever they render. Each rule below is easy to break with
a change that looks harmless.

Some dialogs do not block the page, such as a promo banner or a tooltip. On top of the stack, a banner
would be closed in place of the modal below it, and the modal would release its focus trap. Rule 9 is
for them.

## Decision

The option `mode` says how a dialog joins:

- `stack`, the default: on top of the others.
- `replace`: the top dialog is dismissed first, with the reason `replaced`. When the top dialog holds
  the anchor of the new one, nothing is dismissed (DEC-0005).
- `detached`: outside the order, see rule 9.

The rules:

1. Every `open()` settles exactly once: also when the component throws, on the server, and when the
   host unmounts.
2. An entry joins the stack when the dialog opens, by `open()` or by the model of its host (DEC-0006),
   not on render. A re-render never changes the order.
3. A dialog leaves the stack by identity, so a lower one can close first.
4. Any depth works: three nested dialogs close one by one from the top.
5. `closeTop()` with nothing open does nothing and fires no hook.
6. `closeAll()` works on a snapshot from the top down. A dialog opened in response stays open.
7. Two `open()` calls in one tick give two entries in call order. When the dialog has one instance
   (DEC-0006), the second dismisses the first.
8. `open()` before the host mounts waits and then shows.
9. A dialog with the mode `detached` stays outside the order: `closeTop()`, `replace`, and the `isTop`
   and `isActive` (DEC-0007) of other dialogs do not see it. Its own are false. `closeAll()` closes it
   after the stack. Navigation and a lost anchor close it like any other dialog.

The stack belongs to one Nuxt app and never to a module: on the server, requests share modules. A call in
a component reaches the app of that component. A call outside of one, such as in an event handler,
reaches the app that was installed last in the browser page. On the server it opens nothing:
only a `<DialogHost>` does that there (DEC-0006).

## Consequences

- The stack lives in code that renders nothing, so that a unit test can hold it to each rule.
- `level` is one above the highest open dialog, detached ones too, and stays the same until the dialog
  closes. So a tooltip shows above its modal, and a modal that opens later shows above a banner.
- A detached dialog is the app's choice and never a default, also not for a dialog with an anchor.
- The Nuxt hooks `dialogs:open` and `dialogs:close` tell the app of every dialog once, detached ones too, and
  never on the server. An error in a listener goes to the app, and the stack goes on.
- `test/stack.test.ts` covers the modes and the nine rules. The second half of rule 7 is in
  `test/browser/keep-mounted.browser.ts`. The evidence step `coverage` fails when a line or a branch of
  the stack has no test there.
