import { breakpoints } from './breakpoints'

export default defineNuxtConfig({
  modules: ['vue-hoverboard/nuxt', '@unocss/nuxt'],
  hoverboard: {
    presentations: {
      adaptive: 'AppAdaptive',
      modal: 'AppModal',
      alert: 'AppAlert',
      panel: 'AppPanel',
      // The same looks on `reka-ui`
      rekaAdaptive: 'LazyRekaAdaptive',
      rekaModal: 'LazyRekaCenter',
      rekaAlert: 'LazyRekaAlert',
      rekaPanel: 'LazyRekaPanel'
    },
    breakpoints
  },
  app: { head: { title: 'vue-hoverboard', htmlAttrs: { lang: 'en' } } },
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  telemetry: false
})
