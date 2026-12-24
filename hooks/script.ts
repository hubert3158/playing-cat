import type { Kind } from './cast'
import { tall, wide } from './cast'
import type { Wear } from './body'
import { cat } from './look'
import type { Act } from './poses'

export type Room = { columns: number; rows: number }
export type Spot = { x: number; y: number }
export type Path = 'line' | 'arc' | 'flutter' | 'fall' | 'hop' | 'zip'
/** What happens around the cat as a step begins. Spots are an art's top left. */
export type Cue =
  | { do: 'put'; id: string; kind: Kind; at: Spot; isLeftward?: boolean; text?: string }
  | { do: 'move'; id: string; to: Spot; ticks: number; path: Path }
  | { do: 'hold' | 'drop' | 'gone'; id: string }
  | { do: 'say'; text: string; ticks: number }
  /** Puts something on its head, or takes it off. */
  | { do: 'wear'; wear: Wear | undefined }
  /** Damage to the line that says Claude is working: 0 is whole. */
  | { do: 'wreck'; stage: number }
export type Step = {
  act: Act
  ticks: number
  to?: Spot
  lift?: number
  face?: 'left' | 'right'
  /** Goes after the cursor for as long as it lasts, instead of to a place. */
  after?: 'chase' | 'hang' | 'watch'
  cues?: Cue[]
}

const RUN_SPEED = 2.5
const SKID = 9

export const clamp = (n: number, low: number, high: number): number =>
  Math.max(low, Math.min(Math.max(low, high), n))
export const limits = (room: Room): Spot => ({
  x: Math.max(0, room.columns - cat.columns),
  y: Math.max(0, room.rows - cat.rows),
})

export const block = (lines: readonly string[]): string => {
  const width = Math.max(...lines.map(line => [...line].length))
  return lines.map(line => ` ${line.padEnd(width)} `).join('\n')
}

/** What it knows about you and itself: nothing you wrote, only counts and the clock. */
export type Facts = {
  /** Of the day, 0 to 23, and of the week, Sunday 0. */
  hour: number
  day: number
  /** Sessions it has lived through, this one too, and hours since the last. */
  visits: number
  hoursAway: number
  /** Over all of them. */
  crimes: number
  pets: number
  throws: number
  /** Minutes Claude has been at this turn. */
  minutes: number
}
export const NO_FACTS: Facts = {
  hour: 12, day: 3, visits: 1, hoursAway: 0, crimes: 0, pets: 0, throws: 0, minutes: 0,
}

/** Writes a scene as steps, keeping track of where the cat will be. */
export class Script {
  readonly steps: Step[] = []
  readonly edge: Spot
  /** The same scene came just before. */
  isAgain = false
  /** It is in its pane at the side, and would rather not be. */
  isPenned = false
  private waiting: Cue[] = []

  constructor(
    readonly room: Room,
    public at: Spot,
    readonly random: () => number,
    readonly facts: Facts = NO_FACTS,
  ) {
    this.edge = limits(room)
  }

  get floor(): number {
    return this.at.y + cat.rows - 1
  }
  get isOnLeft(): boolean {
    return this.at.x < this.edge.x / 2
  }
  int(low: number, high: number): number {
    return Math.round(low + this.random() * (Math.max(low, high) - low))
  }
  pick<T>(list: readonly T[]): T {
    return list[Math.min(list.length - 1, Math.floor(this.random() * list.length))] as T
  }
  /** A place for the cat, with a row free above it for what it says. */
  spot(): Spot {
    return { x: this.int(0, this.edge.x), y: this.int(Math.min(2, this.edge.y), this.edge.y) }
  }
  far(y = this.at.y): Spot {
    return { x: this.isOnLeft ? this.edge.x : 0, y }
  }
  /** Where an art stands on the cat's own floor. */
  on(kind: Kind, x: number, floor = this.floor): Spot {
    return { x: clamp(x, 0, this.room.columns - wide(kind)), y: floor - tall(kind) + 1 }
  }
  /** Somewhere in the middle, with room for the cat at either side of it. */
  middle(kind: Kind): number {
    return this.int(
      Math.min(cat.columns + 2, this.room.columns / 2),
      Math.max(this.room.columns / 2, this.room.columns - cat.columns - 2 - wide(kind)),
    )
  }
  beside(x: number, kind: Kind, floor = this.floor): { to: Spot; face: 'left' | 'right' } {
    const y = clamp(floor - cat.rows + 1, 0, this.edge.y)
    const left = x - cat.columns
    const right = x + wide(kind)
    const isFromLeft = left >= 0 && (right > this.edge.x || this.at.x <= x)
    return isFromLeft
      ? { to: { x: left, y }, face: 'right' }
      : { to: { x: clamp(right, 0, this.edge.x), y }, face: 'left' }
  }

  cue(...cues: Cue[]): this {
    this.waiting.push(...cues)
    return this
  }
  put(id: string, kind: Kind, at: Spot, isLeftward = false): this {
    return this.cue({ do: 'put', id, kind, at, isLeftward })
  }
  move(id: string, to: Spot, ticks: number, path: Path = 'line'): this {
    return this.cue({ do: 'move', id, to, ticks, path })
  }
  /** Loose letters, or a whole word. */
  scrap(id: string, text: string, at: Spot): this {
    return this.mark(id, 'scrap', text, at)
  }
  mark(id: string, kind: Kind, text: string, at: Spot): this {
    return this.cue({ do: 'put', id, kind, at, text })
  }
  /** Tears there in short bounds, doing something at each one. */
  tear(to: Spot, at: (from: Spot, to: Spot) => void, stride = 9): this {
    const from = this.at
    const count = Math.max(1, Math.ceil(Math.max(Math.abs(to.x - from.x) / stride, Math.abs(to.y - from.y) / 3)))
    for (let i = 1; i <= count; i++) {
      const next = {
        x: Math.round(from.x + ((to.x - from.x) * i) / count),
        y: Math.round(from.y + ((to.y - from.y) * i) / count),
      }
      at(this.at, next)
      this.slide('run', next, 5)
    }
    return this
  }
  wreck(stage: number): this {
    return this.cue({ do: 'wreck', stage })
  }
  gone(...ids: string[]): this {
    return this.cue(...ids.map((id): Cue => ({ do: 'gone', id })))
  }
  say(text: string, ticks = 16): this {
    return this.cue({ do: 'say', text, ticks })
  }
  /** Says it for as long as it takes to read, in that pose; one of them, if there are several. */
  talk(text: string | readonly string[], act: Act = 'sit', face?: 'left' | 'right'): this {
    const line = typeof text === 'string' ? text : this.pick(text)
    const ticks = clamp(Math.round(15 + line.length * 0.8), 20, 48)
    return this.say(line, ticks).act(act, ticks + 3, face)
  }
  wear(wear?: Wear): this {
    return this.cue({ do: 'wear', wear })
  }
  /** A card of several lines, all as wide as the widest. */
  card(id: string, kind: Kind, lines: readonly string[], at: Spot): this {
    return this.mark(id, kind, block(lines), at)
  }

  private push(step: Step): this {
    this.steps.push(this.waiting.length > 0 ? { ...step, cues: this.waiting } : step)
    this.waiting = []
    if (step.to !== undefined) this.at = step.to
    return this
  }
  act(act: Act, ticks: number, face?: 'left' | 'right'): this {
    return this.push(face === undefined ? { act, ticks } : { act, ticks, face })
  }
  after(how: 'chase' | 'hang' | 'watch', act: Act, ticks: number): this {
    return this.push({ act, ticks, after: how })
  }
  /** Moves in a pose of its own, `speed` cells a tick. */
  slide(act: Act, to: Spot, speed: number, face?: 'left' | 'right'): this {
    const way = Math.max(Math.abs(to.x - this.at.x), Math.abs(to.y - this.at.y) * 2)
    const step: Step = { act, ticks: Math.max(1, Math.ceil(way / speed)), to }
    return this.push(face === undefined ? step : { ...step, face })
  }
  /** Runs there, ending in a skid when it was long enough to get up speed. */
  dash(to: Spot): this {
    const dx = to.x - this.at.x
    if (Math.abs(dx) < SKID * 3) return this.slide('run', to, RUN_SPEED)
    this.slide('run', { x: to.x - Math.sign(dx) * SKID, y: to.y }, RUN_SPEED)
    return this.push({ act: 'skid', ticks: 8, to })
  }
  leap(to: Spot, lift = 5, act: Act = 'leap'): this {
    return this.push({ act, ticks: this.leapTicks(to), to, lift })
  }
  leapTicks(to: Spot): number {
    return Math.ceil(Math.max(10, Math.abs(to.x - this.at.x) / 3, Math.abs(to.y - this.at.y) / 1.5))
  }
  /** Ticks since step `from`, for timing what else moves meanwhile. */
  since(from: number): number {
    return this.steps.slice(from).reduce((sum, step) => sum + step.ticks, 0)
  }
}
