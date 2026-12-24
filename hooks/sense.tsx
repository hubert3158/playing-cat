import type { ClientModule } from 'claude-code'

import type { Reach } from '../types'

const TICK_MS = 90

let at: Reach = { x: 0, y: 0, columns: 0, rows: 0 }
let room = { columns: 0, rows: 0 }
// This comes and goes with the cat's interest, and the cat counts on from the last.
let clicks = 0

/** Bare cells around the cat that tell when the cursor is over them. */
const Sense: ClientModule<{ at: Reach; room: { columns: number; rows: number } }, true> = (props, surface) => {
  at = props.at
  room = props.room
  if (surface.state === undefined) {
    let cursor: { right: number; up: number } | null = null
    let isNews = false
    surface.setState(true)
    surface.onPointer(event => {
      if (event.type === 'down') clicks += 1
      cursor = event.type === 'leave' ? null : {
        right: room.columns - 1 - at.x - event.x,
        up: room.rows - 1 - at.y - event.y,
      }
      isNews = true
    })
    surface.every(TICK_MS, () => {
      if (!isNews) return
      isNews = false
      surface.post({ kind: 'cursor', cursor, clicks })
    })
  }
  const { Box } = surface.elements

  return <Box width="100%" height="100%" />
}

export default Sense
