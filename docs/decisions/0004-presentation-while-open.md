---
id: DEC-0004
status: accepted
date: 2026-12-27
supersedes: null
invariants:
  - A resize never remounts an open surface and never swaps its presentation component; enforced by `pnpm evidence`.
review_by: 2027-12-27
enforce_owner: Andrii Bohdanov
---

# DEC-0004: one presentation for every width, or a separate one for each

## Context

The same content can look different on a wide and on a narrow screen. Apps get there in two ways:

- **One component.** Only the look differs, and CSS changes it.
- **Independent components**, such as a modal and a panel that differ in structure or behaviour. A
  switch between them remounts the content and loses what the user typed.

Each way fits some surfaces, so the package supports both.

## Decision

One component is the default. The form of the `presentation` option chooses the strategy, for each
surface on its own:

```ts
// One component. Its CSS changes the look, also while the surface is open.
// The same as { presentation: 'adaptive' }.
defineSurface(AddressForm)

// Independent components. The screen width at the moment of opening chooses one.
defineSurface(AddressForm, { presentation: { base: 'panel', lg: 'modal' } })
```

- With one name, the package never looks at the screen width.
- `base` is for every width below the first breakpoint that a surface names. The widest one that fits wins,
  and `false` can stand at any of them.
- The app gives the name `adaptive` a component, as it does for any other name. Without one, the
  surface renders with nothing around it, and its own CSS does the work. Any other name without a
  component is a type error, and an error that `open()` throws before anything changes. When the module
  is given a component that does not exist, the build stops.
- `presentation: false` renders a surface with nothing around it, also when `adaptive` has a component.
- With names by breakpoint, the choice stays until the surface closes, also when the window is
  resized or the device is turned.

## Consequences

- With one component, a resize changes the look at once and loses nothing. As the default, it keeps
  the limit below away from everyone who did not ask for independent components.
- With independent components, a surface opened before a resize can look out of place until it
  closes. That is the lesser harm.
- `presentationProps` and the presentation name that the content sees do not follow the width. With
  one component, everything that depends on the width belongs in CSS. Behaviour that depends on it,
  such as a focus trap on narrow screens only, needs independent components.
- The `breakpoints` of the module serve only independent components. An app that uses both
  strategies has to keep them equal to the breakpoints of its CSS.
- Presentations and surfaces are components with a name, so a layer overrides them as it overrides any
  component. `test/nuxt/layers.nuxt.ts` shows both, in an app that knows this package only through a layer.
- `test/browser/presentation.browser.ts` covers this in Chromium, and `test/nuxt` covers the options of the
  module, their types and a resize in a real app.
