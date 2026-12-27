export default defineNuxtConfig({
  modules: ['nuxt-dialogs'],
  dialogs: {
    presentations: { adaptive: 'AppAdaptive', modal: 'AppModal', panel: 'LazyAppPanel' },
    breakpoints: { lg: 1024 },
    sizes: {
      adaptive: { sm: { minWidth: 240, minHeight: 80 } },
      panel: { sm: { minHeight: '50vh' }, lg: { minHeight: '100vh' } }
    }
  },
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  telemetry: false
})
