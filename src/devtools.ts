/**
 * The tab in Nuxt DevTools: which surfaces are open, and how the last ones ended. Only an app in development has it. It is
 * a page in a frame, and DevTools give that frame the app.
 */

/** Where the page of the tab is. */
export const TAB = '/__vue-hoverboard'

/** Keeps what the tab shows, from the start: most surfaces have closed before somebody opens DevTools. */
export const devtoolsPlugin = (entry: string) => `import { watch } from 'vue'
import { defineNuxtPlugin } from '#app'
import { useSurfaces } from '${entry}'

const LIMIT = 50

/** Of a lazy component Vue knows the name when its code is there. */
const nameOf = ({ name, component }) => {
  const { __name, name: own } = component.__asyncResolved ?? component
  return name ?? __name ?? own ?? 'A component without a name'
}
const plain = (_key, value) => value instanceof Error ? String(value) : typeof value === 'function' ? 'a function' : value
const textOf = (value) => {
  try {
    return JSON.stringify(value, plain).slice(0, 1000)
  }
  catch {
    // Such as an element of the page, or something that contains itself
    return 'It cannot be shown as text'
  }
}

export default defineNuxtPlugin({
  name: 'vue-hoverboard:devtools',
  setup(nuxtApp) {
    const { stack } = useSurfaces()
    const past = []
    const listeners = new Set()
    const tell = () => {
      for (const listener of listeners) listener()
    }
    nuxtApp.hook('surface:close', ({ content }, result) => {
      past.unshift({ name: nameOf(content), result: textOf(result), at: new Date().toLocaleTimeString() })
      past.splice(LIMIT)
      tell()
    })
    watch(stack, tell)
    nuxtApp._hoverboard = {
      open: () => stack.value.map(({ content, mode, level, isTop }) => ({
        name: nameOf(content), presentation: content.presentation?.name ?? 'none', mode, level, isTop, props: textOf(content.props)
      })).reverse(),
      past: () => past,
      onChange: (listener) => {
        listeners.add(listener)
        return () => listeners.delete(listener)
      }
    }
  }
})
`

export const devtoolsPage = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>vue-hoverboard</title>
<style>
  :root { color-scheme: light; font: 14px/1.5 system-ui, sans-serif; }
  :root.dark { color-scheme: dark; }
  body { margin: 0; padding: 1rem; }
  h2 { font-size: 1rem; margin: 0 0 .5rem; }
  table { border-collapse: collapse; margin-bottom: 2rem; width: 100%; }
  th, td { border-bottom: 1px solid #8884; padding: .25rem .75rem .25rem 0; text-align: left; vertical-align: top; }
  td:last-child { font-family: ui-monospace, monospace; overflow-wrap: anywhere; }
</style>
<h2>Open, from the top</h2>
<table id="open"></table>
<h2>Past, the last one first</h2>
<table id="past"></table>
<script>
  const COLUMNS = {
    open: { name: 'Surface', presentation: 'Presentation', mode: 'Mode', level: 'Level', isTop: 'Top', props: 'Props' },
    past: { name: 'Surface', at: 'Closed', result: 'Result' }
  }
  // Always as text: a prop can have HTML of somebody else in it
  const row = (tag, texts) => {
    const line = document.createElement('tr')
    for (const text of texts) line.append(Object.assign(document.createElement(tag), { textContent: text }))
    return line
  }
  const show = (id, items) => {
    const columns = COLUMNS[id]
    const lines = items.map((item) => row('td', Object.keys(columns).map((key) => item[key] === true ? 'yes' : item[key] === false ? '' : item[key])))
    document.getElementById(id).replaceChildren(...lines.length > 0 ? [row('th', Object.values(columns)), ...lines] : [row('td', ['Nothing'])])
  }
  let client = window.__NUXT_DEVTOOLS__
  let stop
  const connect = () => {
    const surfaces = client?.host?.nuxt?._hoverboard
    stop?.()
    const update = () => {
      show('open', surfaces?.open() ?? [])
      show('past', surfaces?.past() ?? [])
    }
    stop = surfaces?.onChange(update)
    update()
  }
  // DevTools set it after the page has loaded, and once more when they find another app
  Object.defineProperty(window, '__NUXT_DEVTOOLS__', {
    configurable: true,
    get: () => client,
    set: (value) => {
      client = value
      connect()
    }
  })
  addEventListener('pagehide', () => stop?.())
  connect()
</script>
</html>
`
