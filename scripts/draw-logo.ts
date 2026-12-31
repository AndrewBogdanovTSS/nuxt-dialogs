/**
 * Draws the logo and the icon of the playgrounds: `node scripts/draw-logo.ts`. The logo is a board that flies towards
 * the reader. Every line of it is a neon tube: a wide glow, the color and a light core. On a light page it has no glow.
 * A line gets thinner in the distance, so it is a filled shape and not a stroke.
 * Its shadow is a soft line on the ground. In the version that moves the board floats above it, and rays of light fly
 * around the board.
 */
import { mkdirSync, writeFileSync } from 'node:fs'

type Color = 'pink' | 'cyan' | 'green' | 'violet'
/** A place in the picture, and how big a thing is there. */
interface Spot { right: number, down: number, size: number }
/** The two ends of a line, or the four points of a curve. */
type Piece = Spot[]
interface Tube { pieces: Piece[], color: Color, width: number }
interface Drawing { tubes: Tube[], shadow?: Tube }
interface Look { neon: boolean, moves?: boolean, night?: boolean, glow?: number }

const NEON: Record<Color, [tube: string, core: string]> = {
  pink: ['#ff2e9a', '#ffd3ea'], cyan: ['#1fe3ff', '#d6fbff'], green: ['#3dffa2', '#dcffee'], violet: ['#9b6bff', '#e6dcff']
}
const FLAT: Record<Color, string> = { pink: '#e0127d', cyan: '#0092b3', green: '#12a566', violet: '#6b3fe0' }
/** How thick a line is on a light page: only the tube, without the light around it. */
const TUBE = 0.58
const round = (value: number) => Math.round(value * 100) / 100
const rad = (degrees: number) => (degrees * Math.PI) / 180

// The board in space, in degrees and units of its own. The camera is in front of it, a little above, and close: so the
// board comes out of the distance.
const HEADING = rad(-60)
const NOSE_UP = rad(10)
const CAMERA_UP = rad(30)
const CAMERA_AWAY = 270
const LENGTH = 279
const WIDTH = 104
const THICK = 24
const NOSE = 52
/** How big a thing is where a line has the width that it is given. Closer to the reader the line is thicker, and in the distance thinner. */
const FULL = 1.2
/** What the camera looks at. It is as far from the nose for every length, so a longer board goes deeper into the distance. */
const CENTER = LENGTH - 113
const { sin, cos } = Math

/** A point of the board in the picture, and how big a thing is there: `x` goes to the nose, `y` across the board, and `z` up. */
const place = (x: number, y: number, z = 0): Spot => {
  const along = x - CENTER
  const across = y - 46
  const side = along * cos(HEADING) * cos(NOSE_UP) + across * sin(HEADING) - z * cos(HEADING) * sin(NOSE_UP)
  const depth = along * sin(HEADING) * cos(NOSE_UP) - across * cos(HEADING) - z * sin(HEADING) * sin(NOSE_UP)
  const height = along * sin(NOSE_UP) + z * cos(NOSE_UP)
  const size = CAMERA_AWAY / (CAMERA_AWAY + depth * cos(CAMERA_UP) - height * sin(CAMERA_UP))
  return { right: round(-side * size), down: round(-(height * cos(CAMERA_UP) + depth * sin(CAMERA_UP)) * size), size }
}
const point = (x: number, y: number, z = 0) => {
  const { right, down } = place(x, y, z)
  return `${right} ${down}`
}
const line = (...points: [x: number, y: number][]): Piece[] =>
  points.slice(1).map((end, index) => [points[index] ?? end, end].map(([x, y]) => place(x, y)))
const arrow = (x: number, deep: number, inset: number, width: number) =>
  line([x, inset], [x + deep, width / 2], [x, width - inset])

/** The outline without a tail: from `far` on the far side, around the nose, to `near` on the near side. */
const outline = (far: number, near: number, { z = 0, length = LENGTH, width = WIDTH, nose = NOSE } = {}): Piece[] => {
  const round = 0.5523 // makes a quarter of an ellipse of a curve
  const [x, half] = [length - nose, width / 2]
  const piece = (...points: [along: number, across: number][]): Piece => points.map(([along, across]) => place(along, across, z))
  return [
    piece([far, 0], [x, 0]),
    piece([x, 0], [x + nose * round, 0], [length, half - half * round], [length, half]),
    piece([length, half], [length, half + half * round], [x + nose * round, width], [x, width]),
    piece([x, width], [near, width])
  ]
}

/** Two places on a curve that are this close show where it goes. */
const STEP = 1e-3
/**
 * One piece of a tube as a shape with round ends, because a stroke has the same width everywhere. It is what a ball
 * leaves that rolls from one end to the other and gets smaller on its way.
 */
const shape = (piece: Piece, width: number) => {
  const curve = piece.length === 4
  const ball = (t: number) => {
    const weights = curve ? [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3] : [1 - t, t]
    const sum = (value: (spot: Spot) => number) => piece.reduce((total, spot, index) => total + value(spot) * (weights[index] ?? 0), 0)
    return { x: sum(({ right }) => right), y: sum(({ down }) => down), radius: sum(({ size }) => (size / FULL) * width / 2) }
  }
  // Where the ball touches the edge on one side
  const edge = (t: number, side: number) => {
    const [from, { x, y, radius }, to] = [ball(t - STEP), ball(t), ball(t + STEP)]
    const long = Math.hypot(to.x - from.x, to.y - from.y)
    const [ahead, down, tilt] = [(to.x - from.x) / long, (to.y - from.y) / long, (from.radius - to.radius) / long]
    const out = side * Math.sqrt(1 - tilt ** 2)
    return { x: x + radius * (ahead * tilt - down * out), y: y + radius * (down * tilt + ahead * out) }
  }
  const write = (...points: { x: number, y: number }[]) => points.map(({ x, y }) => `${round(x)} ${round(y)}`).join(' ')
  // The point of a curve that pulls it on from `t`
  const pull = (t: number, side: number, by: number) => {
    const [from, { x, y }, to] = [edge(t - STEP, side), edge(t, side), edge(t + STEP, side)]
    return { x: x + (to.x - from.x) / (2 * STEP) * by, y: y + (to.y - from.y) / (2 * STEP) * by }
  }
  const bend = (side: number, from: number, to: number) => {
    const by = (to - from) / 3
    return write(pull(from, side, by), pull(to, side, -by), edge(to, side))
  }
  const along = (side: number, from: number, to: number) => {
    const between = (from + to) / 2
    return curve ? `C${bend(side, from, between)} ${bend(side, between, to)}` : `L${write(edge(to, side))}`
  }
  // A radius that is too small becomes half of a circle
  const end = (t: number, side: number) => `A.1 .1 0 0 0 ${write(edge(t, side))}`
  return `M${write(edge(0, 1))}${along(1, 0, 1)}${end(1, -1)}${along(-1, 1, 0)}${end(0, 1)}Z`
}
const shapes = (pieces: Piece[], width: number) => pieces.map((piece) => shape(piece, width)).join('')

const board: Drawing = {
  shadow: { pieces: outline(160, 67, { z: -THICK }), color: 'violet', width: 10.8 },
  tubes: [
    { pieces: outline(96, 67), color: 'pink', width: 12 },
    { pieces: line([62, 0], [40, 0]), color: 'pink', width: 12 },
    { pieces: line([32, WIDTH], [10, WIDTH]), color: 'pink', width: 12 },
    { pieces: line([47, WIDTH / 3], [153, WIDTH / 3]), color: 'cyan', width: 9.5 },
    { pieces: line([12, (WIDTH * 2) / 3], [118, (WIDTH * 2) / 3]), color: 'green', width: 9.5 },
    { pieces: arrow(212, 35, 26, WIDTH), color: 'green', width: 10.5 }
  ]
}
/** For 48 pixels and less, where the lines of the board run into each other. */
const small: Drawing = {
  tubes: [
    { pieces: outline(112, 80, { length: 267, width: 122, nose: 60 }), color: 'pink', width: 20 },
    { pieces: line([48, 58], [112, 58]), color: 'cyan', width: 18 },
    { pieces: arrow(184, 36, 43, 130), color: 'green', width: 18 }
  ]
}

/** The line in the middle of a tube. */
const middle = (pieces: Piece[]) => pieces.map((piece, index) => {
  const [first, ...rest] = piece.map(({ right, down }) => `${right} ${down}`)
  return `${index ? '' : `M${first}`}${rest.length > 1 ? 'C' : 'L'}${rest.join(' ')}`
}).join('')

const boxOf = ({ tubes, shadow }: Drawing) => {
  const spots = [...tubes, ...(shadow ? [shadow] : [])].flatMap(({ pieces }) => pieces.flat())
  const [xs, ys] = [spots.map(({ right }) => right), spots.map(({ down }) => down)]
  const [x, y] = [Math.min(...xs), Math.min(...ys)]
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y }
}

/**
 * Light that flies past the board. `off` is how far from the middle it comes in. `width` and `long` are for a ray beside
 * the board: closer to the reader it is bigger, and in the distance smaller.
 */
interface Ray { off: number, color: Color, width: number, long: number }
/** This one comes in at the middle, hits the nose and splits. It comes once in a loop. */
const HIT: Ray = { off: 0, color: 'cyan', width: 5, long: 90 }
/** These fly by all the time: `times` in a loop. `at` is where on its way a ray begins, from 0 to 1. */
const STREAM: (Ray & { times: number, at: number })[] = [
  { off: 12, color: 'green', width: 3.8, long: 72, times: 9, at: 0.5 },
  { off: -13, color: 'violet', width: 3.8, long: 72, times: 9, at: 0.1 },
  { off: 28, color: 'violet', width: 3.4, long: 64, times: 10, at: 0.15 },
  { off: -30, color: 'green', width: 3.4, long: 64, times: 10, at: 0.65 },
  { off: 48, color: 'cyan', width: 3, long: 54, times: 11, at: 0.8 },
  { off: -52, color: 'cyan', width: 3, long: 54, times: 11, at: 0.35 },
  { off: 76, color: 'green', width: 2.8, long: 46, times: 10, at: 0.4 },
  { off: -82, color: 'violet', width: 2.8, long: 46, times: 9, at: 0.75 }
]
/** How close a ray comes to the middle of the outline. */
const GAP = 12
/** Where a way begins, outside of the picture, and where it ends, in the distance. */
const AHEAD = 130
const BEHIND = 420
/** How big a ray is where its way begins, at the nose, and where its way ends. */
const [NEAR, HERE, FAR] = [1.9, place(LENGTH, WIDTH / 2).size, place(-BEHIND / 3, WIDTH / 2).size]
/** The dash and the width of a ray are parts of its font size. So one value makes all of it bigger or smaller. */
const sized = (size: number) => `font-size:${Math.round(size * 100)}px`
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
 * `ahead` is where it is on its way, `high` how far above its place, `lean` how much its nose goes up in degrees, and
 * `size` how much bigger it is, because it is closer to the reader.
 */
const FRAMES: { at: string, ahead: number, high: number, lean: number, size: number }[] = [
  { at: '0%,to', ahead: 0, high: 0, lean: 0, size: 1 },
  { at: '22%', ahead: 0, high: 9, lean: 0, size: 1.01 },
  { at: '42%', ahead: -6, high: 0, lean: -1.5, size: 0.97 },
  { at: '55%', ahead: 7, high: 20, lean: 2.5, size: 1.08 },
  { at: `${HIT_AT}%`, ahead: 8, high: 21, lean: 2.5, size: 1.09 },
  { at: `${HIT_AT + 1.6}%`, ahead: -2, high: 23, lean: 0.8, size: 1.05 },
  { at: `${HIT_AT + 9}%`, ahead: 6, high: 21, lean: 2.2, size: 1.08 },
  { at: '86%', ahead: 5, high: 21, lean: 1.5, size: 1.07 }
]
/** From this height on the shadow is as soft and as faint as it gets. */
const HIGH = 20
/** How much of its color the shadow has lost then. */
const FADE = 0.45

/**
 * The light is above the board. So the shadow goes where the board goes, at the same moment, but it stays on the ground:
 * the height only makes it fainter and softer.
 */
const motion = (x: number, y: number, neon: boolean) => {
  const loop = (name: string, frames: string, rest = '') =>
    `.hb-${name}{${rest}animation:hb-${name} ${LOOP}s ease-in-out infinite}@keyframes hb-${name}{${frames}}`
  const breathe = (name: string, from: number, to: number) =>
    `.hb-${name}{animation:hb-${name} 1.9s ease-in-out infinite alternate}@keyframes hb-${name}{from{opacity:${from}}to{opacity:${to}}}`
  // Where the nose points in the picture
  const [tail, nose] = [place(0, WIDTH / 2), place(LENGTH, WIDTH / 2)]
  const angle = Math.atan2(nose.down - tail.down, nose.right - tail.right)
  const shift = (ahead: number, high: number) => `translate(${round(cos(angle) * ahead)}px,${round(sin(angle) * ahead - high)}px)`
  const origin = `transform-origin:${round(x)}px ${round(y)}px;`
  const frames = (css: (frame: typeof FRAMES[number]) => string) => FRAMES.map((frame) => `${frame.at}{${css(frame)}}`).join('')
  const up = (high: number) => Math.min(1, high / HIGH)
  const middle = way(0, 1)
  const dash = (size: number, offset: number) => `${sized(size)};stroke-dashoffset:${round(offset)}px`
  return '<style>'
    + loop('float', frames(({ ahead, high }) => `transform:${shift(ahead, high)}`))
    + loop('tilt', frames(({ lean, size }) => `transform:rotate(${lean}deg) scale(${size})`), origin)
    + loop('cast', frames(({ ahead, size }) => `transform:scale(${size}) ${shift(ahead, 0)}`), origin)
    + loop('shadow', frames(({ high }) => `opacity:${round(1 - FADE * up(high))}`))
    + loop('low', frames(({ high }) => `opacity:${round(1 - up(high))}`))
    + loop('high', frames(({ high }) => `opacity:${round(up(high))}`), 'opacity:0;')
    + loop('rays', '0%,45%{opacity:0}51%,86%{opacity:1}94%,to{opacity:0}', 'opacity:0;')
    + loop('flash', `0%,${HIT_AT - 0.3}%{opacity:0}${HIT_AT + 0.6}%{opacity:1}${HIT_AT + 8}%,to{opacity:0}`, 'opacity:0;')
    + loop('hit', `0%,${HIT_AT - 3}%{${dash(NEAR, HIT.long * NEAR)};animation-timing-function:linear}`
      + `${HIT_AT}%{${dash(HERE, HIT.long * HERE - lengthOf(middle, 1))};animation-timing-function:cubic-bezier(.4,.22,.7,1)}${HIT_AT + 12}%,to{${dash(FAR, -Math.ceil(lengthOf(middle)))}}`)
    + `.hb-ray{animation:hb-ray 1s cubic-bezier(.3,.5,.65,.95) infinite}@keyframes hb-ray{from{${sized(NEAR)};stroke-dashoffset:var(--from)}to{${sized(FAR)};stroke-dashoffset:var(--to)}}`
    + (neon ? breathe('far', 0.35, 0.85) + breathe('near', 0.65, 0.95) : '')
    + '@media (prefers-reduced-motion:reduce){[class]{animation:none}}</style>'
}

const group = (name: string, content: string) => `<g class="hb-${name}">${content}</g>`
const path = ({ pieces }: Tube, color: string, width: number) => `<path d="${shapes(pieces, width)}" fill="${color}"/>`
const glowOf = (tubes: Tube[]) => {
  const glow = (name: string, grow: number, opacity: number) =>
    `<g class="hb-${name}" filter="url(#hb-${name})" opacity="${opacity}">${tubes.map((tube) => path(tube, NEON[tube.color][0], tube.width * grow)).join('')}</g>`
  return glow('far', 2.1, 0.55) + glow('near', 1.5, 0.8)
}
const linesOf = (tubes: Tube[], neon: boolean) => tubes.map((tube) => neon
  ? path(tube, NEON[tube.color][0], tube.width) + path(tube, NEON[tube.color][1], tube.width * 0.38)
  : path(tube, FLAT[tube.color], tube.width * TUBE)).join('')
/** What moves with the board. */
const aboard = (content: string) => group('tilt', group('float', content))

/** All of the board, with its tail, at a height. */
const whole = (z = 0) => `${middle(outline(0, 0, { z }))}Z`
/** The colors of the shadow: its fill fades out to the middle, and its line to the tail. */
const fades = ({ color }: Tube, neon: boolean) => {
  const stops = (...list: [offset: number, opacity: number][]) => list.map(([offset, opacity]) =>
    `<stop offset="${offset}" stop-color="${neon ? NEON[color][0] : FLAT[color]}" stop-opacity="${round(opacity * (neon ? 1 : 0.8))}"/>`).join('')
  const ground = (x: number, y = WIDTH / 2) => place(x, y, -THICK)
  // The circle lies on the ground, so in the picture it is as long and as wide as the board
  const [center, ahead, beside, nose, tail] = [ground(165), ground(LENGTH + 14), ground(165, WIDTH + 16), ground(LENGTH), ground(25)]
  const matrix = [ahead.right - center.right, ahead.down - center.down, beside.right - center.right, beside.down - center.down, center.right, center.down]
  return `<radialGradient id="hb-fill" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="matrix(${matrix.map(round).join(' ')})">${stops([0, 0], [0.5, 0.06], [1, 0.6])}</radialGradient>`
    + `<linearGradient id="hb-rim" gradientUnits="userSpaceOnUse" x1="${nose.right}" y1="${nose.down}" x2="${tail.right}" y2="${tail.down}">${stops([0, 1], [0.5, 0.8], [1, 0])}</linearGradient>`
}
/**
 * The shadow of the board: a blurred line, and the fill inside of it. While the board is high, a copy with more blur takes
 * its place. The hole of the board is around all of it, so it stays with the board. `area` is what the blur may cover:
 * WebKit cuts what has a mask at the box of its content and forgets the blur, so a rectangle makes that box bigger.
 */
const paintShadow = ({ pieces, width }: Tube, { neon, moves }: Look, area: string) => {
  const drawn = `<path d="${whole(-THICK)}" fill="url(#hb-fill)"/><path d="${shapes(pieces, width * (neon ? 1 : 0.75))}" fill="url(#hb-rim)"/>`
  const blurred = (name: string) => `<g filter="url(#hb-${name})">${moves ? group('cast', drawn) : drawn}</g>`
  return `<g mask="url(#hb-top)"><rect ${area}/>${moves ? group('shadow', group('low', blurred('low')) + group('high', blurred('high'))) : blurred('low')}</g>`
}

const paintRays = (neon: boolean) => {
  // A blur for every ray is too much work for each frame, so its glow is two wide lines
  const ray = ({ off, color, width }: Ray, d: string, attributes: string) => {
    const id = `hb-${off}`
    const line = (stroke: string, wide: number, opacity = 1) =>
      `<use href="#${id}" stroke="${stroke}" stroke-width="${Math.round(wide * 10) / 1000}em"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`
    const [tube, core] = NEON[color]
    const lines = neon ? line(tube, width * 2.7, 0.16) + line(tube, width * 1.7, 0.3) + line(tube, width) + line(core, width * 0.4) : line(FLAT[color], width * TUBE)
    return `<g ${attributes}><defs><path id="${id}" d="${d}"/></defs>${lines}</g>`
  }
  return ray(HIT, way(0, 1) + way(0, -1), `class="hb-hit" stroke-dasharray="${HIT.long / 100}em 9999"`) + STREAM.map((one) => {
    const d = way(Math.abs(one.off), one.off > 0 ? 1 : -1)
    const seconds = LOOP / one.times
    const style = `--from:${round(one.long * NEAR)}px;--to:-${Math.ceil(lengthOf(d))}px;animation-duration:${round(seconds)}s;animation-delay:-${round(one.at * seconds)}s`
    return ray(one, d, `class="hb-ray" stroke-dasharray="${one.long / 100}em 9999" style="${style}"`)
  }).join('')
}

/** The light of the hit: in front of the nose, and on the nose itself. */
const flash = (radius: number, wide: number, more: string) => {
  const points = Array.from({ length: 17 }, (_, index) => rad((index / 8 - 1) * wide))
  return `<path d="M${points.map((angle) => point(LENGTH - NOSE + radius * cos(angle), WIDTH / 2 + radius * sin(angle))).join('L')}" ${more}/>`
}
const paintMoving = (tubes: Tube[], neon: boolean) => {
  const wave = flash(WIDTH / 2 + GAP, 58, neon ? `stroke="${NEON.cyan[0]}" stroke-width="11" filter="url(#hb-near)"` : `stroke="${FLAT.cyan}" stroke-width="4" opacity=".5"`)
  const spark = `<g stroke="${neon ? '#fff' : '#ff7cc0'}" stroke-width="${neon ? 7 : 4}">${[[58, 0.35], [42, 0.5], [24, 1]].map(([wide = 0, opacity]) => flash(WIDTH / 2, wide, `opacity="${opacity}"`)).join('')}</g>`
  return (neon ? aboard(glowOf(tubes)) : '')
    + `<g mask="url(#hb-edge)">${aboard(group('flash', wave) + group('rays', paintRays(neon)))}</g>`
    + aboard(linesOf(tubes, neon) + group('flash', spark))
}

/** One file. The drawing is in the middle, and `size` is how wide it gets. */
const svg = (drawing: Drawing, width: number, height: number, size: number, look: Look) => {
  const { neon, moves = false, night = false, glow = 1 } = look
  const { tubes, shadow } = drawing
  const box = boxOf(drawing)
  const scale = size / box.width
  const x = width / 2 - (box.x + box.width / 2) * scale
  const y = height / 2 - (box.y + box.height / 2) * scale
  // The filters get no more room than the glow needs: an animation paints it again with each frame
  const room = 44
  const area = `x="${Math.floor(box.x - room)}" y="${Math.floor(box.y - room)}" width="${Math.ceil(box.width + room * 2)}" height="${Math.ceil(box.height + room * 2)}"`
  const blur = (name: string, deviation: number) =>
    `<filter id="hb-${name}" filterUnits="userSpaceOnUse" ${area}><feGaussianBlur stdDeviation="${round(deviation * glow)}"/></filter>`
  const hole = `<path d="${whole()}" fill="#000"/>`
  // The rays end softly before the edge of the picture
  const inset = 16 / scale
  const [wide, high] = [width / scale, height / scale]
  const [left, up] = [box.x + box.width / 2 - wide / 2, box.y + box.height / 2 - high / 2]
  const picture = (less: number) => `x="${round(left + less)}" y="${round(up + less)}" width="${round(wide - less * 2)}" height="${round(high - less * 2)}"`
  const defs = [
    neon && blur('far', 11) + blur('near', 3.6),
    night && '<radialGradient id="hb-night" cx="50%" cy="38%" r="80%"><stop offset="0" stop-color="#1d1238"/><stop offset="1" stop-color="#07060f"/></radialGradient>',
    shadow && fades(shadow, neon) + blur('low', 2.6) + (moves ? blur('high', 5.5) : '')
      + `<mask id="hb-top" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="#fff"/>${moves ? aboard(hole) : hole}</mask>`,
    moves && `<filter id="hb-soft"><feGaussianBlur stdDeviation="6"/></filter><mask id="hb-edge" maskUnits="userSpaceOnUse" ${picture(0)}><rect ${picture(inset)} rx="30" fill="#fff" filter="url(#hb-soft)"/></mask>`
  ].filter(Boolean).join('')
  const body = `<g transform="translate(${round(x)} ${round(y)}) scale(${round(scale)})">${shadow ? paintShadow(shadow, look, area) : ''}${moves ? paintMoving(tubes, neon) : (neon ? glowOf(tubes) : '') + linesOf(tubes, neon)}</g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${moves ? motion(box.x + box.width / 2, box.y + box.height / 2, neon) : ''}<defs>${defs}</defs>`
    + (night ? `<rect width="${width}" height="${height}" rx="56" fill="url(#hb-night)"/>` : '')
    + `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>\n`
}

/** Every file with its content. The logo has room around it for its glow, its movement and the rays. */
export const drawings = (): Record<string, string> => {
  const logo = (look: Look) => svg(board, 440, 290, 250, look)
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
