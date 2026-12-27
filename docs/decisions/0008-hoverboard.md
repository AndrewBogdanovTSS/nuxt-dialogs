---
id: DEC-0008
status: accepted
date: 2026-12-27
supersedes: null
invariants:
  - The entry `vue-hoverboard` imports nothing but `vue`, so an app without Nuxt needs nothing from Nuxt; enforced by `pnpm evidence`.
  - Everything that needs Nuxt is behind the entry `vue-hoverboard/nuxt`; enforced by `pnpm evidence`.
review_by: 2027-12-27
enforce_owner: Andrii Bohdanov
---

# DEC-0008: `vue-hoverboard`, for every surface above the page, with Nuxt as an option

## Context

The package began as dialogs for Nuxt. Two things are different now:

- It opens more than dialogs. A promo banner, a mega menu and a tooltip share its stack, and none of them is a
  dialog (DEC-0007). `defineDialog(Tooltip)` says something wrong.
- It hardly needs Nuxt. The module has 147 of its 1445 lines, and all the others import only `vue`. In a trial, a
  plain Vue app with Vue Router opened a dialog, got the answer and closed the dialog on navigation.

Nothing is released, so nobody has to change an app. After the documentation and the first release a new
name costs much more.

## Decision

One package, `vue-hoverboard`, opens and closes every surface above the page: modals, panels, banners, menus,
tooltips. It works in any Vue 3 app. Nuxt is an option.

### Words

- A **surface** is anything that an app shows above its page, opens and closes. It has a component, a place in
  the stack and a result.
- A **presentation** is the component around it, as before. It owns the element, the role and the focus.
- A **dialog** is a surface with the role `dialog` or `alertdialog`, and nothing else. The word stays where it
  is about that role or the element `<dialog>`.

### Entries

| Entry                 | For                                                              |
|-----------------------|------------------------------------------------------------------|
| `vue-hoverboard`      | Any Vue app. What `nuxt-dialogs/runtime` is today                |
| `vue-hoverboard/nuxt` | The Nuxt module: `modules: ['vue-hoverboard/nuxt']`              |

`@nuxt/kit` becomes an optional peer dependency, as in `reka-ui`. A Vue app does not install it.

### Names

| Before                                         | After                                               |
|------------------------------------------------|-----------------------------------------------------|
| `defineDialog()`                               | `defineSurface()`                                   |
| `useDialogs()`                                 | `useSurfaces()`                                     |
| `useDialogContext()`                           | `useSurfaceContext()`                               |
| `<DialogHost :dialog="cart">`                  | `<SurfaceHost :surface="cart">`                     |
| `createDialogs()`, `mountDialogs()` and the functions for the router | `createHoverboard({ router })` |
| `dialogs` in `nuxt.config.ts`                  | `hoverboard`                                        |
| Hooks `dialogs:open`, `dialogs:close`          | `surface:open`, `surface:close`                     |
| Classes `dialog-enter-active` and the others   | `surface-enter-active` and the others               |
| Types `DialogOptions`, `DialogResult` and the others | `SurfaceOptions`, `SurfaceResult` and the others |

The options, `open()`, `close()`, `closeTop()`, `closeAll()`, the result and its reasons keep their names.

### An app without Nuxt

One call does what the module does: it gives the app its stack, mounts the automatic host and follows the router.

```ts
app.use(router).use(createHoverboard({ router, presentations: { modal: AppModal }, breakpoints: { lg: 1024 } }))
```

What only Nuxt can give stays in the module: auto-imports, components by name, so that a layer overrides them,
the types of the names from the config, the hooks, and closing for the error page. A Vue app gives the
components themselves, and declares the names for its types.

### What belongs here

- Here: opening, closing, the order, the result, loading, the server and the navigation of any surface.
- Not here: positions, the keys of menus and lists, effects and opening on hover. The name is about floating
  above the page, not about the mouse.
- Later, with a record of its own: a toast. It needs a queue and a timer, and it does not wait for an answer.

## Consequences

- The records 0002 to 0007 keep their old names until the rename, and the table above translates them. The pull
  request that renames the code changes them too.
- The rename touches every file, so it is one pull request with nothing else in it. Open branches go first.
- The step `steps` turns red when the private packages of the tests get new names, because the scripts of two
  steps name them. The owner decides on that pull request.
- With one package, a Nuxt app without `@nuxt/kit` of its own depends on how its package manager arranges the
  modules. Issue 41 has to install the packed package into a Nuxt app and into a Vue app before the release.
- The name does not say what the package does. The README, the description on npm and the logo need the line
  "Every surface above your page, for Vue and Nuxt".
- The owner renames the repository. That has to happen before the first release: npm checks the address of the
  repository when it publishes with provenance.
- `vue-hoverboard` was free on npm on 2026-12-27. Nobody has looked for trademarks yet.
- There is no code for this yet. `test/package.test.ts` already holds the runtime to `vue` alone.
