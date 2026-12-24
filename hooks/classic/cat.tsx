import type { ClientModule } from 'claude-code'

import type { Mood } from '../../types'
import { CAPTION, draw } from './scene'
import type { Ink } from './scene'

const COLOR: Record<Ink, string> = {
  cat: '#f0a35e',
  ball: '#e86aa6',
  zzz: '#8fb8e8',
  floor: '#666666',
}
const TICK_MS = 110
// At rest only every sixth tick changes the picture enough to draw.
const REST_EVERY = 6

// The timer outlives each call of the module, so it reads the mood from here.
let mood: Mood = 'idle'

const Cat: ClientModule<{ mood: Mood }, number> = (props, surface) => {
  mood = props.mood
  if (surface.state === undefined) {
    let tick = 0
    surface.setState(0)
    surface.every(TICK_MS, () => {
      tick += 1
      if (surface.isMotionReduced) return
      if (mood === 'busy' || tick % REST_EVERY === 0) surface.setState(tick)
    })
  }

  const { Box, Text } = surface.elements
  const tick = surface.isMotionReduced ? 0 : (surface.state ?? 0)

  return (
    <Box flexDirection="column">
      {draw(props.mood, tick, surface.columns).map(row => (
        <Box flexDirection="row" height={1}>
          {row.map(run => (
            <Text color={COLOR[run.ink]} wrap="clip">{run.text}</Text>
          ))}
        </Box>
      ))}
      <Text dimColor>{CAPTION[props.mood]}</Text>
    </Box>
  )
}

export default Cat
