/** What an app does for its analytics. A test reads the list. */
export default defineNuxtPlugin(({ hook }) => {
  const hooks: string[] = []
  const messageOf = ({ content }: { content: { props: object } }) => 'message' in content.props ? content.props.message : ''
  hook('dialogs:open', (dialog) => {
    hooks.push(`open ${messageOf(dialog)} ${dialog.level}`)
  })
  hook('dialogs:close', (dialog, result) => {
    hooks.push(`close ${messageOf(dialog)} ${result.status === 'resolved' ? result.value : result.reason}`)
  })
  Object.assign(window, { hooks })
})
