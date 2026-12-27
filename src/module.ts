import type { NuxtModule } from '@nuxt/schema'
import { defineNuxtModule } from '@nuxt/kit'

export interface ModuleOptions {}

// The explicit type is for `vp pack`: without it the declaration file cannot name the inferred one.
const module: NuxtModule<ModuleOptions> = defineNuxtModule<ModuleOptions>({
  meta: {
    name: 'nuxt-dialogs',
    configKey: 'dialogs',
    compatibility: {
      nuxt: '>=4.0.0'
    }
  }
})

export default module
