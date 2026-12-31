/** Nuxt goes from page to page in a view transition, see `experimental` in `nuxt.config.ts`. This tells the pages which name grows in it. */
export default defineNuxtPlugin((nuxtApp) => {
  const { growing } = useGrowing()
  let example = ''
  let running: ViewTransition | undefined
  useRouter().beforeEach((to, from) => {
    const [next, last] = [plainPath(to.path), plainPath(from.path)]
    example = next === '/' ? last : last === '/' ? next : ''
    // Nuxt takes an address with a slash at its end for another page than the one without. It would wait for a page that never
    // comes, and the browser would hold the screen still for four seconds.
    if (next === last) to.meta.viewTransition = false
  })
  // The browser takes its picture of the old page in the next frame, so the name is there in time
  nuxtApp.hook('page:view-transition:start', (transition) => {
    running = transition
    growing.value = example
    const end = () => {
      if (running === transition) growing.value = ''
    }
    transition.finished.then(end, end)
  })
})
