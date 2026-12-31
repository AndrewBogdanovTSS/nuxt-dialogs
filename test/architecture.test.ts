/** The page about the parts of the package draws its files and what each one uses. Here the drawing meets the files. */
import { readdirSync, readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { expect, it } from 'vite-plus/test'
import { groups } from '../playground/base/app/architecture'

const src = new URL('../src/', import.meta.url)
const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).map((file) => file.replaceAll('\\', '/')).filter((file) => file.endsWith('.ts'))

/** The files that this one needs while it runs, so without those that give it only types. */
const usedBy = (file: string) => [...readFileSync(new URL(file, src), 'utf8').matchAll(/^(?:import|export) \{[^}]*\} from '(\.[^']+)'/gm)]
  .map(([, path = '']) => `${posix.join(posix.dirname(file), path)}.ts`)

it('the page about the parts shows every file of `src/`, and what each one uses', () => {
  const drawn = Object.values(groups).flat()
  // An object would hide a file that is drawn twice
  expect(drawn).toHaveLength(files.length)
  expect(Object.fromEntries(drawn.map(({ file, uses }) => [file, [...uses].sort()])))
    .toEqual(Object.fromEntries(files.map((file) => [file, [...new Set(usedBy(file))].sort()])))
})
