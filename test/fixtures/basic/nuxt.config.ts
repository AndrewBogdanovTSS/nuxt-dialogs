export default defineNuxtConfig({
  modules: ['nuxt-dialogs'],
  dialogs: {
    presentations: { adaptive: 'AppAdaptive', modal: 'AppModal', panel: 'LazyAppPanel' },
    breakpoints: { lg: 1024 }
  },
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  telemetry: false
})
