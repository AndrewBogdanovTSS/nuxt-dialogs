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

  it('lets the board float above its shadow, and the board is hit once in a loop', () => {
    for (const path of logos.filter(moving)) {
      const drawing = files[path] ?? ''
      // The hole of the board is around the shadow and does not move with it
      expect(drawing).toMatch(/<g mask="url\(#hb-top\)"><rect [^>]*><g class="hb-shadow">/)
      expect(drawing).toContain('hb-cast')
      const floating = [...drawing.matchAll(/<g class="hb-float">(.*?)<\/g><\/g>/g)].map(([, content = '']) => content)
      expect(floating.length).toBeGreaterThan(0)
      for (const content of floating) expect(content).not.toContain('hb-cast')
      const loop = (name: string) => new RegExp(`\\.hb-${name}\\{[^}]*animation:hb-${name} ([\\d.]+s)`).exec(drawing)?.[1]
      expect(loop('flash')).toBe(loop('float'))
      expect(loop('cast')).toBe(loop('float'))
      expect(/@keyframes hb-flash\{(.*?)\}\}/.exec(drawing)?.[1]?.match(/opacity:1\b/g)).toHaveLength(1)
    }
  })

  it('keeps the shadow under the board, and the higher the board, the fainter the shadow', () => {
    for (const path of logos.filter(moving)) {
      const framesOf = (name: string, value: RegExp) => {
        const frames = new RegExp(`@keyframes hb-${name}\\{((?:[^{}]+\\{[^}]*\\})+)\\}`).exec(files[path] ?? '')?.[1] ?? ''
        return [...frames.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, at, css = '']) => ({ at, values: (value.exec(css) ?? []).slice(1).map(Number) }))
      }
      const place = /translate\(([-\d.]+)px,([-\d.]+)px\)/
      const [board, shadow, light] = [framesOf('float', place), framesOf('cast', place), framesOf('shadow', /opacity:([\d.]+)/)]
      expect(board.length).toBeGreaterThan(0)
      // The same moments and the same way ahead: the shadow is never late
      expect(shadow.map(({ at, values }) => [at, values[0]])).toEqual(board.map(({ at, values }) => [at, values[0]]))
      expect(light.map(({ at }) => at)).toEqual(board.map(({ at }) => at))
      const heights = board.map(({ values }, index) => ({ high: (shadow[index]?.values[1] ?? 0) - (values[1] ?? 0), opacity: light[index]?.values[0] ?? 0 }))
      const faint = heights.sort((one, other) => one.high - other.high).map(({ opacity }) => opacity)
      expect(faint).toEqual([...faint].sort((one, other) => other - one))
      expect(faint.at(-1)).toBeLessThan(1)
    }
  })

  it('has a soft shadow that fades out, and leaves room for its blur', () => {
    for (const path of logos) {
      const drawing = files[path] ?? ''
      const gradients = [...drawing.matchAll(/<(?:linear|radial)Gradient id="(hb-[^"]+)"[^>]*>(.*?)<\/\w+>/g)]
      expect(gradients.length).toBeGreaterThan(0)
      for (const [, id, stops] of gradients) {
        expect(stops).toContain('stop-opacity="0"')
        expect(drawing).toMatch(new RegExp(`<g filter="url\\(#hb-(?:low|high)\\)">(?:<g class="hb-cast">)?(?:<path [^>]*>)*?<path [^>]*fill="url\\(#${id}\\)"`))
      }
      // WebKit cuts what has a mask at the box of its content, without the blur. A rectangle as big as the mask makes the box bigger
      const area = /<mask id="hb-top"[^>]* (x="[^>]*")>/.exec(drawing)?.[1]
      expect(area).toBeDefined()
      expect(drawing).toContain(`<g mask="url(#hb-top)"><rect ${area}/>`)
    }
  })

  it('has lines that get thinner in the distance', () => {
    const place = String.raw`(-?[\d.]+) (-?[\d.]+)`
    // A straight line: along one side, around its end, and back along the other side
    const line = new RegExp(String.raw`M${place}L${place}A\S+ \S+ 0 0 0 ${place}L${place}A`, 'g')
    for (const path of logos) {
      const lines = [...(files[path] ?? '').matchAll(line)].map((match) => match.slice(1).map(Number))
      expect(lines.length).toBeGreaterThan(0)
      for (const [ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0, dx = 0, dy = 0] of lines) {
        const [first, last] = [{ down: ay + dy, width: Math.hypot(ax - dx, ay - dy) }, { down: by + cy, width: Math.hypot(bx - cx, by - cy) }]
        // What is lower in the picture is closer to the reader
        const [far, near] = first.down < last.down ? [first, last] : [last, first]
        expect(near.width).toBeGreaterThan(far.width)
      }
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
