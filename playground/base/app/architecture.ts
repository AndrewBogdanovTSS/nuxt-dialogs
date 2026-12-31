/** What the pages about the architecture draw. */

/** Whose part something is. */
export type Owner = 'package' | 'vue' | 'app'

/** Something that stands around a component. */
export interface Wrapper {
  name: string
  owner: Owner
  what: string
  /** What stands next to the part inside of it. */
  beside?: Wrapper
}

interface SourceFile {
  /** In `src/`. */
  file: string
  what: string
  /** The files that it needs while it runs. */
  uses: readonly string[]
}

/** Every file of the package. `test/architecture.test.ts` compares them with `src/`. */
export const groups: Record<string, readonly SourceFile[]> = {
  'What an app imports': [
    {
      file: 'index.ts',
      what: 'The entry for any Vue app. It keeps nothing itself: each call looks for the surfaces of its app.',
      uses: ['core/app.ts', 'core/context.ts', 'core/definition.ts', 'core/hoverboard.ts', 'core/loading.ts', 'core/navigation.ts', 'core/surface-host.ts']
    },
    { file: 'nuxt.ts', what: 'The Nuxt module. It writes a plugin for the app, and that one calls the entry above.', uses: ['devtools.ts'] },
    { file: 'devtools.ts', what: 'The tab in Nuxt DevTools, in development only.', uses: [] },
    { file: 'eslint.ts', what: 'A rule for ESLint. It stands alone.', uses: [] },
    { file: 'core/types.ts', what: 'The types that an app sees. Nothing of it is in the built app.', uses: [] }
  ],
  'What starts it': [
    {
      file: 'core/hoverboard.ts',
      what: 'The plugin for Vue. It gives the app its surfaces, mounts the automatic host and follows the router.',
      uses: ['core/app.ts', 'core/back.ts', 'core/navigation.ts', 'core/surface-host.ts']
    },
    {
      file: 'core/app.ts',
      what: 'The surfaces of one app. Here open() reads the options, the focus and the anchor before anything changes.',
      uses: ['core/anchor.ts', 'core/definition.ts', 'core/loading.ts', 'core/opener.ts', 'core/places.ts', 'core/presentation.ts', 'core/roots.ts', 'core/stack.ts']
    }
  ],
  'What it knows': [
    { file: 'core/stack.ts', what: 'What is open, in which order, and how each surface ends. It renders nothing and imports no other file.', uses: [] },
    { file: 'core/places.ts', what: 'Which host renders which surface.', uses: [] },
    { file: 'core/definition.ts', what: 'What defineSurface() was given.', uses: [] },
    { file: 'core/presentation.ts', what: 'Which window stands around a surface, by its name and by the width of the screen.', uses: [] },
    { file: 'core/loading.ts', what: 'Whether the content is there yet, and which size the window has until then.', uses: [] }
  ],
  'What it reads from the page': [
    { file: 'core/anchor.ts', what: 'The element that a surface stands at. The surface closes when that leaves the page.', uses: [] },
    { file: 'core/opener.ts', what: 'Where the focus was before. The window gives it back, not the package.', uses: ['core/roots.ts'] },
    { file: 'core/roots.ts', what: 'Which surface an element belongs to.', uses: [] }
  ],
  'What renders': [
    {
      file: 'core/surface-host.ts',
      what: 'The two hosts: <SurfaceHost> at a place in the page, and the automatic one for all other surfaces.',
      uses: ['core/app.ts', 'core/definition.ts', 'core/host.ts', 'core/presentation.ts']
    },
    {
      file: 'core/host.ts',
      what: 'The wrappers around a component: loading, transition, context and errors.',
      uses: ['core/anchor.ts', 'core/app.ts', 'core/context.ts', 'core/loading.ts', 'core/opener.ts', 'core/roots.ts']
    },
    { file: 'core/context.ts', what: 'What useSurfaceContext() gives to the window and to the content.', uses: [] }
  ],
  'What closes it from outside': [
    { file: 'core/navigation.ts', what: 'A new path closes what was open when the navigation began.', uses: ['core/app.ts'] },
    { file: 'core/back.ts', what: 'The Back button closes a surface that asks for it.', uses: ['core/app.ts'] }
  ]
}
