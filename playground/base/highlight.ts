import { readFile } from 'node:fs/promises'
import { codeToHtml } from 'shiki'

const QUERY = '?raw&highlight'

/**
 * `import code from './file.vue?raw&highlight'` gives the code with its colors, as the HTML inside of a `<pre>`. It runs
 * while the app is built, so the browser gets no highlighter. `raw` tells the other plugins to leave the file alone.
 */
export const highlight = () => ({
  name: 'highlight',
  enforce: 'pre' as const,
  async load(id: string) {
    if (!id.endsWith(QUERY)) return
    const file = id.slice(0, -QUERY.length)
    const html = await codeToHtml((await readFile(file, 'utf8')).trimEnd(), {
      lang: file.endsWith('.vue') ? 'vue' : file.endsWith('.md') ? 'md' : 'ts',
      themes: { light: 'github-light', dark: 'github-dark' },
      // Each part has both colors in its style, and `color-scheme` in `theme.css` chooses one
      defaultColor: 'light-dark()'
    })
    return `export default ${JSON.stringify(html.replace(/^<pre[^>]*><code>|<\/code><\/pre>$/g, ''))}`
  }
})
