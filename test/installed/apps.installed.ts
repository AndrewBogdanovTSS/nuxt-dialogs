import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { chromium } from 'playwright'
import type { Browser } from 'playwright'
import { afterAll, beforeAll, expect, it } from 'vite-plus/test'
import manifest from '../fixtures/basic/package.json' with { type: 'json' }
import { serveApp } from '../vue/serve'
import { cleanUp, install, pack } from './install'

type Installed = Awaited<ReturnType<typeof install>>
let browser: Browser | undefined
let vue: Installed
let nuxt: Installed

beforeAll(async () => {
  const packed = await pack();
  [vue, nuxt, browser] = await Promise.all([
    install('vue-hoverboard-fixture-vue', packed), install('vue-hoverboard-fixture-basic', packed), chromium.launch()
  ])
})
afterAll(async () => {
  await browser?.close()
  cleanUp()
})

const visit = async (address: string) => {
  if (!browser) throw new Error('There is no browser')
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const complaints: string[] = []
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) complaints.push(message.text())
  })
  page.on('pageerror', (error) => complaints.push(String(error)))
  await page.goto(address)
  return { page, complaints }
}

it('brings the skill, and every file that the skill names', () => {
  const skill = readFileSync(join(vue.root, 'node_modules/vue-hoverboard/skills/vue-hoverboard/SKILL.md'), 'utf8')
  const files = skill.match(/node_modules\/vue-hoverboard\/[\w./-]+/g) ?? []
  expect(files.length).toBeGreaterThan(0)
  expect(files.filter((file) => !existsSync(join(vue.root, file)))).toEqual([])
})

it('works in a Vue app that has nothing of Nuxt', async () => {
  expect(vue.has('@nuxt/kit')).toBe(false)
  await vue.start('vue-tsc/bin/vue-tsc.js', '--noEmit')
  const site = await serveApp(vue.root)
  try {
    const { page, complaints } = await visit(site.url('/'))
    await page.waitForSelector('html[data-ready]')
    await page.click('#ask')
    await page.fill('body > .modal [name=name]', 'Ada')
    await page.click('.ask button:text-is("Save")')
    await page.waitForSelector('.ask', { state: 'detached' })
    expect(await page.textContent('output')).toBe('Ada')
    expect(complaints).toEqual([])
  }
  finally {
    site.close()
  }
})

it('works in a Nuxt app that does not name `@nuxt/kit`', async () => {
  expect(Object.keys({ ...manifest.dependencies, ...manifest.devDependencies })).not.toContain('@nuxt/kit')
  await nuxt.start('nuxt/bin/nuxt.mjs', 'build')
  await nuxt.start('vue-tsc/bin/vue-tsc.js', '--build', '--noEmit')
  const server = spawn(process.execPath, [join(nuxt.root, '.output/server/index.mjs')], { env: { ...process.env, PORT: '0', HOST: '127.0.0.1' } })
  try {
    const address = await new Promise<string>((resolve, reject) => {
      let said = ''
      const listen = (text: Buffer) => {
        said += String(text)
        const found = /http:\/\/[\w.:[\]]+/.exec(said)?.[0]
        if (found) resolve(found)
      }
      server.stdout.on('data', listen)
      server.stderr.on('data', listen)
      server.on('exit', () => reject(new Error(`The server has stopped: ${said}`)))
    })
    const { page, complaints } = await visit(address)
    await page.waitForFunction(() => (window as { useNuxtApp?: () => { isHydrating?: boolean } }).useNuxtApp?.().isHydrating === false)
    await page.click('#ask')
    await page.waitForSelector('text=Delete?')
    await page.keyboard.press('Escape')
    await page.click('#close')
    await expect.poll(() => page.textContent('output')).toBe('close')
    expect(complaints).toEqual([])
  }
  finally {
    // Windows keeps its files until it has ended
    const ended = new Promise((resolve) => server.once('close', resolve))
    server.kill()
    await ended
  }
})
