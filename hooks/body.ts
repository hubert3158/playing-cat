import type { Canvas, Dye } from './pixels'

/** What its face does, whatever the rest of it is at. */
export type Eyes = 'open' | 'wide' | 'half' | 'shut' | 'happy' | 'squint' | 'dizzy' | 'sad'
export type Ears = 'up' | 'flat' | 'back' | 'left' | 'right'
export type Mouth = 'none' | 'open' | 'yell' | 'teeth' | 'tongue' | 'smile'
export type Wear = 'halo' | 'horns' | 'glasses' | 'wig' | 'cone' | 'hat'
export type Face = {
  eyes?: Eyes
  ears?: Ears
  mouth?: Mouth
  /** Where it looks: -1, 0 or 1 each way. */
  look?: { x: number; y: number }
  wear?: Wear | undefined
  isBlushing?: boolean
  /** Whiskers pushed out, as when it hunts. */
  isKeen?: boolean
  /** Seen from behind. */
  isAway?: boolean
}
export const HEAD = { width: 11, height: 9 }

const EARS: Record<Ears, readonly string[]> = {
  up: ['.o.......o.', '.oo.....oo.', '.opo...opo.'],
  flat: ['...........', '...........', 'ooo.....ooo'],
  back: ['...........', '.o.......o.', '.oo.....oo.'],
  left: ['.........o.', '.o......oo.', '.po....opo.'],
  right: ['.o.........', '.oo......o.', '.opo....op.'],
}

const WEAR: Record<Wear, readonly [number, number, readonly string[]]> = {
  halo: [2, -2, ['.yyyyy.']],
  horns: [1, -1, ['.r.....r.', '.r.....r.', '..r...r..']],
  glasses: [1, 4, ['mmm...mmm', '...mmm...', '.........', 'mmm...mmm']],
  wig: [-1, 1, ['..wwwwwwwww..', '.wwmwwmwwmww.', 'ww.........ww', 'wm.........mw', 'ww.........ww', 'wm.........mw']],
  cone: [0, -2, ['.....r.....', '....rrr....', '....www....', '...rrrrr...']],
  hat: [1, 0, ['..yyyyy..', '.yyyyyyy.', 'yyyyyyyyy']],
}

export function head(on: Canvas, x: number, y: number, face: Face = {}): void {
  const { eyes = 'open', ears = 'up', mouth = 'none', look = { x: 1, y: 0 }, isAway = false } = face
  on.art(x, y, EARS[ears])
  on.art(x, y + 3, ['.oodododoo.', 'ooododooooo', 'ooooooooooo', 'ooooooooooo'])
  if (isAway) {
    on.art(x, y + 2, ['.oo.....oo.', '.oodododoo.', 'ooododooooo', 'oooodododoo', 'ooooooooooo', '.ooododooo.', '..ooooooo..'])
    return
  }
  on.art(x, y + 7, ['.occcpccco.', '..cckckcc..'])

  const eye = (at: number, isRight: boolean): void => {
    const px = x + at
    const py = y + 5
    if (eyes === 'shut') on.row(px, py + 1, 'kk')
    else if (eyes === 'happy') on.art(isRight ? px : px - 1, py, ['.k.', 'k.k'])
    else if (eyes === 'squint') {
      const tip = isRight ? px : px + 1
      const back = isRight ? px + 1 : px
      on.dot(back, py - 1, 'k').dot(tip, py, 'k').dot(back, py + 1, 'k')
    } else if (eyes === 'wide') on.art(px, py, ['wk', 'kk'])
    else if (eyes === 'dizzy') on.art(px, py, isRight ? ['kw', 'wk'] : ['wk', 'kw'])
    else {
      const pupil = look.x < 0 ? 0 : look.x > 0 ? 1 : isRight ? 0 : 1
      on.art(px, py, ['gg', 'gg'])
      if (look.y >= 0 || eyes === 'half') on.dot(px + pupil, py + 1, 'k')
      if (look.y <= 0) on.dot(px + pupil, py, 'k')
      if (eyes === 'half') on.row(px, py, 'dd')
      if (eyes === 'sad') on.dot(isRight ? px + 1 : px, py, 'd').dot(isRight ? px + 1 : px, py + 2, 'b')
    }
  }
  eye(2, false)
  eye(7, true)

  if (mouth === 'open') on.row(x + 4, y + 8, 'kpk')
  if (mouth === 'yell') on.row(x + 3, y + 8, 'kkkkk').row(x + 3, y + 9, 'ckpkc')
  if (mouth === 'teeth') on.row(x + 3, y + 8, 'wkkkw').row(x + 4, y + 9, 'ccc')
  if (mouth === 'tongue') on.dot(x + 5, y + 8, 'k').dot(x + 5, y + 9, 'p')
  if (mouth === 'smile') on.row(x + 3, y + 8, 'kccck').row(x + 4, y + 9, 'kkk')
  if (face.isBlushing === true) on.dot(x + 1, y + 7, 'p').dot(x + 9, y + 7, 'p')
  const reach = face.isKeen === true ? 2 : 1
  for (let i = 0; i < reach; i++) on.dot(x - i, y + 7, 'c').dot(x + 10 + i, y + 7, 'c')

  if (face.wear !== undefined) {
    const [dx, dy, rows] = WEAR[face.wear]
    on.art(x + dx, y + dy, rows)
  }
}

export type Tail = {
  /** Which way it leaves the body, in turns of a circle: 0 back, 0.25 up. */
  aim: number
  /** How much it bends over its length, in turns. */
  curl: number
  /** How far it swings, in turns, and how fast. */
  sway: number
  speed: number
  length?: number
  isPuffed?: boolean
}

/** Each joint swings a little after the one before it, as a real one does. */
export function tail(on: Canvas, x: number, y: number, time: number, how: Tail): void {
  const { aim, curl, sway, speed, length = 9, isPuffed = false } = how
  let [px, py] = [x, y]
  for (let i = 0; i < length; i++) {
    const p = i / length
    const turn = aim + curl * p + sway * p * Math.sin(time * speed - i * 0.45)
    px -= Math.cos(turn * 2 * Math.PI)
    py -= Math.sin(turn * 2 * Math.PI)
    const ink: Dye = i >= length - 2 ? 'c' : i % 3 === 2 ? 'd' : 'o'
    on.dot(px, py, ink)
    if (isPuffed) on.dot(px, py - 1, ink).dot(px + 1, py, ink).dot(px - 1, py, i % 2 === 0 ? 'd' : 'o')
    else if (i < length - 2) on.dot(px + 0.6, py + 0.4, ink)
  }
}

/**
 * The trunk seen from the side, from `left` to `right`, its back at `rump` and
 * `chest` at either end; `arch` lifts the middle of it.
 */
export function trunk(
  on: Canvas,
  { left, right, rump, chest, depth, arch = 0 }:
  { left: number; right: number; rump: number; chest: number; depth: number; arch?: number },
): (x: number) => number {
  const width = right - left
  const back = (x: number): number => {
    const p = (x - left) / width
    return rump + (chest - rump) * p - arch * 4 * p * (1 - p)
  }
  for (let x = left; x <= right; x++) {
    const end = Math.min(x - left, right - x)
    const cut = end === 0 ? 1.4 : 0
    const top = Math.round(back(x) + cut)
    const foot = Math.round(back(x) + depth - (end === 0 ? 1.4 : 0))
    for (let y = top; y <= foot; y++) {
      const isStripe = (x - left) % 3 === 2 && y - top < 3
      on.dot(x, y, isStripe ? 'd' : y === foot && end > 1 ? 'c' : 'o')
    }
  }
  return back
}

/** One leg from the hip down to a foot `swing` ahead of it and `lift` off the floor. */
export function leg(
  on: Canvas, x: number, hip: number, floor: number, swing = 0, lift = 0, isFar = false,
): void {
  const foot = floor - lift
  const span = Math.max(1, foot - hip)
  for (let y = Math.round(hip); y <= Math.round(foot); y++) {
    const at = Math.round(x + swing * ((y - hip) / span))
    const isPaw = y === Math.round(foot)
    on.dot(at, y, isPaw ? 'c' : isFar ? 's' : 'o').dot(at + 1, y, isPaw ? 'c' : isFar ? 's' : 'o')
  }
}

/** Upright, seen from the front: sitting on its haunches, or stood up tall. */
export function torso(on: Canvas, x: number, top: number, floor: number, isSitting: boolean, isAway = false): void {
  for (let y = top; y <= floor; y++) {
    const p = (y - top) / Math.max(1, floor - top)
    const half = isSitting ? 2.6 + 2.6 * Math.sin(Math.min(1, p * 1.15) * Math.PI * 0.5) : 3
    for (let i = -Math.round(half); i <= Math.round(half); i++) {
      const isChest = !isAway && Math.abs(i) < 2 && p < 0.75
      const isStripe = (isAway ? Math.abs(i) > 0 : Math.abs(i) >= half - 1.2) && (y - top) % 3 === 1
      on.dot(x + i, y, isChest ? 'c' : isStripe ? 'd' : 'o')
    }
  }
}
