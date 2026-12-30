---
id: DEC-0013
status: accepted
date: 2026-12-30
supersedes: null
invariants:
  - The tab shows the open surfaces and the results of those that have closed, and follows the app; enforced by `pnpm evidence`.
  - A built app has nothing of the tab; enforced by `pnpm evidence`.
review_by: 2027-12-30
enforce_owner: Andrii Bohdanov
---

# DEC-0013: the Nuxt module brings a tab for DevTools, in development only

## Context

The stack is not to be seen: a detached surface, a tooltip that did not close or the reason of a result needs a
`console.log`. The hooks tell it all, but only from the moment on when somebody writes them.

## Decision

The module adds the tab "Surfaces" to Nuxt DevTools. It shows the open surfaces from the top, and the last 50 results.

- **No option and no export.** The tab is there when the app has DevTools, and `devtools: false` takes it away with them.
- **No dependency.** Nuxt DevTools ask for tabs with the hook `devtools:customTabs`, and give the frame of a tab the app as
  `__NUXT_DEVTOOLS__`. The tab is one page without a framework.
- **It only shows.** It has no button that closes a surface: the result would have a reason that no user caused.
- **What the app gave is text there,** never HTML, and at most 1000 characters of it.
- **Nuxt only.** An app without Nuxt has no place for a tab without a dependency on `@vue/devtools-api`. It has `onOpen`,
  `onClose` and `useSurfaces().stack`.

## Consequences

- The app keeps the results in `nuxtApp._hoverboard`. That is for the tab, no app should read it, and it can change any time.
- A lazy component has its name only when its code is there. Until then the tab says that it has none, unless the surface has
  [a name of the app](0009-surfaces-by-name.md).
- The name `__NUXT_DEVTOOLS__` belongs to DevTools. When they change it, the tab stays empty, and nothing else breaks. On
  2026-12-30 it was so in `@nuxt/devtools` 4.4.0.
- `test/nuxt/dev.nuxt.ts` gives the page the app as DevTools do. The repository does not install them, and they open only after
  somebody has allowed the browser in the terminal, so no test goes through their own window.
