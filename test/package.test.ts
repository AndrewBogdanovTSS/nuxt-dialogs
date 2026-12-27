/** Reads `dist/`, which the step `package` builds before the tests run. */
import { readFileSync } from 'node:fs'
import { expect, it } from 'vite-plus/test'

const importsOf = (file: string) =>
  [...readFileSync(new URL(`../dist/${file}`, import.meta.url), 'utf8').matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["']([^"']+)["']/g)]
    .map(([, name]) => name)

it.each(['runtime.mjs', 'runtime.d.mts'])('`%s` imports only `vue`', (file) => {
  expect([...new Set(importsOf(file))]).toEqual(['vue'])
})
