import type { SurfaceResult } from 'vue-hoverboard'

/** A surface that opens without props, because a link has none. */
interface Linked {
  open: () => Promise<SurfaceResult>
  close: () => void
}

const nameIn = (hash: string) => /^#modal=(.+)$/.exec(hash)?.[1]
/** Static hosts add a slash to the path, and the router takes it away with the next query. That is no other page. */
const withoutSlash = (path: string) => path.replace(/\/$/, '')
const withoutName = <Route extends { hash: string }>(route: Route): Route => nameIn(route.hash) ? { ...route, hash: '' } : route

/**
 * Opens the surface that the address names, as in `/shop#modal=sizeGuide`. An app calls it once, in `app.vue`. Anybody can
 * write a link, so only the names in this list open, and each one can still say no by giving nothing.
 */
export const useSurfaceInUrl = (list: Record<string, () => Linked | undefined>) => {
  const router = useRouter()
  const { currentRoute, options } = router
  const result = shallowRef<SurfaceResult>()

  // The server never hears of a hash, so it opens when the page has mounted
  onMounted(() => watch([() => withoutSlash(currentRoute.value.path), () => nameIn(currentRoute.value.hash)], async ([, name], _before, onCleanup) => {
    if (!name) return
    // Not `list[name]` alone: every object has a `constructor`
    const surface = Object.hasOwn(list, name) ? list[name]?.() : undefined
    let isNamed = true
    // The Back button or another link has taken the name away
    onCleanup(() => {
      if (isNamed) surface?.close()
      isNamed = false
    })
    if (surface) result.value = await surface.open()
    if (!isNamed) return
    isNamed = false
    await router.replace({ query: currentRoute.value.query, hash: '' })
  }, { immediate: true }))

  // A hash is a place in the page for the router, and Nuxt goes to the top when it is gone. This one is no place.
  const { scrollBehavior } = options
  if (scrollBehavior) {
    options.scrollBehavior = (to, from, saved) => scrollBehavior(withoutName(to), withoutName(from), saved)
    onScopeDispose(() => { options.scrollBehavior = scrollBehavior })
  }
  return result
}
