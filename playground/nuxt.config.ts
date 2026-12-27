import { breakpoints } from './breakpoints'

export default defineNuxtConfig({
  modules: ['nuxt-dialogs', '@unocss/nuxt'],
  dialogs: {
    presentations: { adaptive: 'AppAdaptive', modal: 'AppModal', panel: 'AppPanel' },
    breakpoints
  },
  app: { head: { title: 'nuxt-dialogs', htmlAttrs: { lang: 'en' } } },
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  telemetry: false
})
