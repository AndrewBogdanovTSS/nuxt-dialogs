/** What an app does for its analytics. A test reads the list. */
export default defineNuxtPlugin(({ hook }) => {
  const hooks: string[] = []
  const messageOf = ({ content }: { content: { props: object, name?: string } }) =>
    [content.name, 'message' in content.props && content.props.message].filter(Boolean).join(' ')
  hook('surface:open', (surface) => {
    hooks.push(`open ${messageOf(surface)} ${surface.level}`)
  })
  hook('surface:close', (surface, result) => {
    hooks.push(`close ${messageOf(surface)} ${result.status === 'resolved' ? result.value : result.reason}`)
  })
  Object.assign(window, { hooks })
})
