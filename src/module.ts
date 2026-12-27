import type { NuxtModule } from '@nuxt/schema'
import { addComponent, addImports, addPluginTemplate, addTypeTemplate, defineNuxtModule } from '@nuxt/kit'

export interface ModuleOptions {
  /**
   * What can stand around a dialog: a component name for each name, such as `{ modal: 'AppModal' }`. A
   * layer overrides the component as usual. The one of `adaptive` stands around every dialog that names
   * none. `LazyAppModal` loads with the first dialog that needs it.
   */
  presentations?: Record<string, string>
  /** The smallest width of each breakpoint in pixels, for dialogs whose presentation depends on it. */
  breakpoints?: Record<string, number>
}

const RUNTIME = 'nuxt-dialogs/runtime'

/**
 * One stack for each Nuxt app, so for each request on the server. The host comes after the hydration, so
 * that the page matches the HTML of the server.
 */
const plugin = (presentations: Record<string, string>, breakpoints: Record<string, number>) => `import { defineNuxtPlugin } from '#app'
import { createDialogs, mountDialogs } from '${RUNTIME}'
import { ${[...new Set(Object.values(presentations))].join(', ')} } from '#components'

export default defineNuxtPlugin({
  name: 'nuxt-dialogs',
  enforce: 'pre',
  setup({ vueApp, hook }) {
    vueApp.use(createDialogs({
      ssr: import.meta.server,
      presentations: { ${Object.entries(presentations).map(([name, component]) => `${JSON.stringify(name)}: ${component}`).join(', ')} },
      breakpoints: ${JSON.stringify(breakpoints)}
    }))
    if (import.meta.client) hook('app:mounted', () => mountDialogs(vueApp))
  }
})
`

const keys = (names: object) => Object.keys(names).map((name) => `${JSON.stringify(name)}: true`).join(', ')

/** So that a name without a component is a type error. */
const types = (presentations: object, breakpoints: object) => `declare module '${RUNTIME}' {
  interface DialogPresentations { ${keys(presentations)} }
  interface DialogBreakpoints { ${keys(breakpoints)} }
}
export {}
`

// The explicit type is for `vp pack`: without it the declaration file cannot name the inferred one.
const module: NuxtModule<ModuleOptions> = defineNuxtModule<ModuleOptions>({
  meta: {
    name: 'nuxt-dialogs',
    configKey: 'dialogs',
    compatibility: {
      nuxt: '>=4.0.0'
    }
  },
  setup({ presentations = {}, breakpoints = {} }) {
    if ('base' in breakpoints) throw new Error('[nuxt-dialogs] `base` is the presentation below every breakpoint, so it cannot be the name of one')

    addImports(['defineDialog', 'useDialogs', 'useDialogContext'].map((name) => ({ name, from: RUNTIME })))
    addComponent({ name: 'DialogHost', export: 'DialogHost', filePath: RUNTIME })
    addPluginTemplate({
      filename: 'nuxt-dialogs.mjs',
      getContents: ({ app }) => {
        const known = new Set(app.components.flatMap(({ pascalName }) => [pascalName, `Lazy${pascalName}`]))
        for (const [name, component] of Object.entries(presentations)) {
          if (!known.has(component)) throw new Error(`[nuxt-dialogs] There is no component "${component}" for the presentation "${name}"`)
        }
        return plugin(presentations, breakpoints)
      }
    })
    addTypeTemplate({ filename: 'types/nuxt-dialogs.d.ts', getContents: () => types(presentations, breakpoints) })
  }
})

export default module
