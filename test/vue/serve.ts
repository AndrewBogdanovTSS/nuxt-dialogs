/** Builds the app for the browser and for the server, and answers each request with its HTML. */
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite-plus'

const fixture = fileURLToPath(new URL('../fixtures/vue', import.meta.url))

/** `test/installed` has a copy of the app in another folder. */
export const serveApp = async (root = fixture) => {
  const common = { root, configFile: `${root}/vite.config.ts`, logLevel: 'warn' } as const
  await Promise.all([
    build({ ...common, build: { outDir: 'dist/browser' } }),
    build({ ...common, build: { outDir: 'dist/server', ssr: 'src/server.ts' } })
  ])
  const { render } = await import(pathToFileURL(`${root}/dist/server/server.js`).href) as { render: (address: string) => Promise<string> }
  const template = await readFile(`${root}/dist/browser/index.html`, 'utf8')
  const htmlOf = async (address: string) => template.replace('<!--app-->', await render(address))

  const server = createServer(async ({ url = '/' }, response) => {
    if (url.startsWith('/assets/')) {
      return void response.writeHead(200, { 'content-type': 'text/javascript' }).end(await readFile(`${root}/dist/browser${url}`))
    }
    response.writeHead(200, { 'content-type': 'text/html' }).end(await htmlOf(url))
  })
  await new Promise<void>((resolve) => server.listen(0, resolve))
  const { port } = server.address() as AddressInfo
  return { htmlOf, url: (path: string) => `http://localhost:${port}${path}`, close: () => server.close() }
}
