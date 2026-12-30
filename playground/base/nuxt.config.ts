import { breakpoints } from './breakpoints'
import { highlight } from './highlight'

export default defineNuxtConfig({
  // Only for the page about layers. Nuxt would find the folder itself, but not when this app is a layer too.
  extends: ['./layers/brand'],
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
      toast: 'AppToast',
      popover: 'AppPopover',
      megaMenu: 'AppMegaMenu',
      tooltip: 'AppTooltip'
    },
    breakpoints,
    sizes: { modal: { md: { minWidth: 320, minHeight: 220 } } }
  },
  app: { head: { title: 'vue-hoverboard', htmlAttrs: { lang: 'en' } } },
  vite: { plugins: [highlight()] },
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  // temporary: with several pages at once, `nuxt generate` fails on Windows with EPERM in its own cache when the site has
  // a base path. Until a version of Nuxt after 4.7.1 builds the playground without this line.
  nitro: { prerender: { concurrency: 1 } },
  telemetry: false
})
