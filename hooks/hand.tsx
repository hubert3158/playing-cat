import type { ClientModule } from 'claude-code'

import { COLOR } from './colors'

type State = { isHeld: boolean; isOver: boolean }
type Point = { x: number; y: number; at: number }

/** The ball beside the prompt: press it, drag, and let go to throw. */
const Hand: ClientModule<Record<string, never>, State> = (_props, surface) => {
  if (surface.state === undefined) {
    let isHeld = false
    let trail: Point[] = []
    let clock = 0
    let stop: (() => void) | undefined
    surface.setState({ isHeld: false, isOver: false })
    surface.onPointer(event => {
      if (event.type === 'down') {
        isHeld = true
        stop?.()
        stop = surface.every(30, () => {
          clock += 1
        })
        trail = [{ x: event.x, y: event.y, at: clock }]
      } else if (event.type === 'move' && isHeld) {
        trail = [...trail, { x: event.x, y: event.y, at: clock }].slice(-4)
        surface.post({ kind: 'hold', x: event.x, y: event.y })
      } else if (event.type === 'up' && isHeld) {
        isHeld = false
        stop?.()
        stop = undefined
        // A flick carries on the way the hand was going.
        const first = trail[0] ?? { x: event.x, y: event.y, at: clock }
        const isFlick = clock - first.at < 8
        const push = isFlick ? 1.5 : 0
        surface.post({
          kind: 'throw',
          x: event.x + (event.x - first.x) * push,
          y: event.y + (event.y - first.y) * push,
          isClick: Math.abs(event.x) < 4 && event.y === 0,
        })
      }
      surface.setState({ isHeld, isOver: event.type !== 'leave' })
    })
  }
  const { Text } = surface.elements
  const { isHeld = false, isOver = false } = surface.state ?? {}

  return (
    <Text color={isHeld ? COLOR.dust : COLOR.ball} weight={isOver ? 'bold' : 'regular'}>
      {isHeld ? '( )' : '(◐)'}
    </Text>
  )
}

export default Hand
