/**
 * Fails when something that an app can use is in no documentation, or on no page of the playground. The names come
 * from the package itself, so a new export, option or type of presentation counts from its first commit on.
 */
import { globSync, readFileSync } from 'node:fs'
import process from 'node:process'
import * as entry from '../dist/index.mjs'

const read = (file: string) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
const all = (...patterns: string[]) => globSync(patterns).map(read).join('\n')

const docs = all('README.md', 'docs/*.md')
/** Without the names that a page only talks about. */
const playground = all('playground/base/{app,layers}/**/*.{vue,ts}', 'playground/base/nuxt.config.ts').replaceAll(/<code>.*?<\/code>/g, '')
const pages = all('playground/base/app/pages/presentations/*.vue')

/** The members of an interface, without those that are written on more than one line inside of it. */
const members = (file: string, name: string) => {
  const body = new RegExp(`^export interface ${name}\\b[^\\n]*\\{\\n([\\s\\S]*?)^\\}`, 'm').exec(read(`src/${file}`))?.[1]
  const found = [...(body ?? '').matchAll(/^ {2}(?:readonly )?'?([\w:]+)'?\??:/gm)].map(([, member = '']) => member)
  if (found.length === 0) throw new Error(`src/${file} has no interface ${name} with members`)
  return found
}
/** The words of a type such as `'stack' | 'replace'`. */
const words = (file: string, name: string) => {
  const line = new RegExp(`^export type ${name} = (.+)$`, 'm').exec(read(`src/${file}`))?.[1]
  const found = [...(line ?? '').matchAll(/'(\w+)'/g)].map(([, word = '']) => word)
  if (found.length === 0) throw new Error(`src/${file} has no type ${name} with words`)
  return found
}
const kebab = (name: string) => name.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

interface Use { what: string, documented: RegExp, shown?: RegExp }
const exported = Object.keys(entry).map((name): Use =>
  ({ what: `the export ${name}`, documented: new RegExp(`\\b${name}\\b`), shown: new RegExp(`\\b${name}\\b`) }))
/** An option stands before a colon, or alone between two commas. */
const options = (of: string, names: string[]) => names.map((name): Use =>
  ({ what: `the option ${name} of ${of}`, documented: new RegExp(`\`${name}\`|\\b${name}:|\\{ ${name}[ ,]`), shown: new RegExp(`\\b${name}(?::|\\n| ?[,}])`) }))
const attributes = members('core/surface-host.ts', 'SurfaceHostProps').filter((name) => !name.includes(':')).map((name): Use => {
  const text = name === 'open' ? 'v-model:open' : name === 'onResult' ? '@result' : name === 'keepMounted' ? 'keep-mounted' : `:${kebab(name)}=`
  return { what: `\`${text}\` of <SurfaceHost>`, documented: new RegExp(text), shown: new RegExp(text) }
})
const uses: Use[] = [
  ...exported,
  ...options('defineSurface()', members('core/types.ts', 'SurfaceOptions')),
  ...options('the module', members('nuxt.ts', 'ModuleOptions')),
  ...options('createHoverboard()', ['router', 'surfaces', 'onOpen', 'onClose']),
  ...attributes,
  ...words('core/stack.ts', 'SurfaceMode').map((word) => ({ what: `the mode ${word}`, documented: new RegExp(`'${word}'`), shown: new RegExp(`'${word}'`) })),
  ...words('core/stack.ts', 'DismissReason').map((word) => ({ what: `the reason ${word}`, documented: new RegExp(`\\| \`${word}\` +\\|`) })),
  ...members('core/context.ts', 'SurfaceContext').map((name) =>
    ({ what: `${name} of useSurfaceContext()`, documented: new RegExp(`\\| \`${name}(?:\\(\\w*\\))?\` +\\|`), shown: new RegExp(`\\{[^}]*\\b${name}\\b[^}]*\\} = useSurfaceContext`) }))
]

/** What no page can show, and why. The documentation has these too. */
const NOT_SHOWN: Record<string, string> = {
  'the export createHoverboard': 'the module calls it, and the playground is a Nuxt app. `test/fixtures/vue` uses it',
  'the export beginNavigation': 'for the guards of an app without Nuxt',
  'the export setLeaving': 'the module calls it',
  'the export dismissAll': 'the module calls it',
  'the option router of createHoverboard()': 'the module gives it',
  'the option onOpen of createHoverboard()': 'in Nuxt it is the hook surface:open, and that has a page',
  'the option onClose of createHoverboard()': 'in Nuxt it is the hook surface:close, and that has a page',
  'isActive of useSurfaceContext()': 'only for a focus trap that an app writes itself. The browser and `reka-ui` know it without'
}

const problems = uses.flatMap(({ what, documented, shown }) => {
  const isShown = !shown || shown.test(playground)
  return [
    ...(documented.test(docs) ? [] : [`Nothing documents ${what}`]),
    ...(!isShown && !(what in NOT_SHOWN) ? [`No page of the playground shows ${what}`] : []),
    ...(shown && isShown && what in NOT_SHOWN ? [`The playground does show ${what}: take it off the list in this script`] : [])
  ]
})
for (const what of Object.keys(NOT_SHOWN)) {
  if (!uses.some((use) => use.what === what)) problems.push(`There is no ${what} any more: take it off the list in this script`)
}

// The table in the record says which types of presentations there are
const record = /^\| Type [\s\S]*?\n\n/m.exec(read('docs/decisions/0007-presentation-contract.md'))?.[0] ?? ''
const types = [...record.matchAll(/^\| ([A-Z][\w ]*?) +\|/gm)].map(([, name = '']) => name).filter((name) => name !== 'Type')
if (types.length === 0) throw new Error('DEC-0007 has no table of the types')
for (const type of types) {
  if (!new RegExp(`^## ${type}$`, 'm').test(read('docs/presentations.md'))) problems.push(`docs/presentations.md has no section "${type}"`)
  if (!pages.includes(`title="${type}"`)) problems.push(`No page of the playground has the title "${type}"`)
}

for (const problem of problems) console.error(problem)
console.log(`${uses.length} thing(s) to use and ${types.length} type(s) of presentations looked up, ${problems.length} problem(s)`)
if (problems.length > 0) process.exitCode = 1
