---
id: DEC-0007
status: accepted
date: 2026-12-27
supersedes: null
invariants:
  - The package renders no element of its own, except an empty one in the place of content that is still loading and has a size; it sets no role and never moves focus; enforced by `pnpm evidence`.
  - A window comes into the page with its content, unless the surface asks for `whileLoading`; enforced by `pnpm evidence`.
  - A surface without a `<SurfaceHost>` of its own, whose anchor is inside another surface, renders inside that surface and leaves it active; enforced by `pnpm evidence`.
  - Every presentation type of this record has a section in the documentation and a page in the playground; enforced by `pnpm evidence`.
review_by: 2027-12-27
enforce_owner: Andrii Bohdanov
---

# DEC-0007: the presentation owns the element, the role and the focus

## Context

The package opens a modal, a tooltip and a mega menu in the same way, but they are not the same thing
on the page. The native `<dialog>` has the role `dialog`, and only `alertdialog` may replace it, so it
is wrong for a tooltip, a menu or a banner. They also treat focus in different ways.

A presentation cannot get the focus right on its own. It does not know which surfaces are open above
it, that it is closed but kept in the page, or where the focus was before.

## Decision

The package renders no element of its own, sets no role and never moves focus. The presentation does,
and the package tells it what it needs. The only style that the package sets is the `display: none` of
a closed surface, such as a kept one (DEC-0006). There is one exception, for a surface that asks for it: an
empty element that holds the size of content that is still loading.

### What the package gives

The presentation calls `useSurfaceContext()`, and so can any component inside the surface. Nothing comes as
a prop: a prop that the presentation does not declare would end up on its root element, and `open` on a
`<dialog>` shows it.

| Name       | Meaning                                                                                                       |
|------------|---------------------------------------------------------------------------------------------------------------|
| `open`     | False for a closed surface that is kept in the page, and from the start of the leave transition                |
| `isActive` | False while a surface of the stack is open above and is not inside this one. Detached surfaces do not count (DEC-0003), nor does one that the user cannot see yet. `isTop` is only about the order of closing |
| `opener`   | The element that had the focus when the surface opened, or the button or link that was clicked last when the browser gave that no focus. When it belongs to a surface that is no longer open, such as a replaced one or one below that closed first, the opener of that surface. Null when there is none or it is gone |
| `anchor`   | The element from DEC-0005                                                                                     |
| `level`    | The number for the z-index                                                                                    |
| `isLoading` | The content is not there yet. A presentation sees it only with `whileLoading` |
| `presentation` | Its name, or null when nothing stands around the surface (DEC-0004) |
| `resolve`, `dismiss` | For a component deep inside. The surface itself and the presentation can emit these events |

Outside of a surface `useSurfaceContext()` throws. That stays the default: a component that needs its surface and stands
in the wrong place shows it at once, and not when somebody clicks its button. With `{ optional: true }` it gives `undefined`
there, and the type says so. That is for a component that belongs in a page too, such as a form, or a layout with a title and
a close button: it needs no second component around it, and its stories and unit tests need no host.

A surface whose anchor is inside another surface renders inside that surface, unless it has a
`<SurfaceHost>` of its own. So a menu in a modal is within the reach of the modal's focus trap, and a
native modal `<dialog>` does not make it inert. It comes after the content in the slot of the presentation,
or at the end of the root element when there is no presentation.

The package puts a `<Transition name="surface">` around the presentation, or around the surface itself when
it has none. So the classes `surface-enter-active`, `surface-leave-active` and the others go to its root,
and that has to be one element. The surface stays mounted, with its props and its state, until the leave
transition has ended. With another root, such as a `<Teleport>`, it goes away as soon as it closes.

### While the content loads

The code of a lazy component takes time, and so does the data of an async `setup`, that one at each opening.
The option `whileLoading` says what the user sees until then:

```ts
defineSurface(LazyAddressForm)                                                       // `hide`: nothing, then the whole surface
defineSurface(LazyAddressForm, { whileLoading: 'show' })                             // the window, which draws a skeleton itself
defineSurface(LazyAddressForm, { whileLoading: { minWidth: 480, minHeight: 300 } })  // the window, with the place of the content held
defineSurface(LazyAddressForm, { whileLoading: 'md' })                               // the same, with a size from the config

// nuxt.config.ts: one name, and a size of its own in each presentation
hoverboard: {
  sizes: {
    modal: { sm: { minWidth: 320 }, md: { minWidth: 480, minHeight: 300 } },
    panel: { sm: { minWidth: 280 }, md: { minWidth: 360, minHeight: '100vh' } }
  }
}
```

- By default the window waits for its content. It comes in at its full size and does not jump.
- `isLoading` of the surface is true while it is open and its content is not there, so that a button can
  show it. The surface is in the stack all that time, so `closeTop()` closes it.
- A size is for the content and not for the window, so that the paddings of any presentation fit. It is a
  minimum: content that is bigger still changes the window.
- The name of a size means the one of the presentation that the surface opens in. With names by breakpoint
  (DEC-0004), `md` is the one of the panel on a phone and the one of the modal on a wide screen.
- A name that no presentation has is a type error. When a presentation that the surface can open in does not
  have it, `open()` throws before anything changes, at every width. Sizes for a presentation that nobody has
  registered stop the build.
- Without a presentation there is no window, so the surface always waits.
- The code of the presentation and that of the content load at the same time.

### What a modal presentation does

1. On opening it moves the focus inside. With `whileLoading` the content can be missing then, and the focus
   is on the window itself.
2. It holds the focus while `open` and `isActive` are both true.
3. On closing it returns the focus to `opener`, but only when the focus is still inside. On `body` it counts as
   inside: the page behind a modal cannot have it.

### The types

| Type            | Example                  | Element and role                               | Focus                              |
|-----------------|--------------------------|------------------------------------------------|------------------------------------|
| Adaptive        | The default: any form    | `<dialog>` with `showModal()`                  | Held                               |
| Modal           | Address form             | `<dialog>` with `showModal()`                  | Held                               |
| Alert           | Delete confirmation      | The same, with the role `alertdialog`          | Held, starts at the safe answer    |
| Panel           | Filters on a phone       | `<dialog>` with `showModal()`                  | Held                               |
| Side panel      | Help beside the page     | `<dialog>` with `show()`                       | Moves in, can leave                |
| Banner          | Promo                    | `<aside>` or `<section>` with a label          | Stays on the page                  |
| Toast           | "Saved", with "Undo"     | `<div>` in a region with the role `log`        | Stays on the page                  |
| Popover dialog  | Mini-cart, quick shop    | `<dialog popover>`                             | Moves in, can leave                |
| Mega menu       | Shop navigation          | `<nav>`, its button has `aria-expanded`        | Stays on the button                |
| Tooltip         | Hint for an icon         | Role `tooltip`, trigger has `aria-describedby` | Stays on the trigger               |
| None            | `presentation: false`, a surface with its own window | Whatever the component renders | The component does all of the above |

The package does not ship these. Each one is a component to copy: documented with its element, role,
focus and keys, and shown in the playground. A new type comes with both.

## Consequences

- A focus trap switched on when the component mounts is a mistake: a kept surface is mounted while it is
  closed. The trap follows `open` and `isActive`.
- Safari gives no focus to a button that is clicked. So the package listens to `mousedown` in the whole page and
  remembers the button or the link. It never gives it the focus itself. A surface that no click has opened gets the
  last clicked button too, when nothing has the focus: that is where the focus would be in the other browsers.
- A surface that is open in the first HTML has no opener. A native `<dialog open>` from the server is not
  modal: the presentation closes it and calls `showModal()` after hydration.
- A surface rendered inside another one can be cut off by its `overflow`. The top layer, which
  `popover` uses, avoids that.
- Scroll lock belongs to the presentation too.
- Hot reload works on an open surface. A new template shows at once and keeps what was typed. A new script
  of the surface or of its presentation starts that component again: the surface stays open and can answer,
  but what was typed is gone. A new script of the page with its `<SurfaceHost>` closes it with `unmounted`.
- With `mode: 'replace'` the old surface leaves at once, so the page is bare until the content of the new one
  is there. Steps of one form should show their window, or load their code before.
- The focus stays on the page until the window comes in, and the user can still use the page. A button that
  must not open two surfaces has to look at `isLoading`.
- `test/browser/hot-reload.browser.ts` and the step `playground` cover hot reload, the second one with a real
  development server.
- `test/browser/loading.browser.ts` holds the size of a window from its first frame on, and `test/nuxt` does
  the same in a real app with a slow connection.
- The tests in `test/browser` cover the transition and what the package gives, in Chromium. Two
  presentations that hold the focus, one with a native `<dialog>` and one with `reka-ui`, pass the same
  tests there. Both leave it to the browser or to the library which of several modals holds the focus, so
  only a trap of your own needs `isActive`.
