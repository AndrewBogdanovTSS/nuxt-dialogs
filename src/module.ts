import { fileURLToPath } from 'node:url'
import type { NuxtModule } from '@nuxt/schema'
import {
  addComponent, addImports, addPluginTemplate, addRouteMiddleware, addTemplate, addTypeTemplate, defineNuxtModule
} from '@nuxt/kit'

export interface ModuleOptions {
  /**
   * What can stand around a dialog: a component name for each name, such as `{ modal: 'AppModal' }`. A
   * layer overrides the component as usual. The one of `adaptive` stands around every dialog that names
   * none. `LazyAppModal` loads with the first dialog that needs it.
   */
  presentations?: Record<string, string>
  /** The smallest width of each breakpoint in pixels, for dialogs whose presentation depends on it. */
  breakpoints?: Record<string, number>
  /**
   * How big the content of a dialog is going to be, by name and for each presentation:
   * `{ modal: { md: { minWidth: 480, minHeight: 300 } }, panel: { md: { minWidth: 320 } } }`. With
   * `whileLoading: 'md'` the window has the size of its presentation before the content has loaded.
   */
  sizes?: Record<string, Record<string, { minWidth?: number | string, minHeight?: number | string }>>
}

const RUNTIME = 'nuxt-dialogs/runtime'

/**
 * One stack for each Nuxt app, so for each request on the server. The host comes after the hydration, so
 * that the page matches the HTML of the server.
 */
const plugin = ({ presentations, breakpoints, sizes }: Required<ModuleOptions>) => `import { watch } from 'vue'
import { defineNuxtPlugin, useError, useRoute } from '#app'
import { createDialogs, dismissAll, endNavigation, mountDialogs, setLeaving } from '${RUNTIME}'
import { ${[...new Set(Object.values(presentations))].join(', ')} } from '#components'

export default defineNuxtPlugin({
  name: 'nuxt-dialogs',
  enforce: 'pre',
  setup(nuxtApp) {
    const { vueApp, hook } = nuxtApp
    vueApp.use(createDialogs({
      ssr: import.meta.server,
      onOpen: (dialog) => nuxtApp.callHook('dialogs:open', dialog),
      onClose: (dialog, result) => nuxtApp.callHook('dialogs:close', dialog, result),
      presentations: { ${Object.entries(presentations).map(([name, component]) => `${JSON.stringify(name)}: ${component}`).join(', ')} },
      breakpoints: ${JSON.stringify(breakpoints)},
      sizes: ${JSON.stringify(sizes)}
    }))
    if (import.meta.server) return

    hook('app:mounted', () => {
      mountDialogs(vueApp)
      nuxtApp.$router.afterEach((to, _from, failure) => {
        if (!failure) vueApp.runWithContext(() => endNavigation(to))
      })
    })
    // Nuxt changes this route only when the next page is there, and the router does it before
    const route = useRoute()
    watch(() => route.fullPath !== nuxtApp.$router.currentRoute.value.fullPath, (isLeaving) => {
      vueApp.runWithContext(() => setLeaving(isLeaving))
    })
    // Runs before the error page renders, so what that page opens stays
    watch(useError(), (error) => {
      if (error) vueApp.runWithContext(() => dismissAll('unmounted'))
    })
  }
})
`

/** The first thing that happens in a navigation: the middleware of the app can open a dialog. */
const MIDDLEWARE = `import { defineNuxtRouteMiddleware } from '#app'
import { beginNavigation } from '${RUNTIME}'

export default defineNuxtRouteMiddleware((to, from) => {
  if (import.meta.client) beginNavigation(to, from)
})
`

const keys = (names: object) => Object.keys(names).map((name) => `${JSON.stringify(name)}: true`).join(', ')

const sizeNames = (sizes: Required<ModuleOptions>['sizes']) => Object.entries(sizes)
  .map(([presentation, own]) => `${JSON.stringify(presentation)}: ${Object.keys(own).map((name) => JSON.stringify(name)).join(' | ') || 'never'}`)
  .join(', ')

/** So that a name without a component is a type error, and the hooks have their types. */
const types = ({ presentations, breakpoints, sizes }: Required<ModuleOptions>) => `import type { DialogContent, DialogEntry, DialogResult } from '${RUNTIME}'

declare module '${RUNTIME}' {
  interface DialogPresentations { ${keys(presentations)} }
  interface DialogBreakpoints { ${keys(breakpoints)} }
  interface DialogSizes { ${sizeNames(sizes)} }
}
declare module '#app' {
  interface RuntimeNuxtHooks {
    /** A dialog has opened. */
    'dialogs:open': (dialog: DialogEntry<DialogContent>) => void | Promise<void>
    /** A dialog has closed. Its leave transition can still run. */
    'dialogs:close': (dialog: DialogEntry<DialogContent>, result: DialogResult) => void | Promise<void>
  }
}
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
  setup({ presentations = {}, breakpoints = {}, sizes = {} }, nuxt) {
    const names = { presentations, breakpoints, sizes }
    if ('base' in breakpoints) throw new Error('[nuxt-dialogs] `base` is the presentation below every breakpoint, so it cannot be the name of one')
    for (const [presentation, own] of Object.entries(sizes)) {
      if (!(presentation in presentations)) throw new Error(`[nuxt-dialogs] There are \`sizes\` for "${presentation}", but no such presentation`)
      const name = ['hide', 'show'].find((value) => value in own)
      if (name) throw new Error(`[nuxt-dialogs] \`${name}\` is a value of the option \`whileLoading\`, so it cannot be the name of a size`)
    }

    const file = (name: string) => fileURLToPath(new URL(name, import.meta.url))
    // When only a layer depends on this package, TypeScript does not find it from the app by its name. Every
    // type would be `any` then, without an error. So it gets the files, here and in `paths`.
    const typeFrom = file('runtime.mjs')
    addImports(['defineDialog', 'useDialogs', 'useDialogContext'].map((name) => ({ name, from: RUNTIME, typeFrom })))
    addComponent({ name: 'DialogHost', export: 'DialogHost', filePath: RUNTIME })
    addPluginTemplate({
      filename: 'nuxt-dialogs.mjs',
      getContents: ({ app }) => {
        const known = new Set(app.components.flatMap(({ pascalName }) => [pascalName, `Lazy${pascalName}`]))
        for (const [name, component] of Object.entries(presentations)) {
          if (!known.has(component)) throw new Error(`[nuxt-dialogs] There is no component "${component}" for the presentation "${name}"`)
        }
        return plugin(names)
      }
    })
    const { dst } = addTemplate({ filename: 'nuxt-dialogs.middleware.mjs', getContents: () => MIDDLEWARE })
    addRouteMiddleware({ name: 'nuxt-dialogs', path: dst, global: true }, { prepend: true })
    addTypeTemplate({ filename: 'types/nuxt-dialogs.d.ts', getContents: () => types(names) })
    nuxt.hook('prepare:types', ({ tsConfig }) => {
      tsConfig.compilerOptions ??= {}
      tsConfig.compilerOptions.paths ??= {}
      tsConfig.compilerOptions.paths[RUNTIME] = [file('runtime.d.mts')]
    })
  }
})

export default module
