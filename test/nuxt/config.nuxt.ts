import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { buildNuxt, loadNuxt, logger } from '@nuxt/kit'
import { afterEach, expect, it, vi } from 'vite-plus/test'

/** Builds the fixture with other options for the module, and gives the error. */
const build = async (hoverboard: object) => {
  const cwd = fileURLToPath(new URL('../fixtures/basic', import.meta.url))
  const buildDir = `${cwd}/.nuxt/test/config`
  const nuxt = await loadNuxt({ cwd, dev: false, overrides: { buildDir, hoverboard } as object })
  try {
    await buildNuxt(nuxt)
  }
  finally {
    await nuxt.close()
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

it('in development, Nuxt starts again when a file with named surfaces comes or goes, and not when it changes', async () => {
  // In the fixture, so that it finds Nuxt and the module
  const cwd = fileURLToPath(new URL('../fixtures/basic/.nuxt/test/watch', import.meta.url))
  rmSync(cwd, { recursive: true, force: true })
  mkdirSync(`${cwd}/app`, { recursive: true })
  writeFileSync(`${cwd}/nuxt.config.ts`, "export default { modules: ['vue-hoverboard/nuxt'], telemetry: false }")
  const nuxt = await loadNuxt({ cwd, dev: true })
  try {
    const restart = vi.fn()
    nuxt.hook('restart', restart)
    await nuxt.callHook('builder:watch', 'add', 'app/other.ts')
    expect(restart).not.toHaveBeenCalled()
    writeFileSync(`${cwd}/app/surfaces.ts`, 'export {}')
    await nuxt.callHook('builder:watch', 'change', 'app/other.ts')
    expect(restart).not.toHaveBeenCalled()
    await nuxt.callHook('builder:watch', 'add', 'app/surfaces.ts')
    expect(restart).toHaveBeenCalledOnce()
  }
  finally {
    await nuxt.close()
  }
})

it('in development, a new export is an auto-import at once, but not with the name of a composable or of the browser', async () => {
  const cwd = fileURLToPath(new URL('../fixtures/basic/.nuxt/test/imports', import.meta.url))
  rmSync(cwd, { recursive: true, force: true })
  mkdirSync(`${cwd}/app/composables`, { recursive: true })
  writeFileSync(`${cwd}/nuxt.config.ts`, "export default { modules: ['vue-hoverboard/nuxt'], telemetry: false }")
  writeFileSync(`${cwd}/app/composables/cart.ts`, 'export const cart = 1')
  writeFileSync(`${cwd}/app/surfaces.ts`, 'export const cart = 2')
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const warnings: unknown[] = []
  logger.addReporter({
    log: ({ tag, args }) => {
      if (tag === 'vue-hoverboard') warnings.push(...args)
    }
  })
  const nuxt = await loadNuxt({ cwd, dev: true, ready: false })
  try {
    let imports: () => Promise<{ name: string, from: string }[]> = () => Promise.resolve([])
    nuxt.hook('imports:context', ({ getImports }) => {
      imports = getImports
    })
    await nuxt.ready()
    const fromApp = async () => Object.fromEntries((await imports())
      .filter(({ from }) => from.includes('/test/imports/app/')).map(({ name, from }) => [name, from.split('/app/')[1]]))
    expect(await fromApp()).toEqual({ cart: 'composables/cart.ts' })
    expect(warn.mock.calls.join()).toContain('Duplicated imports "cart"')
    writeFileSync(`${cwd}/app/surfaces.ts`, 'export const cart = 2, rename = 3, confirm = 4')
    await nuxt.callHook('builder:watch', 'change', 'surfaces.ts')
    expect(await fromApp()).toEqual({ cart: 'composables/cart.ts', rename: 'surfaces.ts' })
    await nuxt.callHook('builder:watch', 'change', 'surfaces.ts')
    expect(warnings).toEqual(["The browser has a `confirm` too, so the surface `confirm` of `app/surfaces.ts` is no auto-import. Give it another name, or open it with `useSurfaces().open('confirm')`"])
  }
  finally {
    await nuxt.close()
  }
})

it('a presentation without a component stops the build, and Nuxt says why', async () => {
  const said: string[] = []
  for (const level of ['log', 'info', 'warn', 'error'] as const) {
    vi.spyOn(console, level).mockImplementation((...parts) => {
      said.push(parts.join(' '))
    })
  }
  await expect(build({ presentations: { modal: 'AppDrawer' } })).rejects.toThrow()
  expect(said.join('')).toContain('no component "AppDrawer" for the presentation "modal"')
})

it('`show` cannot be the name of a size', async () => {
  await expect(build({ sizes: { adaptive: { show: { minWidth: 1 } } } })).rejects.toThrow('`show`')
})

it('sizes for a presentation that nobody has registered stop the build', async () => {
  await expect(build({ sizes: { drawer: { md: { minWidth: 1 } } } })).rejects.toThrow('"drawer"')
})

it('`base` cannot be the name of a breakpoint', async () => {
  await expect(build({ breakpoints: { base: 0 } })).rejects.toThrow('`base`')
})
