import { LazyConfirm } from '#components'

const why = defineSurface(LazyConfirm, { presentation: false })

/** The ways a navigation can go: refused, sent elsewhere, or waiting for the event `go`. */
export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return
  if (to.path === '/refused') return abortNavigation()
  if (to.path === '/moved') {
    void why.open({ message: 'why' })
    return navigateTo('/arrival')
  }
  if (to.path === '/slow') await new Promise((resolve) => addEventListener('go', resolve, { once: true }))
})
