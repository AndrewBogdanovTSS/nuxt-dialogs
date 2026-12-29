import { execFile } from 'node:child_process'
import { createRequire } from 'node:module'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { buildNuxt, loadNuxt, writeTypes } from '@nuxt/kit'
import { setup, url } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vite-plus/test'
import { openPage } from './page'

const cwd = fileURLToPath(new URL('../fixtures/layers', import.meta.url))

/** The shop has the module, the page and the components. The brand has two components of the same names. */
describe('an app made of layers', async () => {
  await setup({ rootDir: cwd, browser: true })

  it('takes a surface and its presentation from the layer that overrides them', async () => {
    const { page, complaints } = await openPage(url('/'))
    await page.click('#ask')
    expect(await page.textContent('body > .brand-adaptive > .brand h2')).toBe('Delete?')
    expect(await page.locator('.shop, .shop-adaptive').count()).toBe(0)
    await page.click('.brand button')
    await page.waitForSelector('.brand', { state: 'detached' })
    expect(await page.textContent('output')).toBe('false')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('takes a name from the layer that overrides it, and the others from the layer below', async () => {
    const { page, complaints } = await openPage(url('/'))
    await page.click('#ask-by-name')
    expect(await page.textContent('body > .shop-modal > .brand h2')).toBe('By name?')
    await page.click('.brand button')
    await page.waitForSelector('.brand', { state: 'detached' })
    await page.click('#show-by-name')
    expect(await page.textContent('body > .shop-modal > .shop')).toContain('Notice')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('gives a component of the layer below the surface that overrides its own, without an import', async () => {
    const { page, complaints } = await openPage(url('/'))
    const state = async () => (await page.textContent('#state'))?.trim()
    expect(await state()).toBe('false  none')
    await page.click('#remove')
    expect(await page.textContent('body > .shop-modal > .brand h2')).toBe('By import?')
    expect(await state()).toBe('true remove none')
    await page.click('#keep')
    await page.waitForSelector('.brand', { state: 'detached' })
    expect(complaints).toEqual([])
    await page.close()
  })

  it('leaves a name to the browser that this has too', async () => {
    const { page, complaints } = await openPage(url('/'))
    page.on('dialog', (dialog) => void dialog.accept())
    await page.click('#ask-browser')
    expect(await page.textContent('#state')).toContain('true')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('takes the others from the layer below', async () => {
    const { page, complaints } = await openPage(url('/'))
    await page.click('#show')
    expect(await page.textContent('body > .shop-modal > .shop')).toContain('Notice')
    expect(complaints).toEqual([])
    await page.close()
  })
})

it('an app that knows the module through a layer only gets its types', async () => {
  // What `nuxt prepare` does, but beside the build of the other tests
  const buildDir = `${cwd}/.nuxt/test/types`
  const nuxt = await loadNuxt({ cwd, dev: false, overrides: { buildDir, typesDir: buildDir, _prepare: true } as object })
  await buildNuxt(nuxt)
  await writeTypes(nuxt)
  await nuxt.close()
  const vueTsc = createRequire(new URL('../fixtures/basic/package.json', import.meta.url)).resolve('vue-tsc/bin/vue-tsc.js')
  const { stdout } = await promisify(execFile)(process.execPath, [vueTsc, '--noEmit', '-p', `${buildDir}/tsconfig.app.json`])
    .catch((error: { stdout: string }) => error)
  expect(stdout).toBe('')
})
