/** One after the other: of two navigations at once the second wins, and it would bring back what the first has taken away. */
let cleaning = Promise.resolve()
/** Static hosts add a slash to the path, and the router takes it away with the next query. That is no other page. */
const pageOf = (path: string) => path.replace(/\/$/, '')

/**
 * The query opens a surface, as in `/shop?product=1`, and closing the surface takes `name` out of the address. Anybody can
 * write a link, so `read` makes the props out of the value, and gives nothing for one that it does not know.
 */
export const useSurfaceInQuery = <Props extends object>(name: string, read: (value: string) => Props | undefined) => {
  const route = useRoute()
  const router = useRouter()
  const props = computed(() => {
    // `?product=1&product=2` gives a list, and `?product` gives null
    const value = [route.query[name]].flat()[0]
    return value ? read(value) : undefined
  })
  const clean = async (path: string) => {
    const { path: current, query, hash } = router.currentRoute.value
    // The next page can have the same name in its query
    if (pageOf(current) === pageOf(path) && name in query) await router.replace({ query: { ...query, [name]: undefined }, hash })
  }
  const isOpen = computed({
    get: () => props.value !== undefined,
    // `open()` gives a true, and there is no value for the address then
    set: (open) => {
      const { path } = router.currentRoute.value
      if (!open) cleaning = cleaning.catch(() => {}).then(() => clean(path))
    }
  })
  return { isOpen, props }
}
