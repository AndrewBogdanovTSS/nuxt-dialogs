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

  // A path and no address: so a branch shows its own files. GitHub and npm make an address of it.
  it('is in the README, with a path for every version of it', () => {
    const shown = [...read('README.md').matchAll(/(?:src|srcset)="([^"]+)"/g)].map(([, path = '']) => path)
    expect(new Set(shown)).toEqual(new Set(logos))
  })

  it('lets only the board float: its shadow keeps its place, and the board is hit once in a loop', () => {
    for (const path of logos.filter(moving)) {
      const drawing = files[path] ?? ''
      // Only the shadow has this mask on its line
      const shadow = /<path [^>]*mask="url\(#hb-top\)"/
      expect(drawing).toMatch(new RegExp(`<g class="hb-shadow">(?:<g [^>]*>)?${shadow.source}`))
      const floating = [...drawing.matchAll(/<g class="hb-float">(.*?)<\/g><\/g>/g)].map(([, content = '']) => content)
      expect(floating.length).toBeGreaterThan(0)
      for (const content of floating) expect(content).not.toMatch(shadow)
      const loop = (name: string) => new RegExp(`\\.hb-${name}\\{[^}]*animation:hb-${name} ([\\d.]+s)`).exec(drawing)?.[1]
      expect(loop('flash')).toBe(loop('float'))
      expect(/@keyframes hb-flash\{(.*?)\}\}/.exec(drawing)?.[1]?.match(/opacity:1\b/g)).toHaveLength(1)
    }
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
