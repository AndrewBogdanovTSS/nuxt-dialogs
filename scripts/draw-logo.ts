/**
 * Draws the logo and the icon of the playgrounds: `node scripts/draw-logo.ts`. The logo is a board that flies towards
 * the reader. Every line of it is a neon tube: a wide glow, the color and a light core. On a light page it has no glow.
 */
import { mkdirSync, writeFileSync } from 'node:fs'

type Color = 'pink' | 'cyan' | 'green' | 'violet'
interface Tube { d: string, color: Color, width: number, behind?: boolean }
interface Drawing { tubes: Tube[], top?: string }
interface Look { neon: boolean, moves?: boolean, night?: boolean, glow?: number }

const NEON: Record<Color, [tube: string, core: string]> = {
  pink: ['#ff2e9a', '#ffd3ea'], cyan: ['#1fe3ff', '#d6fbff'], green: ['#3dffa2', '#dcffee'], violet: ['#9b6bff', '#e6dcff']
}
const FLAT: Record<Color, string> = { pink: '#e0127d', cyan: '#0092b3', green: '#12a566', violet: '#6b3fe0' }
/** How thick a line is on a light page: only the tube, without the light around it. */
const TUBE = 0.58
const round = (value: number) => Math.round(value * 100) / 100
const rad = (degrees: number) => (degrees * Math.PI) / 180

// The board in space, in degrees and units of its own. The camera is in front of it and above.
const HEADING = rad(-47)
const NOSE_UP = rad(9)
const CAMERA_UP = rad(42)
const CAMERA_AWAY = 420
const LENGTH = 226
const WIDTH = 104
const THICK = 24
const { sin, cos } = Math

/** Where a point of the board is in the picture: `x` goes to the nose, `y` across the board, and `z` up. */
const point = (x: number, y: number, z = 0) => {
  const along = x - LENGTH / 2
  const across = y - 46
  const side = along * cos(HEADING) * cos(NOSE_UP) + across * sin(HEADING) - z * cos(HEADING) * sin(NOSE_UP)
  const depth = along * sin(HEADING) * cos(NOSE_UP) - across * cos(HEADING) - z * sin(HEADING) * sin(NOSE_UP)
  const height = along * sin(NOSE_UP) + z * cos(NOSE_UP)
  const size = CAMERA_AWAY / (CAMERA_AWAY + depth * cos(CAMERA_UP) - height * sin(CAMERA_UP))
  return `${round(-side * size)} ${round(-(height * cos(CAMERA_UP) + depth * sin(CAMERA_UP)) * size)}`
}
const line = (...points: [x: number, y: number][]) => `M${points.map(([x, y]) => point(x, y)).join('L')}`
const arrow = (x: number, deep: number, inset: number, width: number) =>
  line([x, inset], [x + deep, width / 2], [x, width - inset])

/** The outline without a tail: from `far` on the far side, around the nose, to `near` on the near side. */
const outline = (far: number, near: number, { z = 0, length = LENGTH, width = WIDTH, nose = 52 } = {}) => {
  const round = 0.5523 // makes a quarter of an ellipse of a curve
  const [x, half] = [length - nose, width / 2]
  const at = (along: number, across: number) => point(along, across, z)
  return `M${at(far, 0)}L${at(x, 0)}C${at(x + nose * round, 0)} ${at(length, half - half * round)} ${at(length, half)}`
    + `C${at(length, half + half * round)} ${at(x + nose * round, width)} ${at(x, width)}L${at(near, width)}`
}

const top = outline(78, 54)
const board: Drawing = {
  top,
  tubes: [
    { d: outline(130, 54, { z: -THICK }), color: 'violet', width: 9, behind: true },
    { d: top, color: 'pink', width: 12 },
    { d: line([50, 0], [32, 0]), color: 'pink', width: 12 },
    { d: line([26, WIDTH], [8, WIDTH]), color: 'pink', width: 12 },
    { d: line([38, WIDTH / 3], [124, WIDTH / 3]), color: 'cyan', width: 9.5 },
    { d: line([10, (WIDTH * 2) / 3], [96, (WIDTH * 2) / 3]), color: 'green', width: 9.5 },
    { d: arrow(164, 32, 26, WIDTH), color: 'green', width: 10.5 }
  ]
}
/** For 48 pixels and less, where the lines of the board run into each other. */
const small: Drawing = {
  tubes: [
    { d: outline(66, 34, { length: 214, width: 122, nose: 60 }), color: 'pink', width: 20 },
    { d: line([2, 61], [62, 61]), color: 'cyan', width: 18 },
    { d: arrow(122, 38, 30, 122), color: 'green', width: 18 }
  ]
}

const boxOf = ({ tubes }: Drawing) => {
  const points = tubes.flatMap(({ d }) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)] as const))
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)]
  const [x, y] = [Math.min(...xs), Math.min(...ys)]
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y }
}

/** The board goes up and down, leans a little, and its glow breathes. The times differ, so nobody sees a loop. */
const motion = (width: number, height: number, neon: boolean) => {
  const swing = (name: string, seconds: number, from: string, to: string) =>
    `.hb-${name}{animation:hb-${name} ${seconds}s ease-in-out infinite alternate}@keyframes hb-${name}{from{${from}}to{${to}}}`
  return `<style>${swing('float', 2.6, 'transform:translateY(4px)', 'transform:translateY(-4px)')}`
    + `${swing('tilt', 3.7, 'transform:rotate(-1.5deg)', 'transform:rotate(1.5deg)')}.hb-tilt{transform-origin:${width / 2}px ${height / 2}px}`
    + (neon ? swing('far', 1.9, 'opacity:.35', 'opacity:.85') + swing('near', 1.9, 'opacity:.65', 'opacity:.95') : '')
    + '@media (prefers-reduced-motion:reduce){.hb-float,.hb-tilt,.hb-far,.hb-near{animation:none}}</style>'
}

const paint = (tubes: Tube[], neon: boolean) => {
  const path = ({ d, behind }: Tube, color: string, width: number) =>
    `<path d="${d}" stroke="${color}" stroke-width="${round(width)}"${behind ? ' mask="url(#hb-top)"' : ''}/>`
  if (!neon) return tubes.map((tube) => path(tube, FLAT[tube.color], tube.width * TUBE)).join('')
  const glow = (name: string, grow: number, opacity: number) =>
    `<g class="hb-${name}" filter="url(#hb-${name})" opacity="${opacity}">${tubes.map((tube) => path(tube, NEON[tube.color][0], tube.width * grow)).join('')}</g>`
  return glow('far', 2.1, 0.55) + glow('near', 1.5, 0.8)
    + tubes.map((tube) => path(tube, NEON[tube.color][0], tube.width) + path(tube, NEON[tube.color][1], tube.width * 0.38)).join('')
}

/** One file. The drawing is in the middle, and `size` is how wide it gets. */
const svg = (drawing: Drawing, width: number, height: number, size: number, { neon, moves = false, night = false, glow = 1 }: Look) => {
  const box = boxOf(drawing)
  const scale = size / box.width
  const x = width / 2 - (box.x + box.width / 2) * scale
  const y = height / 2 - (box.y + box.height / 2) * scale
  // The filters get no more room than the glow needs: an animation paints it again with each frame
  const room = 44
  const area = `x="${Math.floor(box.x - room)}" y="${Math.floor(box.y - room)}" width="${Math.ceil(box.width + room * 2)}" height="${Math.ceil(box.height + room * 2)}"`
  const blur = (name: string, deviation: number) =>
    `<filter id="hb-${name}" filterUnits="userSpaceOnUse" ${area}><feGaussianBlur stdDeviation="${round(deviation * glow)}"/></filter>`
  // The lower edge ends a little before the outline of the top
  const cut = 12 * (neon ? 1 : TUBE) + 3
  const defs = [
    neon && blur('far', 11) + blur('near', 3.6),
    night && '<radialGradient id="hb-night" cx="50%" cy="38%" r="80%"><stop offset="0" stop-color="#1d1238"/><stop offset="1" stop-color="#07060f"/></radialGradient>',
    drawing.top !== undefined && `<mask id="hb-top" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="#fff"/><path d="${drawing.top}" fill="#000" stroke="#000" stroke-width="${round(cut)}"/></mask>`
  ].filter(Boolean).join('')
  const body = `<g transform="translate(${round(x)} ${round(y)}) scale(${round(scale)})">${paint(drawing.tubes, neon)}</g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${moves ? motion(width, height, neon) : ''}<defs>${defs}</defs>`
    + (night ? `<rect width="${width}" height="${height}" rx="56" fill="url(#hb-night)"/>` : '')
    + `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${moves ? `<g class="hb-tilt"><g class="hb-float">${body}</g></g>` : body}</g></svg>\n`
}

/** Every file with its content. The logo has room around it for its glow and its movement. */
export const drawings = (): Record<string, string> => {
  const logo = (look: Look) => svg(board, 324, 241, 240, look)
  const [dark, light] = [logo({ neon: true, moves: true }), logo({ neon: false, moves: true })]
  return {
    'docs/logo/logo-dark.svg': dark,
    'docs/logo/logo-dark-still.svg': logo({ neon: true }),
    'docs/logo/logo-light.svg': light,
    'docs/logo/logo-light-still.svg': logo({ neon: false }),
    // The playgrounds follow their own switch, so they need both
    'playground/base/app/assets/logo-dark.svg': dark,
    'playground/base/app/assets/logo-light.svg': light,
    'playground/base/public/icon.svg': svg(small, 256, 256, 202, { neon: true, night: true, glow: 0.7 })
  }
}

if (import.meta.main) {
  for (const [path, content] of Object.entries(drawings())) {
    const file = new URL(`../${path}`, import.meta.url)
    mkdirSync(new URL('.', file), { recursive: true })
    writeFileSync(file, content)
  }
}
