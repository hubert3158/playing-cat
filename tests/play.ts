import { expect, test } from 'claude-code/testing'

import { ACTS } from '../hooks/poses'
import { isAsleep, pieces, start, step } from '../hooks/roam'
import type { Room, Sim } from '../hooks/roam'
import { NAMES } from '../hooks/scenes'
import type { Look } from '../types'

const isWithin = (sim: Sim, room: Room, drawn = pieces(sim, room)): boolean =>
  drawn.every(one =>
    one.x >= 0 && one.y >= 0 && one.y < room.rows && one.x + [...one.text].length <= room.columns)

const PARTS = 8
/** Every trick there is, by this cat, in each of these rooms. */
export function playAll(look: Look, rooms: readonly Room[]): void {
  const acts = new Set<string>()
  for (const [i, room] of rooms.flatMap(one => Array(PARTS).fill(one) as Room[]).entries()) {
    const part = i % PARTS
    test(`every scene of the ${look} cat plays to its end in ${room.columns} by ${room.rows}, then the cat naps (${part + 1} of ${PARTS})`, () => {
      const wrong: string[] = []
      for (const [i, name] of NAMES.entries()) {
        if (i % PARTS !== part) continue
        let sim = start(room, 11 + i * 977, { look })
        let ticks = 0
        do {
          const was = sim
          sim = step(sim, room, 'idle', { wish: { n: 1, name }, isPenned: part % 2 === 0 })
          acts.add(sim.now.act)
          const far = Math.max(Math.abs(sim.cat.x - was.cat.x), Math.abs(sim.cat.y - was.cat.y))
          if (far >= 6) wrong.push(`${name} jumps ${far} at ${ticks} in ${room.columns}`)
          const drawn = pieces(sim, room)
          if (!isWithin(sim, room, drawn)) wrong.push(`${name} leaves the room at ${ticks} in ${room.columns}`)
          if (!drawn.some(one => one.ink === 'cat')) wrong.push(`${name} loses the cat`)
          ticks += 1
        } while (!isAsleep(sim) && ticks < 1500)
        if (!isAsleep(sim)) wrong.push(`${name} never ends`)
        if (sim.wreck !== 0) wrong.push(`${name} leaves the working line broken`)
        if (sim.cast.length !== 1) wrong.push(`${name} leaves things behind`)
      }
      expect([...new Set(wrong)].slice(0, 12)).toEqual([])
    })
  }

  test('between them the scenes use every pose but the one for the cursor', () => {
    expect(ACTS.filter(act => !acts.has(act))).toEqual(['hang'])
  })
}
