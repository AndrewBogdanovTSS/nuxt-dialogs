import { breakpoints } from './breakpoints'

export default defineNuxtConfig({
  modules: ['vue-hoverboard/nuxt', '@unocss/nuxt'],
  hoverboard: {
    presentations: {
      adaptive: 'AppAdaptive',
      modal: 'AppModal',
      skeleton: 'AppSkeleton',
      alert: 'AppAlert',
      panel: 'AppPanel',
      sidePanel: 'AppSidePanel',
      banner: 'AppBanner',
      popover: 'AppPopover',
      megaMenu: 'AppMegaMenu',
      tooltip: 'AppTooltip'
    },
    breakpoints,
    sizes: { modal: { md: { minWidth: 320, minHeight: 220 } } }
  },
  app: { head: { title: 'vue-hoverboard', htmlAttrs: { lang: 'en' } } },
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  telemetry: false
})
