import { head, leg, tail, torso, trunk } from './body'
import type { Eyes, Face, Tail, Wear } from './body'
import { Canvas } from './pixels'
import type { Pixels } from './pixels'

/** The cat's box in cells: half as many rows as pixels. */
export const SPRITE = 22
export const CAT_ROWS = 8
const FLOOR = CAT_ROWS * 2 - 1

export type Mien = {
  /** Where whatever it is minding lies from it: -1, 0 or 1 each way. */
  look?: { x: number; y: number }
  wear?: Wear | undefined
  isBlinking?: boolean
  /** An ear turns to a sound by itself. */
  twitch?: 'left' | 'right' | undefined
}
type Draw = (on: Canvas, t: number, time: number, face: Face) => void

const CALM: Tail = { aim: 0.12, curl: 0.3, sway: 0.09, speed: 0.12 }
const UP: Tail = { aim: 0.2, curl: 0.12, sway: 0.08, speed: 0.2 }
const SWISH: Tail = { aim: 0.05, curl: 0.2, sway: 0.26, speed: 0.45 }
const STREAM: Tail = { aim: 0.04, curl: 0.06, sway: 0.14, speed: 0.9 }
const PUFF: Tail = { aim: 0.24, curl: 0.02, sway: 0.02, speed: 2, length: 9, isPuffed: true }
const TWITCH: Tail = { aim: 0.02, curl: 0.05, sway: 0.16, speed: 0.8 }

/** Which of `frames` is on, `hold` ticks to each. */
const turn = (t: number, hold: number, frames = 2): number => Math.floor(t / hold) % frames
const wave = (t: number, period: number): number => Math.sin((t / period) * 2 * Math.PI)

/** On four legs. `gait` is how far through a stride it is, `reach` how long the stride. */
function stand(on: Canvas, time: number, face: Face, {
  gait = 0, reach = 0, lift = 0, rise = 0, chest = 0, nod = 0, crouch = 0, arch = 0, how = CALM, headX = 11, stretch = 0,
}: {
  gait?: number; reach?: number; lift?: number; rise?: number; chest?: number; nod?: number
  crouch?: number; arch?: number; how?: Tail; headX?: number; stretch?: number
} = {}): void {
  const top = 6 + crouch - rise
  const [left, right] = [5 - stretch, 17]
  tail(on, left, top + 2, time, how)
  const step = (at: number): [number, number] => {
    const p = (gait + at) * 2 * Math.PI
    return [Math.sin(p) * reach, Math.max(0, Math.cos(p)) * lift]
  }
  const hip = top + 5
  const floor = FLOOR - rise * 0.5
  leg(on, left + 3, hip, floor, ...step(0.5), true)
  leg(on, right - 3, hip, floor, ...step(0.25), true)
  trunk(on, { left, right, rump: top, chest: top + chest, depth: 6, arch })
  leg(on, left + 1, hip, floor, ...step(0))
  leg(on, right - 5, hip, floor, ...step(0.75))
  head(on, headX, top - 5 + nod, face)
}

/** Both fore feet, then both hind feet, the back bending and straightening. */
function gallop(on: Canvas, t: number, time: number, face: Face): void {
  const p = (t / 6) * 2 * Math.PI
  const open = Math.sin(p)
  const bob = Math.cos(p) > 0.3 ? 1 : 0
  const top = 6 - bob
  tail(on, 4, top + 2, time, STREAM)
  leg(on, 6, top + 4, FLOOR - bob * 2, -open * 4 - 1, 0, true)
  leg(on, 13, top + 4, FLOOR - bob * 2, open * 4, 0, true)
  trunk(on, { left: 4, right: 17, rump: top + (open < 0 ? 1 : 0), chest: top, depth: 5, arch: open < 0 ? 1.6 : 0 })
  leg(on, 5, top + 4, FLOOR - bob, -open * 4, 0)
  leg(on, 14, top + 4, FLOOR - bob, open * 4 + 1, 0)
  head(on, 11, top - 4 + (open < 0 ? 1 : 0), face)
}

/** Sat facing you, tail round to one side. */
function sit(on: Canvas, time: number, face: Face, {
  nod = 0, tilt = 0, paw, how = CALM,
}: { nod?: number; tilt?: number; paw?: 'lick' | 'wave' | 'out' | undefined; how?: Tail } = {}): void {
  tail(on, 6, FLOOR, time, how)
  torso(on, 11, 8, FLOOR, true, face.isAway)
  if (face.isAway !== true) on.row(8, FLOOR, 'cc').row(12, FLOOR, paw === undefined ? 'cc' : 'oo')
  head(on, 6 + tilt, nod, face)
  if (paw === 'lick') on.art(14, 9 + nod, ['cc', 'oo', '.oo', '.oo'])
  if (paw === 'wave') on.art(15, 4 + nod, ['..cc', '..oo', '..oo', '.oo.', '.oo.', 'oo..'])
  if (paw === 'out') on.art(14, 11, ['ooooocc', '.oooocc'])
}

/** Tucked up like a loaf of bread. */
function loaf(on: Canvas, time: number, face: Face, breath: number, nod = 0): void {
  tail(on, 4, FLOOR - 2, time, { aim: -0.02, curl: 0.1, sway: 0.05, speed: 0.15, length: 5 })
  trunk(on, { left: 2, right: 17, rump: 9 - breath, chest: 9, depth: 6 + breath, arch: 1 })
  on.row(11, FLOOR, 'cccc')
  head(on, 9, 4 + nod, face)
}

/** Curled right round, nose under tail. */
function curl(on: Canvas, breath: number, face: Face): void {
  trunk(on, { left: 1, right: 18, rump: 10 - breath, chest: 10, depth: 5 + breath, arch: 2.2 })
  head(on, 9, 6, face)
  for (let x = 2; x < 14; x++) {
    const y = FLOOR - (x < 4 ? 2 - (x - 2) : 0)
    on.dot(x, y, x > 11 ? 'c' : x % 3 === 0 ? 'd' : 'o').dot(x, y - 1, x > 11 ? 'c' : x % 3 === 0 ? 'd' : 'o')
  }
}

/** On its back, paws in the air. */
function belly(on: Canvas, t: number, time: number, face: Face): void {
  tail(on, 3, FLOOR - 1, time, { aim: 0.02, curl: 0.1, sway: 0.2, speed: 0.3, length: 6 })
  trunk(on, { left: 2, right: 16, rump: 10, chest: 10, depth: 5, arch: 1 })
  for (let x = 5; x < 14; x++) on.dot(x, 10, 'c').dot(x, 9, 'c')
  for (const [i, x] of [4, 7, 11, 14].entries()) {
    const kick = Math.round(wave(t + i * 3, 12))
    on.art(x + kick, 5, ['cc', 'oo']).art(x, 7, ['oo', 'oo'])
  }
  head(on, 12, 7, { ...face, ears: 'flat' })
}

/** Stood up on its hind legs, or hung by the front ones. */
function tall(on: Canvas, time: number, face: Face, {
  arms, lean = 0, top = 8, floor = FLOOR, how = CALM, feet = 0, headY = 0, isBehind = false,
}: {
  /** The fore legs go up behind the head. */
  isBehind?: boolean
  /** Where each fore paw is, from the shoulder. */
  arms: readonly [readonly [number, number], readonly [number, number]]
  lean?: number; top?: number; floor?: number; how?: Tail; feet?: number; headY?: number
}): void {
  tail(on, 8, floor - 2, time, how)
  torso(on, 11, top, floor - 2, false)
  on.art(7 + feet, floor - 1, ['ooo', 'ccc']).art(12 + feet, floor - 1, ['ooo', 'ccc'])
  if (!isBehind) head(on, 6 + lean, headY, face)
  const shoulders = [7, 14] as const
  for (const [i, [dx, dy]] of arms.entries()) {
    const from = shoulders[i as 0 | 1]
    const far = Math.max(Math.abs(dx), Math.abs(dy), 1)
    for (let j = 0; j <= far; j++) {
      const ink = j >= far - 1 ? 'c' : 'o'
      on.dot(from + (dx * j) / far, top + 1 + (dy * j) / far, ink).dot(from + 1 + (dx * j) / far, top + 1 + (dy * j) / far, ink)
    }
  }
  if (isBehind) head(on, 6 + lean, headY, face)
}

const with_ = (face: Face, more: Face): Face => ({ ...more, ...Object.fromEntries(Object.entries(face).filter(([key]) => !(key in more))) })
const eyesBy = (t: number, hold: number, ...eyes: Eyes[]): Eyes => eyes[turn(t, hold, eyes.length)] ?? 'open'

/** Every pose, facing right. `t` counts from its start, `time` never stops. */
const POSES = {
  nap: (on, _t, time, face) => curl(on, wave(time, 34) > 0 ? 1 : 0, with_(face, { eyes: 'shut' })),
  sit: (on, _t, time, face) => sit(on, time, face),
  run: (on, t, time, face) => gallop(on, t, time, with_(face, { isKeen: true })),
  walk: (on, t, time, face) => stand(on, time, face, { gait: t / 14, reach: 2, lift: 1.6, nod: turn(t, 7), how: UP }),
  bat: (on, t, time, face) =>
    sit(on, time, with_(face, { eyes: 'wide', isKeen: true }), { paw: turn(t, 2) === 0 ? 'out' : 'wave', how: TWITCH }),
  spin: (on, t, time, face) => {
    const side = new Canvas()
    gallop(side, t, time, with_(face, { eyes: 'dizzy' }))
    for (const { x, y, ink } of side.pixels.values()) on.dot(turn(t, 3) === 0 ? x : SPRITE - 1 - x, y, ink)
  },
  skid: (on, _t, time, face) => {
    stand(on, time, with_(face, { eyes: 'wide', ears: 'back', mouth: 'open' }), {
      gait: 0.25, reach: 3, crouch: 1, chest: 1, how: { ...PUFF, isPuffed: false },
    })
  },
  leap: (on, _t, time, face) => {
    tail(on, 4, 8, time, STREAM)
    leg(on, 5, 10, 13, -4, 0, true)
    leg(on, 14, 8, 10, 5, 0, true)
    trunk(on, { left: 4, right: 17, rump: 8, chest: 6, depth: 5 })
    leg(on, 5, 12, 14, -3)
    leg(on, 14, 10, 12, 6)
    head(on, 11, 1, with_(face, { eyes: 'wide', isKeen: true }))
  },
  fall: (on, t, time, face) =>
    stand(on, time, with_(face, { eyes: 'wide', ears: 'flat', mouth: 'yell' }), {
      gait: t / 5, reach: 3, rise: 1, how: PUFF,
    }),
  flip: (on, t, time, face) => {
    const side = new Canvas()
    loaf(side, time, with_(face, { eyes: 'happy' }), 0)
    const [cx, cy] = [10.5, 9]
    const quarter = turn(t, 2, 4)
    for (const { x, y, ink } of side.pixels.values()) {
      const [dx, dy] = [x - cx, y - cy]
      const [a, b] = quarter === 0 ? [dx, dy] : quarter === 1 ? [-dy, dx] : quarter === 2 ? [-dx, -dy] : [dy, -dx]
      on.dot(cx + a, cy + b, ink)
    }
  },
  wiggle: (on, t, time, face) =>
    stand(on, time, with_(face, { eyes: 'wide', isKeen: true }), {
      rise: 0, crouch: 2 - turn(t, 2), chest: 3 + turn(t, 2), nod: 3 + turn(t, 2), how: TWITCH,
    }),
  stalk: (on, t, time, face) =>
    stand(on, time, with_(face, { eyes: 'wide', ears: 'back', isKeen: true }), {
      gait: t / 26, reach: 2, lift: 1, crouch: 3, nod: 2, how: TWITCH,
    }),
  roll: (on, t, time, face) => {
    if (turn(t, 4) === 0) loaf(on, time, with_(face, { eyes: 'happy' }), 0)
    else belly(on, t, time, with_(face, { eyes: 'happy' }))
  },
  loaf: (on, _t, time, face) => loaf(on, time, with_(face, { eyes: wave(time, 60) > 0.2 ? 'half' : 'shut' }), wave(time, 30) > 0 ? 1 : 0),
  belly: (on, t, time, face) => belly(on, t, time, with_(face, { eyes: 'happy', mouth: 'smile' })),
  groom: (on, t, time, face) =>
    sit(on, time, with_(face, { eyes: 'shut', mouth: 'tongue' }), { nod: 1 + turn(t, 3), tilt: 1, paw: 'lick' }),
  stretch: (on, t, time, face) =>
    stand(on, time, with_(face, { eyes: 'shut', mouth: t > 5 ? 'yell' : 'none', ears: 'back' }), {
      chest: 5, nod: 6, stretch: 1, how: UP,
    }),
  scratch: (on, t, time, face) => tall(on, time, with_(face, { eyes: 'squint', mouth: 'teeth' }), {
    arms: turn(t, 2) === 0 ? [[7, -4], [6, 1]] : [[7, 1], [6, -4]], lean: 1, how: SWISH,
  }),
  yawn: (on, t, time, face) =>
    sit(on, time, with_(face, t < 4 || t > 16 ? { eyes: 'half' } : { eyes: 'shut', mouth: 'yell', ears: 'back' }), { nod: t > 4 && t < 16 ? 0 : 1 }),
  blink: (on, t, time, face) => sit(on, time, with_(face, { eyes: eyesBy(t, 6, 'half', 'shut', 'shut', 'half') })),
  happy: (on, t, time, face) =>
    sit(on, time, with_(face, { eyes: 'happy', mouth: 'smile', isBlushing: true }), { nod: turn(t, 4), how: UP }),
  look: (on, t, time, face) => sit(on, time, with_(face, { eyes: 'open' }), { tilt: turn(t, 9) === 0 ? 0 : 1 }),
  chatter: (on, t, time, face) =>
    stand(on, time, with_(face, { eyes: 'wide', mouth: turn(t, 1) === 0 ? 'teeth' : 'none', isKeen: true }), { how: TWITCH }),
  knead: (on, t, time, face) =>
    stand(on, time, with_(face, { eyes: 'shut', mouth: 'smile' }), { gait: 0.25 + turn(t, 4) * 0.5, reach: 0, lift: 2.4, chest: 1, nod: 1, how: UP }),
  bunt: (on, t, time, face) =>
    stand(on, time, with_(face, { eyes: 'shut', ears: 'back', isBlushing: true }), { headX: 12, nod: turn(t, 4) * 2, how: UP }),
  sneeze: (on, t, time, face) =>
    stand(on, time, with_(face, t < 6 ? { eyes: 'squint', ears: 'back' } : { eyes: 'shut', mouth: 'yell', ears: 'flat' }), {
      nod: t < 6 ? -1 : 4, chest: t < 6 ? 0 : 2,
    }),
  hairball: (on, t, time, face) =>
    stand(on, time, with_(face, { eyes: 'squint', mouth: turn(t, 3) === 0 ? 'yell' : 'open', ears: 'flat' }), {
      arch: 3 * turn(t, 3), chest: 2, nod: 4 - turn(t, 3),
    }),
  hiss: (on, t, time, face) =>
    stand(on, time, with_(face, { eyes: 'squint', mouth: 'teeth', ears: 'flat' }), { arch: 3 + turn(t, 3), how: PUFF }),
  shock: (on, t, time, face) =>
    stand(on, time, with_(face, { eyes: 'wide', mouth: 'open', ears: 'flat' }), {
      arch: 3, rise: 1, gait: 0.25, reach: 2 + turn(t, 2), how: PUFF,
    }),
  eat: (on, t, time, face) =>
    stand(on, time, with_(face, { eyes: 'half', mouth: turn(t, 3) === 0 ? 'open' : 'none', look: { x: 0, y: 1 } }), {
      chest: 3, nod: 4 + turn(t, 3), how: UP,
    }),
  dance: (on, t, time, face) => {
    const side = turn(t, 5) === 0
    tall(on, time, with_(face, { eyes: 'happy', mouth: 'smile' }), {
      arms: side ? [[-4, -6], [4, 2]] : [[-4, 2], [4, -6]], lean: side ? -1 : 1, feet: side ? -1 : 1, headY: turn(t, 5, 2), how: SWISH,
    })
  },
  reach: (on, t, time, face) =>
    tall(on, time, with_(face, { eyes: 'wide', look: { x: 0, y: -1 }, isKeen: true }), {
      arms: turn(t, 3) === 0 ? [[-3, -8], [4, -4]] : [[-3, -4], [4, -8]], headY: 0, how: TWITCH,
    }),
  climb: (on, t, time, face) =>
    tall(on, time, with_(face, { eyes: 'wide', look: { x: 0, y: -1 } }), {
      arms: turn(t, 4) === 0 ? [[7, -6], [6, 0]] : [[7, 0], [6, -6]], feet: turn(t, 4), lean: 1,
    }),
  hang: (on, t, time, face) => {
    const swing = Math.round(wave(t, 24) * 2)
    tall(on, time, with_(face, { eyes: eyesBy(t, 12, 'wide', 'happy'), look: { x: 0, y: -1 } }), {
      arms: [[-2, -10], [2, -10]], top: 9, feet: swing, headY: 1, isBehind: true, how: SWISH,
    })
  },
  rip: (on, t, time, face) => tall(on, time, with_(face, { eyes: 'squint', mouth: 'teeth', ears: 'back' }), {
    arms: [[7, turn(t, 2) === 0 ? -5 : 3], [6, turn(t, 2) === 0 ? 3 : -5]], lean: 1, how: SWISH,
  }),
  peek: (on, t, _time, face) => {
    const up = t < 3 ? 3 - t : 0
    head(on, 6, 8 + up, with_(face, { eyes: eyesBy(t, 9, 'open', 'open', 'wide') }))
    on.row(3, FLOOR, 'ccc').row(16, FLOOR, 'ccc').row(3, FLOOR - 1, 'ooo').row(16, FLOOR - 1, 'ooo')
    for (const { x, y } of [...on.pixels.values()]) if (y > FLOOR) on.rub(x, y)
  },
  boxed: (on, t, _time, face) => {
    const down = turn(t, 9, 3) * 3
    head(on, 6, 1 + down, with_(face, { eyes: down === 0 ? 'happy' : 'open' }))
    for (let y = 9; y <= FLOOR; y++) on.row(1, y, `U${'u'.repeat(18)}U`)
    on.row(1, 9, 'U'.repeat(20)).row(0, 8, 'uuu').row(19, 8, 'uuu').row(9, 12, 'UUUU')
  },
  type: (on, t, time, face) => {
    sit(on, time, with_(face, { look: { x: 1, y: 1 } }), { nod: 1 })
    on.art(16, 7, ['.....M', '....MM', '....M.', '...MM.', '...M..', '..MM..'])
    on.row(12, FLOOR - 1, 'mmmmmmmmm').row(12, FLOOR, 'MMMMMMMMM')
    on.row(turn(t, 2) === 0 ? 12 : 13, FLOOR - 2, 'cc').row(turn(t, 2) === 0 ? 16 : 15, FLOOR - 2 - turn(t, 2), 'cc')
  },
  float: (on, t, time, face) =>
    stand(on, time, with_(face, { eyes: 'wide', mouth: 'open' }), {
      gait: t / 22, reach: 3, rise: 1, nod: Math.round(wave(t, 20)), how: SWISH,
    }),
  wave: (on, t, time, face) =>
    sit(on, time, with_(face, { eyes: 'open', mouth: 'open' }), { paw: turn(t, 4) === 0 ? 'wave' : 'out' }),
  think: (on, t, time, face) =>
    sit(on, time, with_(face, { eyes: 'half', look: { x: turn(t, 14) === 0 ? 1 : -1, y: -1 } }), { paw: 'lick', tilt: 1 }),
  sorry: (on, _t, time, face) =>
    sit(on, time, with_(face, { eyes: 'sad', ears: 'flat', look: { x: 0, y: 1 } }), { nod: 2, how: { aim: -0.02, curl: 0.04, sway: 0.03, speed: 0.1 } }),
  smug: (on, _t, time, face) =>
    sit(on, time, with_(face, { eyes: 'half', mouth: 'smile', look: { x: -1, y: 0 } }), { how: SWISH }),
  stare: (on, _t, time, face) =>
    sit(on, time, with_(face, { eyes: 'wide', look: { x: 0, y: 0 } }), { how: { ...CALM, sway: 0.01 } }),
  /** Its back turned, facing the wall. */
  away: (on, _t, time, face) => sit(on, time, { ...face, isAway: true }, { how: CALM }),
  /** The same, but it peeks round to see whether anyone is looking. */
  cheat: (on, _t, time, face) =>
    sit(on, time, with_(face, { eyes: 'open', ears: 'back', look: { x: -1, y: 0 } }), { nod: 1, tilt: -1 }),
} as const satisfies Record<string, Draw>

export type Act = keyof typeof POSES
export const ACTS = Object.keys(POSES) as Act[]

export function pose(act: Act, t: number, time: number, isLeftward: boolean, mien: Mien = {}): Pixels {
  const { look, wear, isBlinking, twitch } = mien
  const face: Face = { wear }
  if (look !== undefined) face.look = { x: isLeftward ? -look.x : look.x, y: look.y }
  if (isBlinking === true) face.eyes = 'shut'
  if (twitch !== undefined) face.ears = twitch
  const on = new Canvas()
  const draw: Draw = POSES[act]
  draw(on, t, time, face)
  if (!isLeftward) return on.pixels
  const other = new Canvas()
  for (const { x, y, ink } of on.pixels.values()) other.dot(SPRITE - 1 - x, y, ink)
  return other.pixels
}
