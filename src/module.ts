import type { NuxtModule } from '@nuxt/schema'
import { addComponent, addImports, addPluginTemplate, defineNuxtModule } from '@nuxt/kit'

export interface ModuleOptions {}

const RUNTIME = 'nuxt-dialogs/runtime'

/**
 * One stack for each Nuxt app, so for each request on the server. The host comes after the hydration, so
 * that the page matches the HTML of the server.
 */
const PLUGIN = `import { defineNuxtPlugin } from '#app'
import { createDialogs, mountDialogs } from '${RUNTIME}'

export default defineNuxtPlugin({
  name: 'nuxt-dialogs',
  enforce: 'pre',
  setup({ vueApp, hook }) {
    vueApp.use(createDialogs({ ssr: import.meta.server }))
    if (import.meta.client) hook('app:mounted', () => mountDialogs(vueApp))
  }
})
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
  setup() {
    addImports(['defineDialog', 'useDialogs', 'useDialogContext'].map((name) => ({ name, from: RUNTIME })))
    addComponent({ name: 'DialogHost', export: 'DialogHost', filePath: RUNTIME })
    addPluginTemplate({ filename: 'nuxt-dialogs.mjs', getContents: () => PLUGIN })
  }
})

export default module
