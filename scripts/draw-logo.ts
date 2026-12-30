/**
 * Draws the logo and the icon of the playgrounds: `node scripts/draw-logo.ts`. The logo is a board that flies towards
 * the reader. Every line of it is a neon tube: a wide glow, the color and a light core. On a light page it has no glow.
 * In the version that moves only the board floats. Its shadow stays, and rays of light fly around the board.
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
const NOSE = 52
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
const outline = (far: number, near: number, { z = 0, length = LENGTH, width = WIDTH, nose = NOSE } = {}) => {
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

/** Light that flies past the board. `off` is how far from the middle it comes in, and `long` is how long it is. */
interface Ray { off: number, color: Color, width: number, long: number }
/** This one comes in at the middle, hits the nose and splits. It comes once in a loop. */
const HIT: Ray = { off: 0, color: 'cyan', width: 5, long: 90 }
/** These fly by all the time: `times` in a loop. `at` is where on its way a ray begins, from 0 to 1. */
const STREAM: (Ray & { times: number, at: number })[] = [
  { off: 12, color: 'green', width: 3.8, long: 72, times: 8, at: 0.5 },
  { off: -13, color: 'violet', width: 3.8, long: 72, times: 8, at: 0.1 },
  { off: 28, color: 'violet', width: 3.4, long: 60, times: 9, at: 0.15 },
  { off: -30, color: 'green', width: 3.4, long: 60, times: 9, at: 0.65 },
  { off: 48, color: 'cyan', width: 3, long: 44, times: 10, at: 0.8 },
  { off: -52, color: 'cyan', width: 3, long: 44, times: 10, at: 0.35 }
]
/** How close a ray comes to the middle of the outline. */
const GAP = 12
/** Where a way begins and ends, both outside of the picture. */
const AHEAD = 150
const BEHIND = 330
/** Where a way has a point, seen from the middle of the nose. The steps are small where it bends the most. */
const ANGLES = [0, 2, 2.5, 3.2, 4, 5, 6.5, 8, 10, 12.5, 15, 17.5, 20, 22.5, 25, ...Array.from({ length: 13 }, (_, index) => 30 + index * 5)]

/** The way of a ray: like air around a cylinder, as wide as the nose, and then straight along the `side` of the board. */
const way = (off: number, side: 1 | -1) => {
  const radius = WIDTH / 2 + GAP
  const around = ANGLES.map((angle): [x: number, y: number] => {
    const far = off && off / sin(rad(angle))
    const away = (far + Math.hypot(far, radius * 2)) / 2
    return [away * cos(rad(angle)), away * sin(rad(angle))]
  }).filter(([x]) => x < AHEAD)
  const begin: [x: number, y: number] = [AHEAD, off / (1 - (radius / AHEAD) ** 2)]
  const [, beside] = around.at(-1) ?? [0, radius]
  return `M${[begin, ...around, [-BEHIND, beside] as const].map(([x, y]) => point(LENGTH - NOSE + x, WIDTH / 2 + side * y)).join('L')}`
}
/** How long the first `count` parts of a way are, or all of it. */
const lengthOf = (d: string, count = Infinity) => {
  const points = d.slice(1).split('L').map((pair) => pair.split(' ').map(Number))
  return points.slice(1, count + 1).reduce((sum, [x = 0, y = 0], index) => sum + Math.hypot(x - (points[index]?.[0] ?? 0), y - (points[index]?.[1] ?? 0)), 0)
}

/** The loop in seconds, and when the ray hits the nose, in percent of it. */
const LOOP = 6.3
const HIT_AT = 62

/**
 * The board floats, ducks and shoots ahead. Then it flies in a stream of rays, one of them hits it, and it comes back.
 * The higher the board, the fainter its shadow.
 */
const motion = (x: number, y: number, neon: boolean) => {
  const loop = (name: string, frames: string, rest = '') =>
    `.hb-${name}{${rest}animation:hb-${name} ${LOOP}s ease-in-out infinite}@keyframes hb-${name}{${frames}}`
  const breathe = (name: string, from: number, to: number) =>
    `.hb-${name}{animation:hb-${name} 1.9s ease-in-out infinite alternate}@keyframes hb-${name}{from{opacity:${from}}to{opacity:${to}}}`
  const move = (at: string, right: number, down: number) => `${at}{transform:translate(${right}px,${down}px)}`
  const middle = way(0, 1)
  const [begin, end] = [`stroke-dashoffset:${HIT.long}px`, `stroke-dashoffset:-${Math.ceil(lengthOf(middle))}px`]
  return '<style>'
    + loop('float', move('0%,to', 0, 1) + move('22%', 0, -8) + move('42%', 5, 1) + move('55%', -9, -15) + move(`${HIT_AT}%`, -9, -15.5)
      + move(`${HIT_AT + 1.6}%`, -2, -19) + move(`${HIT_AT + 9}%`, -8, -16.5) + move('86%', -7, -17))
    + loop('tilt', `0%,to{transform:rotate(0)}42%{transform:rotate(-1.5deg)}55%,${HIT_AT}%{transform:rotate(3deg)}${HIT_AT + 1.6}%{transform:rotate(1.2deg)}${HIT_AT + 9}%{transform:rotate(2.8deg)}86%{transform:rotate(2deg)}`, `transform-origin:${round(x)}px ${round(y)}px;`)
    + loop('shadow', '0%,to{opacity:1}22%{opacity:.65}42%{opacity:1}55%{opacity:.36}86%{opacity:.3}')
    + loop('rays', '0%,45%{opacity:0}51%,86%{opacity:1}94%,to{opacity:0}', 'opacity:0;')
    + loop('flash', `0%,${HIT_AT - 0.3}%{opacity:0}${HIT_AT + 0.6}%{opacity:1}${HIT_AT + 8}%,to{opacity:0}`, 'opacity:0;')
    + loop('hit', `0%,${HIT_AT - 3}%{${begin};animation-timing-function:linear}${HIT_AT}%{stroke-dashoffset:${round(HIT.long - lengthOf(middle, 1))}px;animation-timing-function:cubic-bezier(.4,.22,.7,1)}${HIT_AT + 12}%,to{${end}}`)
    + '.hb-ray{animation:hb-ray 1s linear infinite}@keyframes hb-ray{from{stroke-dashoffset:var(--from)}to{stroke-dashoffset:var(--to)}}'
    + (neon ? breathe('far', 0.35, 0.85) + breathe('near', 0.65, 0.95) : '')
    + '@media (prefers-reduced-motion:reduce){[class]{animation:none}}</style>'
}

const path = ({ d, behind }: Tube, color: string, width: number) =>
  `<path d="${d}" stroke="${color}" stroke-width="${round(width)}"${behind ? ' mask="url(#hb-top)"' : ''}/>`
const glowOf = (tubes: Tube[]) => {
  const glow = (name: string, grow: number, opacity: number) =>
    `<g class="hb-${name}" filter="url(#hb-${name})" opacity="${opacity}">${tubes.map((tube) => path(tube, NEON[tube.color][0], tube.width * grow)).join('')}</g>`
  return glow('far', 2.1, 0.55) + glow('near', 1.5, 0.8)
}
const linesOf = (tubes: Tube[], neon: boolean) => tubes.map((tube) => neon
  ? path(tube, NEON[tube.color][0], tube.width) + path(tube, NEON[tube.color][1], tube.width * 0.38)
  : path(tube, FLAT[tube.color], tube.width * TUBE)).join('')
const paint = (tubes: Tube[], neon: boolean) => (neon ? glowOf(tubes) : '') + linesOf(tubes, neon)

const group = (name: string, content: string) => `<g class="hb-${name}">${content}</g>`
/** What moves with the board. */
const aboard = (content: string) => group('tilt', group('float', content))

const paintRays = (neon: boolean) => {
  // A blur for every ray is too much work for each frame, so its glow is two wide lines
  const ray = ({ off, color, width }: Ray, d: string, attributes: string) => {
    const id = `hb-${off}`
    const line = (stroke: string, wide: number, opacity = 1) =>
      `<use href="#${id}" stroke="${stroke}" stroke-width="${round(wide)}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`
    const [tube, core] = NEON[color]
    const lines = neon ? line(tube, width * 2.7, 0.16) + line(tube, width * 1.7, 0.3) + line(tube, width) + line(core, width * 0.4) : line(FLAT[color], width * TUBE)
    return `<g ${attributes}><defs><path id="${id}" d="${d}"/></defs>${lines}</g>`
  }
  return ray(HIT, way(0, 1) + way(0, -1), `class="hb-hit" stroke-dasharray="${HIT.long} 999"`) + STREAM.map((one) => {
    const d = way(Math.abs(one.off), one.off > 0 ? 1 : -1)
    const seconds = LOOP / one.times
    const style = `--from:${one.long}px;--to:-${Math.ceil(lengthOf(d))}px;animation-duration:${round(seconds)}s;animation-delay:-${round(one.at * seconds)}s`
    return ray(one, d, `class="hb-ray" stroke-dasharray="${one.long} 999" style="${style}"`)
  }).join('')
}

/** The light of the hit: in front of the nose, and on the nose itself. */
const flash = (radius: number, wide: number, more: string) => {
  const points = Array.from({ length: 17 }, (_, index) => rad((index / 8 - 1) * wide))
  return `<path d="M${points.map((angle) => point(LENGTH - NOSE + radius * cos(angle), WIDTH / 2 + radius * sin(angle))).join('L')}" ${more}/>`
}
const paintMoving = (tubes: Tube[], neon: boolean) => {
  const [shadow, top] = [tubes.filter(({ behind }) => behind), tubes.filter(({ behind }) => !behind)]
  const wave = flash(WIDTH / 2 + GAP, 58, neon ? `stroke="${NEON.cyan[0]}" stroke-width="11" filter="url(#hb-near)"` : `stroke="${FLAT.cyan}" stroke-width="4" opacity=".5"`)
  const spark = `<g stroke="${neon ? '#fff' : '#ff7cc0'}" stroke-width="${neon ? 7 : 4}">${[[58, 0.35], [42, 0.5], [24, 1]].map(([wide = 0, opacity]) => flash(WIDTH / 2, wide, `opacity="${opacity}"`)).join('')}</g>`
  // The core of the shadow fades twice, so what is left of it is violet and not grey
  const lines = ({ d, color, width }: Tube) => `${path({ d, color, width, behind: true }, NEON[color][0], width)}${group('shadow', path({ d, color, width, behind: true }, NEON[color][1], width * 0.38))}`
  return (neon ? group('shadow', glowOf(shadow)) + aboard(glowOf(top)) : '')
    + group('shadow', neon ? shadow.map(lines).join('') : linesOf(shadow, neon))
    + `<g mask="url(#hb-edge)">${aboard(group('flash', wave) + group('rays', paintRays(neon)))}</g>`
    + aboard(linesOf(top, neon) + group('flash', spark))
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
  const hole = `<path d="${drawing.top}" fill="#000" stroke="#000" stroke-width="${round(cut)}"/>`
  // The rays end softly before the edge of the picture
  const inset = 16 / scale
  const [wide, high] = [width / scale, height / scale]
  const [left, up] = [box.x + box.width / 2 - wide / 2, box.y + box.height / 2 - high / 2]
  const picture = (less: number) => `x="${round(left + less)}" y="${round(up + less)}" width="${round(wide - less * 2)}" height="${round(high - less * 2)}"`
  const defs = [
    neon && blur('far', 11) + blur('near', 3.6),
    night && '<radialGradient id="hb-night" cx="50%" cy="38%" r="80%"><stop offset="0" stop-color="#1d1238"/><stop offset="1" stop-color="#07060f"/></radialGradient>',
    drawing.top !== undefined && `<mask id="hb-top" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="#fff"/>${moves ? aboard(hole) : hole}</mask>`,
    moves && `<filter id="hb-soft"><feGaussianBlur stdDeviation="6"/></filter><mask id="hb-edge" maskUnits="userSpaceOnUse" ${picture(0)}><rect ${picture(inset)} rx="30" fill="#fff" filter="url(#hb-soft)"/></mask>`
  ].filter(Boolean).join('')
  const body = `<g transform="translate(${round(x)} ${round(y)}) scale(${round(scale)})">${(moves ? paintMoving : paint)(drawing.tubes, neon)}</g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${moves ? motion(box.x + box.width / 2, box.y + box.height / 2, neon) : ''}<defs>${defs}</defs>`
    + (night ? `<rect width="${width}" height="${height}" rx="56" fill="url(#hb-night)"/>` : '')
    + `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>\n`
}

/** Every file with its content. The logo has room around it for its glow, its movement and the rays. */
export const drawings = (): Record<string, string> => {
  const logo = (look: Look) => svg(board, 400, 268, 240, look)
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
