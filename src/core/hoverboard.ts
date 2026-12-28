/** The one call that gives a Vue app its surfaces: the stack, the automatic host and the router. */
import { warn } from 'vue'
import type { App } from 'vue'
import { isBrowser, provideSurfaces } from './app'
import type { AppSurfacesOptions } from './app'
import { followBack } from './back'
import { followRouter } from './navigation'
import type { HoverboardRouter } from './navigation'
import { mountSurfaces } from './surface-host'

export interface HoverboardOptions extends AppSurfacesOptions {
  /** The router of Vue Router. With it, a surface closes when the app goes to another path. */
  router?: HoverboardRouter
}

/** Vue does not tell a plugin when the app has mounted. Its own `createApp` wraps this function too. */
const onMount = (app: App, then: () => void): void => {
  const mount = app.mount.bind(app)
  app.mount = (...args) => {
    const page = mount(...args)
    // Nothing without a container, or when the app was there already
    if (page) then()
    return page
  }
}

/**
 * The Vue plugin that gives an app its surfaces: `app.use(createHoverboard({ router }))`. The automatic host
 * comes after the page, so that the page matches the HTML of the server. `ssr` follows from where it runs.
 */
export const createHoverboard = ({ router, ssr = !isBrowser(), ...options }: HoverboardOptions = {}) => ({
  install(app: App): void {
    const surfaces = provideSurfaces(app, { ssr, ...options })
    if (ssr) return
    if (process.env.NODE_ENV !== 'production' && app._container) {
      warn('[vue-hoverboard] createHoverboard() came after app.mount(), so nothing shows the surfaces. Call app.use() before the mount')
    }
    const back = followBack(app, surfaces, router)
    const start = router ? followRouter(app, surfaces, router, back) : () => void back(false)
    onMount(app, () => {
      mountSurfaces(app)
      start()
    })
  }
})
