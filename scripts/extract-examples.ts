/**
 * Writes the code of the documentation into files, so that `vue-tsc` can read it. A block that begins with a comment
 * with a file name gets that name, and others can import it. The other names come from the line in the page.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const PAGES = ['README.md', 'docs/presentations.md', 'docs/testing.md', 'docs/migration.md', 'skills/vue-hoverboard/SKILL.md']
const path = (name: string) => fileURLToPath(new URL(`../${name}`, import.meta.url))
const OUT = 'test/examples/generated'

const written = new Set<string>()
rmSync(path(OUT), { recursive: true, force: true })
mkdirSync(path(OUT))
for (const page of PAGES) {
  const text = readFileSync(path(page), 'utf8').replaceAll('\r\n', '\n')
  for (const { index, 1: language, 2: code = '' } of text.matchAll(/^```(ts|vue|vue-html)\n([\s\S]*?)^```$/gm)) {
    // `test/docs.test.ts` holds a block below the link to its file to that file. Its types have a check there: in the
    // playground, or here in `around/`
    if (/\]\([^)]+\)\n\n$/.test(text.slice(0, index))) continue
    const line = text.slice(0, index).split('\n').length
    const named = /^(?:\/\/|<!--) ([\w.]+)/.exec(code)?.[1]
    const extension = language === 'ts' ? 'ts' : 'vue'
    const file = named && !written.has(named) ? named : `${page.replace(/\W/g, '-')}-line-${line}.${extension}`
    written.add(file)
    writeFileSync(path(`${OUT}/${file}`), language === 'vue-html' ? `<template>\n${code}</template>\n` : language === 'ts' ? `${code}\nexport {}\n` : code)
  }
}
console.log(`${written.size} example(s): ${[...written].join(', ')}`)
