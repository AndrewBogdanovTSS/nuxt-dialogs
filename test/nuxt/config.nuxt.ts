import { fileURLToPath } from 'node:url'
import { buildNuxt, loadNuxt } from '@nuxt/kit'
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
