---
id: DEC-0012
status: accepted
date: 2026-12-30
supersedes: null
invariants:
  - The presentation type Toast has a section in the documentation and a page in the playground; enforced by `pnpm evidence`.
  - The documentation shows the code of the toast as the playground has it; enforced by `pnpm evidence`.
review_by: 2027-12-30
enforce_owner: Andrii Bohdanov
---

# DEC-0012: a toast is a presentation, with its queue and its timer

## Context

DEC-0008 left toasts for a record of their own: they need a queue and a timer, and nobody waits for their answer. Several
share one place and leave by themselves, a screen reader has to hear them, and the focus stays where it is.

In a trial, everything that the package has to do for that was there already. So the question is only who owns the rest.

## Decision

The package gets no new code. A toast is one more presentation to copy (DEC-0007).

| Part                       | Who does it                                                                             |
|----------------------------|-----------------------------------------------------------------------------------------|
| Which toasts there are, and their order | The package: its stack, with `mode: 'detached'`                            |
| One place for all of them  | The package: one `<SurfaceHost>` without a model renders every open surface that it names |
| The answer, such as "Undo" | The package: the promise of `open()`                                                    |
| How many show at once      | The presentation: three, and the others wait until a place is free                      |
| The time, and what stops it | The presentation                                                                       |
| What a screen reader hears | The app: a live region around the `<SurfaceHost>`                                       |

- **The region is always in the page**, also in the HTML of the server. A screen reader reads out what comes into a region that
  it knows, and often misses a region that comes together with its text. Its role is `log`: polite, and it reads only the new
  message and not all of them again.
- **The text comes in when its turn does.** Until then the toast is open and its element is empty.
- **The time begins when the toast shows.** While the mouse or the focus is on the toast, while the tab is in the background and
  while a modal dialog is open, it does not run. After that the toast gets its whole time again.
- **It waits behind a modal dialog.** A native one makes the rest of the page inert, so nobody could hear a toast or reach
  its button. What happens inside a dialog has to be said there.
- **The end of the time has the reason `user`**, as every `dismiss` of a presentation. A toast with a button asks for nothing
  else than whether somebody took it: `status === 'resolved'`.
- **It never takes the focus.** When it closes while the focus is on its button, the focus goes back to the opener.

## Consequences

- An option for the time or a `useToasts()` in the package would be a promise about how long a message stays and how many there
  are. Those are choices of an app.
- A toast opens where the browser is. On the server `open()` answers with the reason `ssr`, as for every surface.
- `closeAll()` closes the toasts too. Whoever clears the page and then says something calls `open()` after it.
- A toast that waits counts as open: it is in the stack, and the hook `surface:open` has told the app of it.
- An error that the user has to deal with is no toast: it leaves by itself. It belongs beside its field or in an alert.
- With a library that does not make the page inert, such as `reka-ui`, the toast shows while its dialog is open.
- `test/playground/toast.playground.ts` covers the queue, the time, the region and the focus, in both playgrounds.
