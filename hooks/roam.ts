import type { Look, Mood, Reach, Throw, Wish } from '../types'
import { head } from './body'
import type { Wear } from './body'
import { art, mirror, tall, wide } from './cast'
import type { Ink, Kind } from './cast'
import { Canvas, DYES, strips } from './pixels'
import type { Dye, Pixels, Strip } from './pixels'
import { letters } from './letters'
import { cat, dress } from './look'
import { pose } from './poses'
import type { Act, Mien } from './poses'
import { DREAMS, FLIGHT, MENACES, PLAYS, REGRETS, SCENES, TEASES, fetch, isMenace, isScene, petted } from './scenes'
import { NO_FACTS, Script, clamp, limits } from './script'
import type { Cue, Facts, Path, Room, Spot, Step } from './script'

export type { Room } from './script'
type Actor = Spot & {
  id: string
  kind: Kind
  from: Spot
  to: Spot
  t: number
  ticks: number
  path: Path
  isHeld: boolean
  isLeftward: boolean
  /** Drawn in place of its kind's art. */
  text?: string
}
export type Asks = {
  wish?: Wish | undefined
  toss?: Throw | undefined
  /** In this room's cells, while it is by the cat. */
  cursor?: (Spot & { clicks: number }) | undefined
  /** What the working line says. */
  word?: string | undefined
  /** Told to behave: no menace but one asked for by name. */
  isGood?: boolean | undefined
  facts?: Facts | undefined
  /** In its pane at the side, where it asks to be let out. */
  isPenned?: boolean | undefined
  look?: Look | undefined
}
export type Sim = {
  look: Look
  tick: number
  seed: number
  cat: Spot
  isLeftward: boolean
  now: Step
  /** Ticks into `now`, and where the cat stood as it began. */
  t: number
  from: Spot
  queue: Step[]
  /** At play through a turn, at one asked-for scene, or on its way to its nap. */
  mode: 'play' | 'solo' | 'home'
  /** Scenes not yet played, so that all come round before one repeats. */
  bag: string[]
  /** The same, of its second thoughts. */
  regrets: string[]
  scene: string
  seen: { wish: number; toss: number; clicks: number }
  /** Scenes begun, to tell when the next one goes for the working line. */
  played: number
  isTeasing: boolean
  isGood: boolean
  /** Ticks it still leaves the cursor alone, so that words by it can be selected. */
  calm: number
  cursor: Spot
  wreck: number
  wear: Wear | undefined
  /** This session's, for the record. */
  crimes: number
  pets: number
  /** Clicks in a row, and how long ago the last was. */
  fuss: number
  sincePet: number
  /** Ticks Claude has been at this turn. */
  worked: number
  isGreeted: boolean
  /** Times it asked to be let out, and ticks since the last. */
  begs: number
  sinceBeg: number
  cast: Actor[]
  say: { text: string; left: number } | undefined
  dust: (Spot & { age: number })[]
}
/** One run of the picture; `isSolid` hides the words under it. */
export type Piece = Spot & { text: string; ink: Ink; isSolid: boolean; runs?: Strip['runs'] }

// The engine takes the cat away for good once one drawing passes 100,000
// characters, and a wide window has room for far more marks than that. A box and
// a run of text weigh the same, some 90 characters each.
const MOST_WEIGHT = 800
const CALM_TICKS = 60
const MENACE_EVERY = 40
// The rest is mostly ball, and that mostly with its machine.
const BALL_SHARE = 0.7
const MACHINE_SHARE = 0.85
// How often it thinks twice about what it did.
const REMORSE = 0.8
const FUSS_TICKS = 160
// It asks after a minute, then ever more seldom: 4 minutes, 8, and 16 from there on.
const FIRST_BEG = 667
const BEG_EVERY = 2668
const MOST_BEG_WAITS = 4
const DREAM_EVERY = 560
const TICKS_A_MINUTE = 667
const NAP: Step = { act: 'nap', ticks: Infinity }

const inside = (spot: Spot, edge: Spot): Spot => ({
  x: clamp(spot.x, 0, edge.x),
  y: clamp(spot.y, 0, edge.y),
})
const actor = (id: string, kind: Kind, at: Spot, isLeftward = false): Actor => ({
  id, kind, x: at.x, y: at.y, from: at, to: at, t: 0, ticks: 0, path: 'line', isHeld: false, isLeftward,
})

export function start(room: Room, seed: number, asks: Asks = {}): Sim {
  dress(asks.look ?? 'new')
  const home = limits(room)
  return {
    look: cat.look, tick: 0, seed, cat: home, isLeftward: false, now: NAP, t: 0, from: home, queue: [],
    mode: 'home', bag: [], regrets: [], scene: 'nap',
    seen: { wish: asks.wish?.n ?? 0, toss: asks.toss?.n ?? 0, clicks: 0 },
    played: seed % (MENACE_EVERY * MENACES.length), isTeasing: false, isGood: asks.isGood === true, calm: 0, cursor: home, wreck: 0,
    wear: undefined, crimes: 0, pets: 0, fuss: 0, sincePet: FUSS_TICKS, worked: 0, isGreeted: false, begs: 0, sinceBeg: 0,
    cast: [actor('ball', 'ball', { x: Math.max(0, home.x - 2), y: Math.max(0, room.rows - 1) })],
    say: undefined, dust: [],
  }
}

function travel(one: Actor): Actor {
  if (one.t >= one.ticks) return one
  const t = one.t + 1
  const p = t / one.ticks
  const q = one.path === 'fall' ? p * p : one.path === 'zip' ? 1 - (1 - p) ** 3 : p
  let y = one.from.y + (one.to.y - one.from.y) * q
  if (one.path === 'arc') y -= 4 * q * (1 - q) * 5
  if (one.path === 'hop') y -= Math.abs(Math.sin(p * Math.PI * 4)) * 2
  if (one.path === 'flutter') y += Math.sin(p * Math.PI * 6) * 1.5 * (1 - p)
  return { ...one, t, x: one.from.x + (one.to.x - one.from.x) * q, y }
}

function heed(cast: Actor[], cue: Cue): Actor[] {
  if (cue.do === 'say' || cue.do === 'wreck' || cue.do === 'wear') return cast
  if (cue.do === 'gone') return cast.filter(one => one.id !== cue.id)
  if (cue.do === 'put') {
    const was = cast.filter(one => one.id !== cue.id)
    const one = actor(cue.id, cue.kind, cue.at, cue.isLeftward)
    return [...was, cue.text === undefined ? one : { ...one, text: cue.text }]
  }
  return cast.map((one): Actor => {
    if (one.id !== cue.id) return one
    if (cue.do === 'hold') return { ...one, isHeld: true, ticks: 0, t: 0 }
    if (cue.do !== 'move') {
      const at = { x: one.x, y: one.y }
      return { ...one, isHeld: false, from: at, to: at, ticks: 0, t: 0 }
    }
    const dx = cue.to.x - one.x
    return {
      ...one, isHeld: false, from: { x: one.x, y: one.y }, to: cue.to, t: 0,
      ticks: Math.max(1, cue.ticks), path: cue.path,
      isLeftward: Math.abs(dx) < 1 ? one.isLeftward : dx < 0,
    }
  })
}

/** Where a throw lands in this room, which stands in from the window's corner. */
export const landing = (toss: { right: number; up: number }, room: Room): Spot => ({
  x: clamp(room.columns - 1 - toss.right, 0, room.columns - 1),
  y: clamp(room.rows - 1 - toss.up, 0, room.rows - 1),
})

export function step(was: Sim, room: Room, mood: Mood, asks: Asks = {}): Sim {
  dress(was.look)
  const edge = limits(room)
  let seed = was.seed
  const random = (): number => {
    seed = (seed * 48271) % 2147483647
    return seed / 2147483647
  }
  const sim: Sim = {
    ...was,
    tick: was.tick + 1,
    t: was.t + 1,
    cat: inside(was.cat, edge),
    cast: was.cast.map(travel),
    say: was.say !== undefined && was.say.left > 1
      ? { ...was.say, left: was.say.left - 1 }
      : undefined,
    calm: Math.max(0, was.calm - 1),
    isGood: asks.isGood === true,
    sincePet: was.sincePet + 1,
    sinceBeg: asks.isPenned === true ? was.sinceBeg + 1 : 0,
    worked: mood === 'busy' ? was.worked + 1 : 0,
    cursor: asks.cursor === undefined ? was.cursor : { x: asks.cursor.x, y: asks.cursor.y },
    dust: was.dust.map(puff => ({ ...puff, age: puff.age + 1 })).filter(puff => puff.age < 7),
  }
  const isPlaying = mood === 'busy'

  /** Drops what it was at; only the ball stays. */
  const clear = (): Spot => {
    const ball = sim.cast.find(one => one.id === 'ball' && one.kind === 'ball')
    const at = {
      x: clamp(ball?.x ?? sim.cat.x, 0, room.columns - 1),
      y: clamp(ball?.y ?? room.rows - 1, 0, room.rows - 1),
    }
    sim.cast = [actor('ball', 'ball', at)]
    sim.say = undefined
    sim.wreck = 0
    sim.wear = undefined
    sim.isTeasing = false
    return at
  }
  const script = (): Script => {
    const { crimes = 0, pets = 0, ...facts } = asks.facts ?? NO_FACTS
    return new Script(room, sim.cat, random, {
      ...facts, crimes: crimes + sim.crimes, pets: pets + sim.pets, minutes: Math.floor(sim.worked / TICKS_A_MINUTE),
    })
  }
  const perform = (name: string): void => {
    const ball = clear()
    const s = script()
    s.isAgain = name === sim.scene
    s.isPenned = asks.isPenned === true
    if (isScene(name)) SCENES[name](s, ball, asks.word || 'Working')
    sim.queue = s.steps
    sim.scene = name
    if (isMenace(name)) sim.crimes += 1
  }
  /** The next one out of a bag that is filled and shuffled whenever it runs out. */
  const draw = (from: 'bag' | 'regrets', all: readonly string[]): string => {
    if (sim[from].length === 0) {
      const bag = all.filter(name => name !== sim.scene)
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
        const held = bag[i] as string
        bag[i] = bag[j] as string
        bag[j] = held
      }
      sim[from] = bag
    }
    const [name = 'sit', ...rest] = sim[from]
    sim[from] = rest
    return name
  }
  const isBegging = asks.isPenned === true && sim.sinceBeg
    >= (sim.begs === 0 ? FIRST_BEG : BEG_EVERY * Math.min(MOST_BEG_WAITS, 2 ** (sim.begs - 1)))
  const beg = (): void => {
    perform('beg')
    sim.begs += 1
    sim.sinceBeg = 0
  }
  const goHome = (): void => {
    clear()
    sim.mode = 'home'
    sim.scene = 'nap'
    sim.queue = [...script().dash(edge).steps, NAP]
  }

  let isDone = sim.t >= sim.now.ticks
  const { wish, toss, cursor } = asks
  const isClicked = cursor !== undefined && cursor.clicks > was.seen.clicks
  if (cursor !== undefined) sim.seen = { ...sim.seen, clicks: cursor.clicks }
  if (toss !== undefined && toss.n !== was.seen.toss) {
    // A trick asked for in the same instant gives way to the ball.
    sim.seen = { ...sim.seen, toss: toss.n, wish: wish?.n ?? sim.seen.wish }
    const isGrounded = sim.scene === 'timeout'
    clear()
    const to = landing(toss, room)
    sim.cast = [actor('ball', 'ball', { x: room.columns - 1, y: room.rows - 1 })]
    const s = script().move('ball', to, FLIGHT, 'arc').say('!')
    fetch(s, to, isGrounded)
    sim.queue = s.steps
    sim.scene = 'fetch'
    sim.mode = isPlaying ? 'play' : 'solo'
    isDone = true
  } else if (wish !== undefined && wish.n !== was.seen.wish) {
    sim.seen = { ...sim.seen, wish: wish.n }
    perform(wish.name)
    // Its next attack on the working line is a full round away.
    sim.played = Math.floor(sim.played / MENACE_EVERY) * MENACE_EVERY + 1
    sim.mode = isPlaying ? 'play' : 'solo'
    isDone = true
  } else if (cursor !== undefined && (isClicked || (sim.calm === 0 && !sim.isTeasing))) {
    const isGrounded = sim.scene === 'timeout'
    clear()
    if (isClicked) {
      sim.pets += 1
      sim.fuss = was.sincePet < FUSS_TICKS && was.fuss < 5 ? was.fuss + 1 : 1
      sim.sincePet = 0
    }
    const s = script()
    if (isClicked) petted(s, sim.fuss, isGrounded)
    else s.pick(Object.values(TEASES))(s, cursor)
    sim.queue = s.steps
    sim.scene = 'tease'
    sim.isTeasing = true
    sim.mode = isPlaying ? 'play' : 'solo'
    isDone = true
  } else if (sim.isGood !== was.isGood) {
    perform(sim.isGood ? 'scolded' : 'unleashed')
    sim.mode = isPlaying ? 'play' : 'solo'
    isDone = true
  } else if (isPlaying && sim.mode !== 'play') {
    if (sim.mode === 'home') {
      if (sim.isGreeted || asks.facts === undefined) sim.queue = [{ act: 'stretch', ticks: 14 }]
      else perform('greet')
      sim.isGreeted = true
      isDone = true
    }
    sim.mode = 'play'
  } else if (!isPlaying && sim.mode === 'play') {
    goHome()
    isDone = true
  } else if (sim.now.act === 'nap' && (sim.cat.x !== edge.x || sim.cat.y !== edge.y)) {
    // The room changed size under it.
    goHome()
    isDone = true
  } else if (isBegging && sim.now.act === 'nap') {
    beg()
    sim.mode = 'solo'
    isDone = true
  } else {
    const { to, ticks, act, lift = 0, after } = sim.now
    if (after !== undefined) {
      const { x, y } = sim.cursor
      const isLeft = x < sim.cat.x + cat.columns / 2
      const goal = inside(
        after === 'watch' ? sim.cat
          : after === 'hang' ? { x: x - Math.floor(cat.columns / 2), y: y + 1 }
          : { x: isLeft ? x + 1 : x - cat.columns, y: y - cat.paw },
        edge,
      )
      const dx = goal.x - sim.cat.x
      const dy = goal.y - sim.cat.y
      sim.cat = { x: sim.cat.x + clamp(dx, -4, 4), y: sim.cat.y + clamp(dy, -2, 2) }
      sim.isLeftward = isLeft
      if (act === 'run' || act === 'bat') {
        sim.now = { ...sim.now, act: Math.abs(dx) + Math.abs(dy) > 3 ? 'run' : 'bat' }
      }
    }
    if (to !== undefined) {
      const p = Math.min(1, sim.t / ticks)
      const q = act === 'skid' ? 1 - (1 - p) ** 2 : act === 'fall' ? p * p : p
      sim.cat = inside({
        x: sim.from.x + (to.x - sim.from.x) * q,
        y: sim.from.y + (to.y - sim.from.y) * q - 4 * q * (1 - q) * lift,
      }, edge)
      if (act === 'skid') {
        const x = sim.cat.x + (sim.isLeftward ? cat.columns : -1)
        sim.dust = [...sim.dust, { x, y: sim.cat.y + cat.rows - 1, age: 0 }]
      }
    }
  }

  if (isDone) {
    if (sim.queue.length === 0) {
      const isSorry = isMenace(sim.scene) && random() < REMORSE
      if (sim.isTeasing) sim.calm = CALM_TICKS
      sim.isTeasing = false
      sim.played += sim.mode === 'play' ? 1 : 0
      if (isSorry) perform(draw('regrets', REGRETS))
      else if (sim.mode !== 'play') goHome()
      else if (isBegging) beg()
      else if (sim.played % MENACE_EVERY === 0 && !sim.isGood) {
        perform(MENACES[(sim.played / MENACE_EVERY) % MENACES.length] ?? 'menace')
      } else {
        perform(random() > BALL_SHARE ? draw('bag', PLAYS) : random() < MACHINE_SHARE ? 'launcher' : 'ball')
      }
    }
    const [now = NAP, ...queue] = sim.queue
    sim.queue = queue
    sim.now = now
    sim.t = 0
    sim.from = sim.cat
    for (const cue of now.cues ?? []) {
      sim.cast = heed(sim.cast, cue)
      if (cue.do === 'say') sim.say = { text: cue.text, left: cue.ticks }
      if (cue.do === 'wreck') sim.wreck = cue.stage
      if (cue.do === 'wear') sim.wear = cue.wear
    }
    if (now.face !== undefined) sim.isLeftward = now.face === 'left'
    else if (now.act === 'nap') sim.isLeftward = false
    else if (now.to !== undefined && Math.abs(now.to.x - sim.cat.x) >= 1) {
      sim.isLeftward = now.to.x < sim.cat.x
    }
  }

  if (sim.now.act === 'nap' && sim.t % DREAM_EVERY === DREAM_EVERY - 100) {
    sim.say = { text: DREAMS[Math.floor(random() * DREAMS.length)] ?? 'zzz', left: 36 }
  }

  sim.cast = sim.cast.map(one => {
    if (!one.isHeld) return one
    const width = one.text?.length ?? wide(one.kind)
    const x = sim.isLeftward ? sim.cat.x - width : sim.cat.x + cat.columns
    return {
      ...one,
      x: clamp(x, 0, room.columns - width),
      y: clamp(sim.cat.y + cat.paw - Math.floor(tall(one.kind) / 2), 0, room.rows - tall(one.kind)),
      isLeftward: sim.isLeftward,
    }
  })
  return { ...sim, seed }
}

/**
 * Where it notices the cursor: close about the cat, or about where it is going,
 * and wider once they play. Nowhere for a while after, as words under it cannot
 * be selected.
 */
export function reach(sim: Sim, room: Room): Reach | null {
  dress(sim.look)
  if (sim.calm > 0) return null
  const [dx, dy] = sim.isTeasing ? [14, 5] : [6, 1]
  const at = sim.now.to ?? sim.cat
  const x = clamp(Math.round(at.x) - dx, 0, room.columns - 1)
  const y = clamp(Math.round(at.y) - dy, 0, room.rows - 1)
  return {
    x, y,
    columns: Math.min(room.columns - x, cat.columns + dx * 2),
    rows: Math.min(room.rows - y, cat.rows + dy * 2),
  }
}

/** Nothing moves but its breath: the picture can be drawn less often. */
export const isAsleep = (sim: Sim): boolean => sim.now.act === 'nap' && sim.dust.length === 0

/** Cuts a picture into runs; with `solid` rows whole, others word by word. */
function cut(
  lines: readonly string[], at: Spot, ink: Ink, isSolidRow: (row: number) => boolean,
): Piece[] {
  return lines.flatMap((line, i): Piece[] => {
    const isSolid = isSolidRow(i)
    const words = isSolid ? [line.trim()] : line.split(/\s+/)
    let from = 0
    return words.filter(word => word !== '').map(text => {
      const start = line.indexOf(text, from)
      from = start + text.length
      return { x: at.x + start, y: at.y + i, text, ink, isSolid }
    })
  })
}

/** Which way something at `to` lies from there: -1, 0 or 1 each way. */
const towards = (from: Spot, to: Spot): { x: number; y: number } => ({
  x: Math.abs(to.x - from.x) < 5 ? 0 : Math.sign(to.x - from.x),
  y: Math.abs(to.y - from.y) < 3 ? 0 : Math.sign(to.y - from.y),
})
const GLANCES = [{ x: 1, y: 0 }, { x: 0, y: 0 }, { x: -1, y: 0 }, { x: 0, y: -1 }, { x: 1, y: 0 }] as const

/** Its eyes keep to whatever moves; its lids and ears have a life of their own. */
function mien(sim: Sim, x: number, y: number): Mien {
  const from = { x: x + cat.columns / 2, y: y + Math.floor(cat.rows / 3) }
  const mover = sim.cast.find(one => one.t < one.ticks && !one.isHeld)
  const glance = GLANCES[Math.floor(sim.tick / 34) % GLANCES.length] ?? GLANCES[0]
  const look = sim.isTeasing ? towards(from, sim.cursor)
    : mover !== undefined ? towards(from, mover)
    : { x: sim.isLeftward ? -glance.x : glance.x, y: glance.y }
  return {
    look, wear: sim.wear,
    isBlinking: sim.tick % 43 < 2 || sim.tick % 131 === 4,
    twitch: sim.tick % 79 < 3 ? 'left' : sim.tick % 113 < 3 ? 'right' : undefined,
  }
}

/** A picture whose corner is at `x` and `y`, `y` to the half cell, cut to the room. */
function painted(pixels: Pixels, x: number, y: number, room: Room, ink: Ink): Piece[] {
  const top = Math.round(y * 2)
  const on = new Canvas()
  for (const one of pixels.values()) {
    const at = { x: one.x + x, y: one.y + top }
    if (at.x >= 0 && at.x < room.columns && at.y >= 0 && at.y < room.rows * 2) on.dot(at.x, at.y, one.ink)
  }
  return strips(on.pixels).map(({ x, y, runs }) => ({
    x, y, ink, isSolid: true, text: runs.map(run => run.text).join(''), runs,
  }))
}
function scaled(pixels: Pixels, by: number): Pixels {
  const on = new Canvas()
  for (const { x, y, ink } of pixels.values()) {
    for (let i = 0; i < by * by; i++) on.dot(x * by + (i % by), y * by + Math.floor(i / by), ink)
  }
  return on.pixels
}

/** Its face, right up against the glass. */
function giant(sim: Sim, room: Room): Piece[] {
  const by = room.columns >= 60 && room.rows >= 18 ? 3 : 2
  const on = new Canvas()
  const t = sim.t % 28
  head(on, 0, 0, {
    eyes: t > 24 ? 'shut' : 'wide', mouth: t % 8 < 4 && t < 20 ? 'yell' : 'none',
    look: { x: 0, y: 0 }, ears: t > 12 && t < 16 ? 'left' : 'up',
  })
  return painted(scaled(on.pixels, by), Math.round((room.columns - 11 * by) / 2), Math.round((room.rows - 5 * by) / 2), room, 'cat')
}

/** The cat as it stands now, its box's corner there. */
function self(sim: Sim, x: number, y: number, isLeftward: boolean, how: Mien, room: Room): Piece[] {
  const { act } = sim.now
  if (cat.look === 'new') return painted(pose(act, sim.t, sim.tick, isLeftward, how), x, y, room, 'cat')
  const { lines, solid } = letters(act, sim.t, sim.tick, isLeftward, how)
  return cut(lines, { x, y: Math.round(y) + cat.rows - lines.length }, 'cat', i => i >= solid[0] && i < solid[1])
}

function drawn(sim: Sim, one: Actor, room: Room): Piece[] {
  const { frames, hold, ink, isSolid, isTurning, isPixels } = art(one.kind)
  const at = { x: Math.round(one.x), y: Math.round(one.y) }
  if (one.kind === 'giant' && cat.look === 'new') return giant(sim, room)
  if (one.kind === 'twin') {
    return self(sim, at.x, one.y, !sim.isLeftward, { wear: sim.wear }, room)
  }
  // A card keeps its margins; loose words show what is between them.
  if (one.text !== undefined) {
    const lines = one.text.split('\n')
    if (isSolid !== true) return cut(lines, at, ink, () => false)
    return lines.map((text, i) => ({ x: at.x, y: at.y + i, text, ink, isSolid: true }))
  }
  const isRolling = one.kind !== 'ball' || one.t < one.ticks
  const frame = frames[isRolling ? Math.floor(sim.tick / hold) % frames.length : 0] ?? []
  const width = wide(one.kind)
  const isBack = isTurning === true && one.isLeftward
  if (isPixels === true) {
    const on = new Canvas()
    frame.forEach((line, y) => [...line].forEach((dye, x) => {
      if (dye in DYES) on.dot(isBack ? width - 1 - x : x, y, dye as Dye)
    }))
    return painted(on.pixels, at.x, one.y, room, ink)
  }
  return cut(isBack ? frame.map(line => mirror(line, width)) : frame, at, ink, () => isSolid === true)
}

const weight = (one: Piece): number => 1 + (one.runs?.length ?? 1)

export function pieces(sim: Sim, room: Room, hand?: { right: number; up: number }): Piece[] {
  dress(sim.look)
  const { act }: { act: Act } = sim.now
  const x = Math.round(sim.cat.x)
  const all: Piece[] = []

  for (const puff of sim.dust) {
    all.push({
      x: Math.round(puff.x), y: Math.round(puff.y) - (puff.age > 3 ? 1 : 0),
      text: puff.age < 2 ? '=' : puff.age < 4 ? '~' : '.', ink: 'dust', isSolid: false,
    })
  }
  const near: Piece[] = []
  for (const one of sim.cast) {
    if (act === 'nap' && one.id === 'ball') continue
    ;(art(one.kind).isClose === true || one.isHeld ? near : all).push(...drawn(sim, one, room))
  }
  const body = self(sim, x, sim.cat.y, sim.isLeftward, mien(sim, x, sim.cat.y), room)
  const top = Math.min(room.rows - 1, ...body.map(one => one.y))
  all.push(...body, ...near)

  if (act === 'nap' && sim.say === undefined) {
    const stage = Math.floor(sim.tick / 6) % 4
    const from = sim.isLeftward ? 2 : Math.round(cat.columns * 0.62)
    for (const [dx, up, text] of ([[0, 1, 'z'], [2, 2, 'z'], [4, 3, 'Z']] as const).slice(0, stage)) {
      all.push({ x: x + from + dx, y: top - up, text, ink: 'zzz', isSolid: false })
    }
  }
  if (act === 'scratch') {
    for (let i = 0; i < Math.min(5, Math.floor(sim.t / 4)); i++) {
      all.push({
        x: sim.isLeftward ? x - 1 : x + cat.columns - 2, y: top + 1 + i,
        text: sim.isLeftward ? '\\\\\\' : '///', ink: 'claw', isSolid: false,
      })
    }
  }
  if (sim.say !== undefined) {
    const text = ` ${sim.say.text} `
    all.push({
      x: clamp(x + Math.round(cat.columns / 6), 0, room.columns - text.length), y: Math.max(0, top - 1),
      text, ink: 'say', isSolid: true,
    })
  }
  if (hand !== undefined) {
    all.push(...drawn(sim, actor('ball', 'ball', landing(hand, room)), room))
  }

  // What stands half out of the room shows the half that is in it. Past the
  // limit the oldest marks go first; the cat is drawn after them all.
  const shown = all.flatMap((one): Piece[] => {
    if (one.y < 0 || one.y >= room.rows) return []
    if (one.runs !== undefined) return [one]
    const text = [...one.text].slice(Math.max(0, -one.x), Math.max(0, room.columns - one.x)).join('')
    return text.trim() === '' && !one.isSolid || text === '' ? [] : [{ ...one, x: Math.max(0, one.x), text }]
  })
  let spare = shown.reduce((sum, one) => sum + weight(one), 0) - MOST_WEIGHT
  return shown.filter(one => {
    if (spare <= 0) return true
    spare -= weight(one)
    return false
  })
}
