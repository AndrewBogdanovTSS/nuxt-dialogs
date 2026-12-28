/** The logo in the README, and the files that `scripts/draw-logo.ts` writes. */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vite-plus/test'
import { drawings } from '../scripts/draw-logo'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const files = drawings()
const logos = Object.keys(files).filter((path) => path.startsWith('docs/logo/'))
const moving = (path: string) => files[path]?.includes('@keyframes')

describe('the logo', () => {
  it.each(Object.keys(files))('`%s` is what the script draws', (path) => {
    expect(read(path)).toBe(files[path])
  })

  // npm shows the README too, and has no file of the repository next to it
  it('has a whole address in the README, for every version of it', () => {
    const start = 'https://raw.githubusercontent.com/AndrewBogdanovTSS/vue-hoverboard/main/'
    const shown = [...read('README.md').matchAll(/(?:src|srcset)="([^"]+)"/g)].map(([, address = '']) => address)
    expect(new Set(shown)).toEqual(new Set(logos.map((path) => start + path)))
  })

  it('stands still for a reader who asks for less motion, also when the page has only one version', () => {
    expect(logos.filter(moving)).toEqual(['docs/logo/logo-dark.svg', 'docs/logo/logo-light.svg'])
    for (const path of logos.filter(moving)) expect(files[path]).toContain('@media (prefers-reduced-motion:reduce)')
    const sources = [...read('README.md').matchAll(/<source media="([^"]+)" srcset="[^"]+\/([^"/]+)">/g)].map(([, media, file]) => [media, file])
    expect(sources).toEqual([
      ['(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)', 'logo-dark-still.svg'],
      ['(prefers-reduced-motion: reduce)', 'logo-light-still.svg'],
      ['(prefers-color-scheme: dark)', 'logo-dark.svg']
    ])
  })
})
