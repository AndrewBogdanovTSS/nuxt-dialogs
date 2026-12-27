/** Builds the playground as GitHub Pages gets it, and serves the files. */
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

export const root = fileURLToPath(new URL('../../playground', import.meta.url))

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
