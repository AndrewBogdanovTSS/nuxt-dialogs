/** The rule against the result of `open()` as a condition, in ESLint itself and with the parsers of an app. */
import { createRequire } from 'node:module'
import { describe, expect, it } from 'vite-plus/test'
import plugin from '../src/eslint'

// From a package of its own: the parser needs an older TypeScript than this repository has
const load = createRequire(new URL('fixtures/eslint/package.json', import.meta.url))
const { Linter } = load('eslint') as typeof import('./fixtures/eslint/node_modules/eslint')
const parser = load('vue-eslint-parser')
const typescript = load('@typescript-eslint/parser')

/** The lines with a report. */
const lint = (code: string, filename = 'page.ts') => {
  const messages = new Linter().verify(code, [{
    files: ['**/*.ts', '**/*.vue'],
    languageOptions: { parser, parserOptions: { parser: typescript } },
    plugins: { hoverboard: plugin },
    rules: { 'hoverboard/no-result-as-condition': 'error' }
  }], filename)
  expect(messages.filter(({ fatal }) => fatal)).toEqual([])
  return messages.map(({ line }) => line)
}

const SURFACE = 'const signIn = defineSurface(SignIn); '

describe('reports the result as a condition', () => {
  it.each([
    'if (await signIn.open()) go()',
    'if (!(await signIn.open())) stop()',
    'const isIn = !(await signIn.open())',
    'const isIn = !!(await signIn.open())',
    'await signIn.open() && go()',
    'await signIn.open() || stop()',
    'if (isGuest && await signIn.open()) go()',
    'if (!(isGuest && await signIn.open())) go()',
    'if (isGuest || (await signIn.open() && isOld)) go()',
    'const page = await signIn.open() ? 1 : 2',
    'while (await signIn.open()) go()',
    'do go(); while (await signIn.open())',
    'for (; await signIn.open();) go()',
    'if (await signIn.open({ name: 1 }, { once: true })) go()',
    'if ((await signIn.open()) as boolean) go()',
    'if ((await signIn.open())!) go()',
    'if (await signIn?.open()) go()',
    'if (signIn.open()) go()'
  ])('%s', (code) => {
    expect(lint(SURFACE + code)).toEqual([1])
  })
})

describe('reports a variable that holds the result', () => {
  it.each([
    'const ok = await signIn.open()\nif (ok) go()',
    'const ok = await signIn.open()\nif (!ok) stop()',
    'const ok = await signIn.open()\nconst next = () => ok && go()',
    'let ok = await signIn.open()\nif (ok) go(); ok = await signIn.open()',
    'const later = signIn.open()\nif (await later) go()',
    'signIn.open().then((ok) => {\nif (ok) go() })',
    'signIn.open().then(function (ok) {\nreturn ok ? 1 : 2 })',
    'const later = signIn.open(); later.then((ok) =>\nok && go())'
  ])('%s', (code) => {
    expect(lint(SURFACE + code)).toEqual([2])
  })
})

describe('knows a surface', () => {
  it.each([
    ['from `defineSurface()` at once', 'if (await defineSurface(SignIn).open()) go()'],
    ['from the file with the names', "import { signIn } from '../surfaces'; if (await signIn.open()) go()"],
    ['from the same with an ending', "import { signIn } from '~/surfaces.ts'; if (await signIn.open()) go()"],
    ['from all exports of that file', "import * as surfaces from './surfaces'; if (await surfaces.signIn.open()) go()"],
    ['from an import of Nuxt', "import { signIn } from '#imports'; if (await signIn.open()) go()"],
    ['from an auto-import of Nuxt', 'if (await signIn.open()) go()'],
    ['by its name', "if (await useSurfaces().open('signIn')) go()"],
    ['by its name, with the function alone', "const { open } = useSurfaces(); if (await open('signIn')) go()"],
    ['by its name, with another name for the function', "const { open: ask } = useSurfaces(); if (await ask('signIn')) go()"],
    ['by its name, with all functions', "const surfaces = useSurfaces(); if (await surfaces.open('signIn')) go()"]
  ])('%s', (_how, code) => {
    expect(lint(code)).toEqual([1])
  })
})

describe('passes', () => {
  it.each([
    ['the check of the status', "const ok = await signIn.open(); if (ok.status === 'resolved') go()"],
    ['the check at once', "if ((await signIn.open()).status === 'resolved') go()"],
    ['the status alone', 'const { status } = await signIn.open(); if (status) go()'],
    ['a value of the answer', "const ok = await signIn.open(); if (ok.status === 'resolved' && ok.value) go()"],
    ['the check in `then`', "signIn.open().then((ok) => { if (ok.status === 'resolved') go() })"],
    ['a call that depends on something', 'isGuest && await signIn.open()'],
    ['a branch that opens', 'const ok = isGuest ? await signIn.open() : undefined'],
    ['a variable that can be empty', 'let ok; if (isGuest) ok = await signIn.open(); if (ok) go()'],
    ['a variable that gets something else', 'let ok: unknown = await signIn.open(); ok = false; if (ok) go()'],
    ['a variable that is made of itself', 'let later: unknown = signIn.open(); later = await later; if (later) go()'],
    ['another function of a surface', 'if (signIn.isOpen) signIn.close()'],
    ['another parameter of the same name', 'signIn.open().then((ok) => ok); const check = (ok) => { if (ok) go() }']
  ])('%s', (_what, code) => {
    expect(lint(SURFACE + code)).toEqual([])
  })

  it.each([
    ['`open()` of something else', "import { file } from './file'; if (await file.open()) go()"],
    ['an adapter with the old answer', "import { createTemplatePromise } from './createTemplatePromise'; const dialog = createTemplatePromise(); if (await dialog.start()) go()"],
    ['a parameter', 'const ask = async (dialog) => { if (await dialog.open()) go() }'],
    ['what the browser has', "if (await caches.open('v1')) go(); if (window.open('/')) go(); if (indexedDB.open('db')) go()"],
    ['`open()` alone', "if (open('/')) go()"],
    ['`open` of each in a list', 'for (const { open } of files) if (await open()) go()']
  ])('%s', (_what, code) => {
    expect(lint(code)).toEqual([])
  })
})

it('works in `<script setup>` of a component', () => {
  expect(lint(`<script setup lang="ts">
import SignIn from './SignIn.vue'

const signIn = defineSurface(SignIn)
const ask = async (): Promise<void> => {
  if (await signIn.open()) go()
  const answer = await signIn.open()
  if (answer.status === 'resolved') go()
}
</script>

<template>
  <button @click="ask">Sign in</button>
</template>
`, 'Page.vue')).toEqual([6])
})

it('says what to do', () => {
  const [message] = new Linter().verify('if (await signIn.open()) go()', [{
    languageOptions: { sourceType: 'module' }, plugins: { hoverboard: plugin }, rules: { 'hoverboard/no-result-as-condition': 'error' }
  }])
  expect(message?.message).toBe("This is always true, also when the user has said no: `open()` gives an object. Check `status === 'resolved'`")
})
