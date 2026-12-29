/** Builds a playground as GitHub Pages gets it, and serves the files. */
import { execFile } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const folder = (name: string) => fileURLToPath(new URL(`../../playground/${name}`, import.meta.url))

/**
 * The playground that these tests open: the first one, or the one that `vite.playground-reka-ui.config.ts` names.
 * That is a layer over the first one with another `BaseDialog.vue`, so the same tests hold for both.
 */
export const root = folder(process.env.PLAYGROUND ?? 'base')
export const isNative = process.env.PLAYGROUND === undefined

const addressesIn = (pagesRoot: string) => readdirSync(pagesRoot, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.vue'))
  .map((file) => file.replaceAll('\\', '/').replace(/\.vue$/, '').replace(/^index$/, ''))
/** Where the file of each page is, by its address, such as `presentations/modal`. The first page has none. */
const files = new Map(['base', ...(isNative ? [] : ['reka-ui'])].map((name) => `${folder(name)}/app/pages`)
  .flatMap((pagesRoot) => addressesIn(pagesRoot).map((address) => [address, `${pagesRoot}/${address || 'index'}.vue`] as const)))
export const pages = [...files.keys()].sort()
export const sourceOf = (address: string) => files.get(address) ?? ''

/** Every modal: its page, its role, and where the focus starts. */
export const modals = [
  { name: 'one-component', role: 'dialog', first: 'name' },
  { name: 'independent', role: 'dialog', first: 'name' },
  { name: 'presentations/adaptive', role: 'dialog', first: 'name' },
  { name: 'presentations/modal', role: 'dialog', first: 'name' },
  { name: 'presentations/alert', role: 'alertdialog', first: 'Keep it' },
  { name: 'presentations/panel', role: 'dialog', first: 'size' },
  { name: 'presentations/none', role: 'dialog', first: 'Close' },
  // The one page that only the second playground has
  ...(isNative ? [] : [{ name: 'widgets', role: 'dialog', first: 'text' }] as const)
] as const
/** What does not block the page. Each has a button that closes it. */
export const others = ['presentations/side-panel', 'presentations/banner', 'presentations/popover'] as const
export const BUTTON = 'main .button-main'

const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml'
}

/** Where `.github/workflows/pages.yml` puts this playground. A link that forgets it works on localhost only. */
export const BASE = isNative ? '/vue-hoverboard/' : '/vue-hoverboard/reka-ui/'

export const servePlayground = async () => {
  await promisify(execFile)(process.execPath, [`${root}/node_modules/nuxt/bin/nuxt.mjs`, 'generate'], {
    cwd: root, env: { ...process.env, NUXT_APP_BASE_URL: BASE }
  })
  // Answers as GitHub Pages does: a page is a folder, and its address gets a slash at the end
  const server = createServer(async (request, response) => {
    const { pathname, search } = new URL(request.url ?? '/', 'http://localhost')
    if (!extname(pathname) && !pathname.endsWith('/')) {
      return void response.writeHead(301, { location: `${pathname}/${search}` }).end()
    }
    const file = pathname.replace(BASE, '/').replace(/\/$/, '/index.html')
    try {
      if (!pathname.startsWith(BASE)) throw new Error('This is another site')
      const body = await readFile(`${root}/.output/public${file}`)
      response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body)
    }
    catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((resolve) => server.listen(0, resolve))
  const { port } = server.address() as AddressInfo
  return { url: `http://localhost:${port}${BASE}`, close: () => server.close() }
}
