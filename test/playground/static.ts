/** Builds the playground as GitHub Pages gets it, and serves the files. */
import { execFile } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

export const root = fileURLToPath(new URL('../../playground', import.meta.url))

/** The address of every page, such as `presentations/modal`. The first page has none. */
export const pages = readdirSync(`${root}/app/pages`, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.vue'))
  .map((file) => file.replaceAll('\\', '/').replace(/\.vue$/, '').replace(/^index$/, ''))
  .sort()

/** Every modal: its page, the button that opens it, its role, and where the focus starts. */
const types = [
  ['one-component', 'dialog', 'name'], ['independent', 'dialog', 'name'],
  ['presentations/adaptive', 'dialog', 'name'], ['presentations/modal', 'dialog', 'name'],
  ['presentations/alert', 'alertdialog', 'Keep it'], ['presentations/modal-panel', 'dialog', 'size']
] as const
export const modals = types.flatMap(([name, role, first]) => [
  { name, library: 'native', button: 'main .button-main', role, first },
  // The pages of the two strategies are about the width, not about the library
  ...name.startsWith('presentations/') ? [{ name, library: 'reka-ui', button: 'main .button', role, first }] : []
])

const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json'
}

export const servePlayground = async () => {
  await promisify(execFile)(process.execPath, [`${root}/node_modules/nuxt/bin/nuxt.mjs`, 'generate'], { cwd: root })
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost')
    const file = extname(pathname) ? pathname : `${pathname.replace(/\/$/, '')}/index.html`
    try {
      const body = await readFile(`${root}/.output/public${file}`)
      response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body)
    }
    catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((resolve) => server.listen(0, resolve))
  const { port } = server.address() as AddressInfo
  return { url: (path: string) => `http://localhost:${port}${path}`, close: () => server.close() }
}
