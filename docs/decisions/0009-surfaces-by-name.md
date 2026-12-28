---
id: DEC-0009
status: accepted
date: 2026-12-28
supersedes: null
invariants:
  - A surface opens by its name with its own options, and the types of its props and of its answer are those of its component; enforced by `pnpm evidence`.
  - A name that nobody has registered is an error in the types and when it opens; enforced by `pnpm evidence`.
review_by: 2027-12-28
enforce_owner: Andrii Bohdanov
---

# DEC-0009: The names of surfaces are the exports of one file

## Context

Until now, whoever opened a surface had to import it or its component. Three things need a name instead:

- Code that cannot know the component: a message of a server, a plugin, or a Nuxt layer whose app has its own surface.
- Analytics. The listeners `onOpen` and `onClose` get a component, and a build takes away its name.
- Later, a surface that opens by its name in the URL (issue 46).

An app without Nuxt could write `{ rename, cart }[name].open()` itself. The listeners would still not know the name, and the types
of the package and those of the app would have nothing in common.

## Decision

The names are the exports of one file, and each export is what `defineSurface()` returned:

```ts
// app/surfaces.ts
export const rename = defineSurface(LazyRenameForm, { presentation: 'panel' })
```

- `useSurfaces().open('rename', props, options)` opens it. There is no new function: `open()` takes a name where it takes a
  component. The options of the call win over those of the surface, as before.
- `content.name` has the name in the stack, in `onOpen` and `onClose` and in the hooks of Nuxt, also when the surface was opened by
  `rename.open()` or by a `<SurfaceHost>`.
- `createHoverboard({ surfaces })` takes the exports. The Nuxt module gives it those of `app/surfaces.ts`, and declares their types.
- Each Nuxt layer can have such a file. For a name that two of them have, the one of the app or of the higher layer wins, as with
  components.
- On the server `open()` opens nothing, with the reason `ssr`, whatever the name is. A call there can come without its app, so it
  cannot tell a wrong name.

### What else was possible

**Names in `nuxt.config.ts`,** like the presentations: `surfaces: { rename: 'LazyRenameForm' }`. The options would stand there
without types, and an anchor or a function could not stand there at all. A page that uses `defineSurface()` for the same component
would have a second surface, which the hooks know by no name. With one file there is one way to define a surface, and an app
without Nuxt has the same file.

**An option `name`** of `defineSurface()`. It would give the listeners a name, but `open('rename')` needs a place where all of them
are, and the types too.

## Consequences

- The file is part of every page, so its components should be lazy. The package cannot see whether they are.
- A name is part of the app from then on: another export name changes the analytics and breaks who opens it. TypeScript finds the
  second one, and only inside of the app.
- With a name that is one of several, such as `'rename' | 'cart'`, TypeScript takes props that fit one of them. An app that
  gets the name from a server has to check the props itself.
- Without Nuxt, `surfaces.ts` cannot stand next to a `surfaces.d.ts`: TypeScript ignores the second one then. The README of
  0.1.0 used that name for the types of the presentations, and now it says `hoverboard.d.ts`.
- In development, Nuxt starts again when such a file comes or goes.
- To close a surface by its name, an app looks for it in `stack`. A function for that can come when somebody needs it.
