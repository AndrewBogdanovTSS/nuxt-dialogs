import { breakpoints } from './breakpoints'

export default defineNuxtConfig({
  modules: ['vue-hoverboard/nuxt', '@unocss/nuxt'],
  hoverboard: {
    presentations: {
      adaptive: 'AppAdaptive',
      modal: 'AppModal',
      alert: 'AppAlert',
      panel: 'AppPanel',
      sidePanel: 'AppSidePanel',
      banner: 'AppBanner'
    },
    breakpoints
  },
  app: { head: { title: 'vue-hoverboard', htmlAttrs: { lang: 'en' } } },
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  telemetry: false
})
