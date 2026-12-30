/** What an app gets when it installs the package. Reads `dist/`, which the step `package` builds first. */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vite-plus/test'
import manifest from '../package.json' with { type: 'json' }

const importsOf = (file: string) => [...new Set(
  [...readFileSync(new URL(`../dist/${file}`, import.meta.url), 'utf8').matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["']([^"']+)["']/g)]
    .map(([, name]) => name)
)]

describe('the package', () => {
  it('has one entry for Vue, one for Nuxt and one for ESLint', () => {
    expect(Object.keys(manifest.exports)).toEqual(['.', './nuxt', './eslint', './package.json'])
  })

  it.each(['index.mjs', 'index.d.mts'])('imports only `vue` in `%s`, the entry for Vue', (file) => {
    expect(importsOf(file)).toEqual(['vue'])
  })

  it.each(['eslint.mjs', 'eslint.d.mts'])('imports nothing in `%s`, the entry for ESLint', (file) => {
    expect(importsOf(file)).toEqual([])
  })

  it('brings nothing along, and only asks for `@nuxt/kit` when an app has it', () => {
    expect(manifest).not.toHaveProperty('dependencies')
    expect(Object.keys(manifest.peerDependencies)).toEqual(['@nuxt/kit', 'vue'])
    expect(manifest.peerDependenciesMeta).toEqual({ '@nuxt/kit': { optional: true } })
  })

  // With `provenance` here, npm refuses to publish from a computer. A trusted workflow gets it without that.
  it('can be published by hand', () => {
    expect(manifest.publishConfig).toEqual({ access: 'public' })
  })
})
