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
| `vue-hoverboard`      | Any Vue app. It was `nuxt-dialogs/runtime`                       |
| `vue-hoverboard/nuxt` | The Nuxt module: `modules: ['vue-hoverboard/nuxt']`              |

`@nuxt/kit` is an optional peer dependency, as in `reka-ui`. A Vue app does not install it, and the package
brings no dependency along.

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

- The automatic host comes right after `app.mount()`, so the page still matches the HTML of the server. Vue does not
  tell a plugin about the mount, so the call wraps that function.
- The navigation that brings the first page closes nothing. Without `router`, no navigation does.
- A navigation begins with the guard of this call. When a guard of the app opens a surface, it has to come after
  the call, or the surface closes with the navigation. An app whose guard has to come first calls
  `beginNavigation(to, from)` at the start of it.
- When `<Suspense>` keeps the old page until the next one is there, only the app knows. It calls
  `setLeaving(true)` on `pending` and `setLeaving(false)` on `resolve`, so that a `<SurfaceHost>` on the old page
  leaves its model alone (DEC-0006).

The Nuxt module uses the same call. Nuxt runs the middleware of the app before any other guard, and it keeps the old
page while the next one loads. So the module calls those two functions itself, and `dismissAll()` for the error page.

What only Nuxt can give stays in the module: auto-imports, components by name, so that a layer overrides them,
the types of the names from the config, the hooks, and closing for the error page. A Vue app gives the
components themselves, and declares the names for its types, as `test/fixtures/vue/src/app.ts` does.

### Warnings for developers

The package warns when it can tell a mistake that would show nothing at all. Each warning stands behind
`process.env.NODE_ENV !== 'production'`, as in Vue, so the build of an app leaves it out. That needs a build tool that
knows this name. The step `size` fails when a warning is in the code for users.

### What belongs here

- Here: opening, closing, the order, the result, loading, the server and the navigation of any surface.
- Not here: positions, the keys of menus and lists, effects and opening on hover. The name is about floating
  above the page, not about the mouse.
- Later, with a record of its own: a toast. It needs a queue and a timer, and it does not wait for an answer.

## Consequences

- The code, the tests, the playground and the records 0002 to 0007 have the new names since issue 81. Older
  commits, issues and pull requests keep the old ones, and the table above translates them.
- The private packages of the tests and of the playground still begin with `nuxt-dialogs-`. The scripts of two
  evidence steps name them, so the step `steps` turns red when they change. That is a pull request of its own.
- With one package, a Nuxt app without `@nuxt/kit` of its own depends on how its package manager arranges the
  modules. In a trial on 2026-12-27 such an app built with npm and with pnpm, both with their default settings.
  Issue 41 has to install the packed package into a Nuxt app and into a Vue app before the release.
- The name does not say what the package does. The README, the description on npm and the logo need the line
  "Every surface above your page, for Vue and Nuxt".
- The repository has the new name since 2026-12-27, and GitHub leads the old address to it, except for
  a direct link to an issue. That ends when somebody makes a repository with the old name. `package.json` has the
  new address, because npm checks it when it publishes with provenance.
- `vue-hoverboard` was free on npm on 2026-12-27. Nobody has looked for trademarks yet.
- `test/package.test.ts` holds the package to its two entries, the first one to `vue` alone, and `@nuxt/kit` to
  an optional peer. `test/browser/router.browser.ts` holds the call to this with Vue Router, and `test/vue` does
  so in a whole app without Nuxt: its types, its server and Chromium.
