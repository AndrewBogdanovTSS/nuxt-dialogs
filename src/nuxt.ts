/** The entry `vue-hoverboard/nuxt`: the Nuxt module. Only this file needs Nuxt. */
import { dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { NuxtModule } from '@nuxt/schema'
import {
  addComponent, addImports, addImportsDir, addPluginTemplate, addRouteMiddleware, addTemplate, addTypeTemplate, defineNuxtModule, findPath, useLogger
} from '@nuxt/kit'
import { devtoolsPage, devtoolsPlugin, TAB } from './devtools'

export interface ModuleOptions {
  /**
   * What can stand around a surface: a component name for each name, such as `{ modal: 'AppModal' }`. A
   * layer overrides the component as usual. The one of `adaptive` stands around every surface that names
   * none. `LazyAppModal` loads with the first surface that needs it.
   */
  presentations?: Record<string, string>
  /** The smallest width of each breakpoint in pixels, for surfaces whose presentation depends on it. */
  breakpoints?: Record<string, number>
  /**
   * How big the content of a surface is going to be, by name and for each presentation:
   * `{ modal: { md: { minWidth: 480, minHeight: 300 } }, panel: { md: { minWidth: 320 } } }`. With
   * `whileLoading: 'md'` the window has the size of its presentation before the content has loaded.
   */
  sizes?: Record<string, Record<string, { minWidth?: number | string, minHeight?: number | string }>>
}

/**
 * What the browser has under a name that a surface could have too. As an auto-import, a surface `confirm` would take the
 * place of `confirm('Sure?')` everywhere in the app, and TypeScript would still see the function of the browser.
 */
const OF_BROWSER = new Set((
  'alert blur caches close closed confirm console crypto document event external fetch find focus frames history length location '
  + 'menubar name navigation navigator open opener orientation origin parent performance print prompt scheduler screen scroll '
  + 'scrollbars self status statusbar stop toolbar top window'
).split(' '))

/** The other entry, for what the module generates. */
const ENTRY = 'vue-hoverboard'

/**
 * One stack for each Nuxt app, so for each request on the server. The host comes after the hydration, so
 * that the page matches the HTML of the server.
 */
const plugin = ({ presentations, breakpoints, sizes }: Required<ModuleOptions>, files: string[]) => `import { watch } from 'vue'
import { defineNuxtPlugin, useError, useRoute } from '#app'
import { createHoverboard, dismissAll, setLeaving } from '${ENTRY}'
import { ${[...new Set(Object.values(presentations))].join(', ')} } from '#components'
${files.map((file, index) => `import * as surfaces${index} from ${JSON.stringify(file)}\n`).join('')}
export default defineNuxtPlugin({
  name: 'vue-hoverboard',
  enforce: 'pre',
  setup(nuxtApp) {
    const { vueApp, $router: router } = nuxtApp
    vueApp.use(createHoverboard({
      ssr: import.meta.server,
      router,
      onOpen: (surface) => nuxtApp.callHook('surface:open', surface),
      onClose: (surface, result) => nuxtApp.callHook('surface:close', surface, result),
      presentations: { ${Object.entries(presentations).map(([name, component]) => `${JSON.stringify(name)}: ${component}`).join(', ')} },
      breakpoints: ${JSON.stringify(breakpoints)},
      sizes: ${JSON.stringify(sizes)},
      surfaces: { ${files.map((_file, index) => `...surfaces${index}`).reverse().join(', ')} }
    }))
    if (import.meta.server) return

    // Nuxt changes this route only when the next page is there, and the router does it before
    const route = useRoute()
    watch(() => route.fullPath !== router.currentRoute.value.fullPath, (isLeaving) => {
      vueApp.runWithContext(() => setLeaving(isLeaving))
    })
    // Runs before the error page renders, so what that page opens stays
    watch(useError(), (error) => {
      if (error) vueApp.runWithContext(() => dismissAll('unmounted'))
    })
  }
})
`

/**
 * The first thing that happens in a navigation: the middleware of the app can open a surface, and Nuxt runs it
 * before the guard of the plugin above.
 */
const MIDDLEWARE = `import { defineNuxtRouteMiddleware } from '#app'
import { beginNavigation } from '${ENTRY}'

export default defineNuxtRouteMiddleware((to, from) => {
  if (import.meta.client) beginNavigation(to, from)
})
`

const keys = (names: object) => Object.keys(names).map((name) => `${JSON.stringify(name)}: true`).join(', ')

/** Nuxt itself knows the component of a layer that wins, and the one behind a `Lazy` name. */
const components = (presentations: Record<string, string>) => Object.entries(presentations)
  .map(([name, component]) => `${JSON.stringify(name)}: typeof import('#components')[${JSON.stringify(component)}]`).join(', ')

const sizeNames = (sizes: Required<ModuleOptions>['sizes']) => Object.entries(sizes)
  .map(([presentation, own]) => `${JSON.stringify(presentation)}: ${Object.keys(own).map((name) => JSON.stringify(name)).join(' | ') || 'never'}`)
  .join(', ')

/** What the files export together. The first one wins. */
const exportsOf = (files: string[]) => files.map((file) => `typeof import(${JSON.stringify(file)})`)
  .reduceRight((others, own) => `Omit<${others}, keyof ${own}> & ${own}`, '{}')

/** So that a name without a component or without a surface is a type error, and the hooks have their types. */
const types = ({ presentations, breakpoints, sizes }: Required<ModuleOptions>, files: string[]) => `import type { SurfaceContent, SurfaceEntry, SurfaceResult } from '${ENTRY}'

type Named = ${exportsOf(files)}

declare module '${ENTRY}' {
  interface SurfacePresentations { ${components(presentations)} }
  interface SurfaceBreakpoints { ${keys(breakpoints)} }
  interface SurfaceSizes { ${sizeNames(sizes)} }
  interface NamedSurfaces extends Named {}
}
declare module '#app' {
  interface RuntimeNuxtHooks {
    /** A surface has opened. */
    'surface:open': (surface: SurfaceEntry<SurfaceContent>) => void | Promise<void>
    /** A surface has closed. Its leave transition can still run. */
    'surface:close': (surface: SurfaceEntry<SurfaceContent>, result: SurfaceResult) => void | Promise<void>
  }
}
`

// The explicit type is for `vp pack`: without it the declaration file cannot name the inferred one.
const module: NuxtModule<ModuleOptions> = defineNuxtModule<ModuleOptions>({
  meta: {
    name: 'vue-hoverboard',
    configKey: 'hoverboard',
    compatibility: {
      nuxt: '>=4.0.0'
    }
  },
  async setup({ presentations = {}, breakpoints = {}, sizes = {} }, nuxt) {
    const names = { presentations, breakpoints, sizes }
    if ('base' in breakpoints) throw new Error('[vue-hoverboard] `base` is the presentation below every breakpoint, so it cannot be the name of one')
    for (const [presentation, own] of Object.entries(sizes)) {
      if (!(presentation in presentations)) throw new Error(`[vue-hoverboard] There are \`sizes\` for "${presentation}", but no such presentation`)
      const name = ['hide', 'show'].find((value) => value in own)
      if (name) throw new Error(`[vue-hoverboard] \`${name}\` is a value of the option \`whileLoading\`, so it cannot be the name of a size`)
    }

    /** `app/surfaces.ts` of the app and of its layers. Each layer comes after those that override it. */
    const findSurfaces = async () => {
      const found = await Promise.all(nuxt.options._layers.map(({ config }) => findPath(`${config.srcDir}/surfaces`)))
      return found.filter((path) => path !== null)
    }
    const surfaces = await findSurfaces()
    nuxt.hook('builder:watch', async (event) => {
      if (event !== 'change' && (await findSurfaces()).join() !== surfaces.join()) await nuxt.callHook('restart')
    })

    // As if they were composables, so the one of the highest layer wins. First, because the last of two with the same
    // name wins in one layer, and Nuxt warns: a composable that the app has already stays what it is.
    addImportsDir(surfaces, { prepend: true })
    const logger = useLogger('vue-hoverboard')
    /** Nuxt looks for the imports again after each change, and one warning for each name is enough. */
    const told = new Set<string>()
    nuxt.hook('imports:extend', (imports) => {
      const own = imports.filter(({ from, name }) => {
        if (!surfaces.includes(from) || !OF_BROWSER.has(name)) return true
        const where = relative(nuxt.options.rootDir, from).replaceAll('\\', '/')
        const warning = `The browser has a \`${name}\` too, so the surface \`${name}\` of \`${where}\` is no auto-import. `
          + `Give it another name, or open it with \`useSurfaces().open('${name}')\``
        if (!told.has(warning)) logger.warn(warning)
        told.add(warning)
        return false
      })
      imports.splice(0, imports.length, ...own)
    })

    const file = (name: string) => fileURLToPath(new URL(name, import.meta.url))
    // When only a layer depends on this package, TypeScript does not find it from the app by its name. Every
    // type would be `any` then, without an error. So it gets the files, here and in `paths`.
    const typeFrom = file('index.mjs')
    addImports(['defineSurface', 'useSurfaces', 'useSurfaceContext'].map((name) => ({ name, from: ENTRY, typeFrom })))
    addComponent({ name: 'SurfaceHost', export: 'SurfaceHost', filePath: ENTRY })
    addPluginTemplate({
      filename: 'vue-hoverboard.mjs',
      getContents: ({ app }) => {
        const known = new Set(app.components.flatMap(({ pascalName }) => [pascalName, `Lazy${pascalName}`]))
        for (const [name, component] of Object.entries(presentations)) {
          if (!known.has(component)) throw new Error(`[vue-hoverboard] There is no component "${component}" for the presentation "${name}"`)
        }
        return plugin(names, surfaces)
      }
    })
    // As Nuxt itself decides whether there are DevTools
    const { devtools } = nuxt.options
    if (nuxt.options.dev && (typeof devtools === 'object' ? devtools.enabled !== false : devtools)) {
      addPluginTemplate({ filename: 'vue-hoverboard.devtools.client.mjs', mode: 'client', getContents: () => devtoolsPlugin(ENTRY) })
      const { dst: page } = addTemplate({ filename: 'vue-hoverboard/index.html', write: true, getContents: () => devtoolsPage })
      // The types of these two hooks are in packages that this one does not have
      nuxt.hook('nitro:config' as any, (config: { publicAssets?: object[] }) => {
        config.publicAssets = [...config.publicAssets ?? [], { baseURL: TAB, dir: dirname(page), maxAge: 0 }]
      })
      nuxt.hook('devtools:customTabs' as any, (tabs: object[]) => {
        const src = `${nuxt.options.app.baseURL.replace(/\/$/, '')}${TAB}/index.html`
        tabs.push({ name: 'vue-hoverboard', title: 'Surfaces', icon: 'carbon:layers', view: { type: 'iframe', src } })
      })
    }
    const { dst } = addTemplate({ filename: 'vue-hoverboard.middleware.mjs', getContents: () => MIDDLEWARE })
    addRouteMiddleware({ name: 'vue-hoverboard', path: dst, global: true }, { prepend: true })
    const typesFile = 'types/vue-hoverboard.d.ts'
    const fromTypes = (path: string) => relative(dirname(`${nuxt.options.buildDir}/${typesFile}`), path).replaceAll('\\', '/').replace(/\.\w+$/, '')
    addTypeTemplate({ filename: typesFile, getContents: () => types(names, surfaces.map(fromTypes)) })
    nuxt.hook('prepare:types', ({ tsConfig }) => {
      tsConfig.compilerOptions ??= {}
      tsConfig.compilerOptions.paths ??= {}
      tsConfig.compilerOptions.paths[ENTRY] = [file('index.d.mts')]
    })
  }
})

export default module
