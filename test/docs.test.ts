/** The documentation shows components of the playground, and people copy them from there. */
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vite-plus/test'

const page = new URL('../docs/presentations.md', import.meta.url)
const read = (file: URL) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
const text = read(page)

/** A link to a file on a line of its own, and the code of that file in the block below. */
const shown = [...text.matchAll(/^\[`[^`]+`\]\(([^)]+)\)\n\n```(?:vue|ts)\n([\s\S]*?)^```$/gm)]
  .map(([, path = '', code = '']) => ({ path, code }))

describe('`docs/presentations.md`', () => {
  it.each(shown)('shows `$path` as it is', ({ path, code }) => {
    expect(code).toBe(read(new URL(path, page)))
  })

  it('names the file of every component that it shows', () => {
    const components = shown.filter(({ path }) => path.endsWith('.vue'))
    expect(components.length).toBeGreaterThan(0)
    expect(text.match(/^```vue$/gm)).toHaveLength(components.length)
  })

  it('has no link to a file that is gone', () => {
    const paths = [...text.matchAll(/\]\((?!https?:|#)([^)#]+)/g)].map(([, path = '']) => path)
    expect(paths.filter((path) => !existsSync(new URL(path, page)))).toEqual([])
  })
})
