/** An app with Vue, Vue Router and this package. The server makes a new one for each request. */
import { createSSRApp } from 'vue'
import { createHoverboard } from 'vue-hoverboard'
import { createRouter } from 'vue-router'
import type { RouterHistory } from 'vue-router'
import App from './App.vue'
import AppModal from './components/AppModal.vue'
import AppPanel from './components/AppPanel.vue'
import Home from './pages/Home.vue'
import Shop from './pages/Shop.vue'
import * as surfaces from './surfaces'

type Named = typeof surfaces

// What the Nuxt module takes from `nuxt.config.ts`: without it, no name below would be allowed in an option
declare module 'vue-hoverboard' {
  interface SurfacePresentations { modal: true, panel: true }
  interface SurfaceBreakpoints { lg: true }
  interface SurfaceSizes { panel: 'sm' }
  interface NamedSurfaces extends Named {}
}

export const createShop = (history: RouterHistory) => {
  const router = createRouter({ history, routes: [{ path: '/', component: Home }, { path: '/shop', component: Shop }] })
  const app = createSSRApp(App).use(router).use(createHoverboard({
    router,
    surfaces,
    presentations: { modal: AppModal, panel: AppPanel },
    breakpoints: { lg: 1024 },
    sizes: { panel: { sm: { minWidth: 240 } } }
  }))
  return { app, router }
}
