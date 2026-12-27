export default defineNuxtConfig({
  modules: ['vue-hoverboard/nuxt'],
  hoverboard: {
    presentations: { adaptive: 'AppAdaptive', modal: 'AppModal', panel: 'LazyAppPanel' },
    breakpoints: { lg: 1024 },
    sizes: {
      adaptive: { sm: { minWidth: 240, minHeight: 80 } },
      panel: { sm: { minHeight: '50vh' }, lg: { minHeight: '100vh' } }
    }
  },
  // The same page as `/shop`, made once for every visitor
  routeRules: { '/static-shop': { prerender: true } },
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  telemetry: false
})
