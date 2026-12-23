import type { ClientModule } from 'claude-code'

import type { Cursor, Hand, Mood, Reach, Throw, Wish } from '../types'
import { COLOR, FILL } from './colors'
import { isAsleep, pieces, reach, start, step } from './roam'
import type { Asks, Room, Sim } from './roam'

type Props = {
  mood: Mood
  wish: Wish
  toss: Throw
  hand: Hand | null
  cursor: Cursor | null
  word: string
  /** Hung from the line that says Claude is working, not from the corner. */
  isOnLine: boolean
  /** How far this region stands in from the window's right edge and its foot. */
  inset: { right: number; up: number }
}
const PLAIN_FILL = '#262626'
const TICK_MS = 90
const REST_EVERY = 6
// A new region costs a redraw of the line it hangs from.
const POST_EVERY = 4

// The timer outlives each call of the module, so it reads these from here.
let now: Props | undefined
let room: Room = { columns: 0, rows: 0 }
// The line this hangs from comes and goes within a turn: go on from where it was.
const kept = new Map<string, Sim>()
// Asked for and played already, in whichever room.
let done = { wish: 0, toss: 0 }

const seat = (from: { right: number; up: number }, by: Props['inset']): Hand => ({
  right: from.right - by.right,
  up: from.up - by.up,
})

const heard = (from: Props, inside: Room): Asks => ({
  wish: from.wish,
  toss: { n: from.toss.n, ...seat(from.toss, from.inset) },
  word: from.word,
  cursor: from.cursor === null ? undefined : {
    x: inside.columns - 1 - from.cursor.right,
    y: inside.rows - 1 - from.cursor.up,
    clicks: from.cursor.clicks,
  },
})
const isNear = (a: Reach | null, b: Reach | null): boolean =>
  a === null || b === null ? a === b
    : Math.abs(a.x - b.x) < 4 && Math.abs(a.y - b.y) < 2 && a.rows === b.rows
      && Math.abs(a.columns - b.columns) < 4

const Roamer: ClientModule<Props, Sim> = (props, surface) => {
  now = props
  room = { columns: surface.columns, rows: surface.rows }
  const asks = heard(props, room)
  if (surface.state === undefined) {
    let sim: Sim | undefined
    let told: { reach: Reach | null; wreck: number } | undefined
    const seed = 1 + Math.floor(Math.random() * 2147483645)
    surface.setState(start(room, seed, asks))
    surface.every(TICK_MS, () => {
      if (room.columns === 0 || now === undefined) return
      const key = `${room.columns}x${room.rows}`
      const asked = heard(now, room)
      if (sim === undefined) {
        const last = kept.get(key) ?? start(room, seed, asked)
        sim = { ...last, seen: { ...last.seen, ...done } }
      }
      const isStill = now.mood !== 'busy' && isAsleep(sim)
      sim = surface.isMotionReduced ? start(room, seed, asked) : step(sim, room, now.mood, asked)
      kept.set(key, sim)
      done = { wish: sim.seen.wish, toss: sim.seen.toss }
      const tell = { reach: surface.isMotionReduced ? null : reach(sim, room), wreck: sim.wreck }
      const isWrecking = told?.wreck !== tell.wreck
      if (told === undefined || isWrecking
        || (sim.tick % POST_EVERY === 0 && !isNear(told.reach, tell.reach))) {
        told = tell
        surface.post({ kind: 'cat', isOnLine: now.isOnLine, ...tell })
      }
      if (!isStill || !isAsleep(sim) || sim.tick % REST_EVERY === 0) surface.setState(sim)
    })
  }

  const { Box, Text } = surface.elements
  const sim = surface.state ?? start(room, 1, asks)
  const hand = props.hand === null ? undefined : seat(props.hand, props.inset)

  return (
    <Box width="100%" height="100%">
      {pieces(sim, room, hand).map(one => (
        <Box position="absolute" left={one.x} top={one.y} height={1}>
          {one.isSolid ? (
            <Text color={COLOR[one.ink]} backgroundColor={FILL[one.ink] ?? PLAIN_FILL} wrap="clip">
              {one.text}
            </Text>
          ) : (
            <Text color={COLOR[one.ink]} weight="bold" wrap="clip">{one.text}</Text>
          )}
        </Box>
      ))}
    </Box>
  )
}

export default Roamer
