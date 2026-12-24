import { expect, test } from 'claude-code/testing'

import { isAsleep, landing, pieces, reach, start, step } from '../hooks/roam'
import type { Room, Sim } from '../hooks/roam'
import { MENACES, PLAYS, REGRETS } from '../hooks/scenes'
import { NO_FACTS } from '../hooks/script'
import { scars, wrecked } from '../hooks/wreck'

const ROOMS: Room[] = [{ columns: 147, rows: 33 }, { columns: 50, rows: 14 }, { columns: 30, rows: 10 }]

const isWithin = (sim: Sim, room: Room, drawn = pieces(sim, room)): boolean =>
  drawn.every(one =>
    one.x >= 0 && one.y >= 0 && one.y < room.rows && one.x + [...one.text].length <= room.columns)

test('a turn is mostly ball, rarely a menace, and in the end everything, all over the room', () => {
  const room = ROOMS[0] as Room
  let sim = start(room, 7)
  const counts = new Map<string, number>()
  let scenes = 0
  let [left, right, high, low] = [Infinity, 0, Infinity, 0]
  for (let i = 0; i < 400000; i++) {
    const was = sim
    sim = step(sim, room, 'busy')
    left = Math.min(left, sim.cat.x)
    right = Math.max(right, sim.cat.x)
    high = Math.min(high, sim.cat.y)
    low = Math.max(low, sim.cat.y)
    if (sim.played === was.played) continue
    scenes += 1
    counts.set(sim.scene, (counts.get(sim.scene) ?? 0) + 1)
  }
  const share = (names: readonly string[]): number =>
    names.reduce((sum, name) => sum + (counts.get(name) ?? 0), 0) / scenes
  expect(share(['launcher', 'ball']) > 0.6).toBe(true)
  expect(share(['launcher']) > 0.5).toBe(true)
  expect(share(MENACES) <= 1 / 39).toBe(true)
  expect([...PLAYS, ...MENACES].filter(name => !counts.has(name))).toEqual([])
  expect(left <= 1 && right >= room.columns - 23 && high <= 1 && low >= room.rows - 9).toBe(true)
  for (let i = 0; i < 100; i++) sim = step(sim, room, 'idle')
  expect(isAsleep(sim)).toBe(true)
})

test('its machine fires what it was fed, and the cat gets every ball back', () => {
  for (const [room, look] of [...ROOMS, { columns: 42, rows: 20 }].flatMap(one => [[one, 'old'], [one, 'new']] as const)) {
    for (let seed = 1; seed < 6; seed++) {
      let sim = start(room, seed * 7919, { look })
      let shots = 0
      let was = true
      do {
        sim = step(sim, room, 'idle', { wish: { n: 1, name: 'launcher' } })
        const isOut = sim.cast.some(one => one.id === 'ball')
        const machine = sim.cast.find(one => one.id === 'launcher')
        if (machine !== undefined && machine.x < room.columns - 23) throw new Error('not at the right')
        if (isOut && !was) shots += 1
        was = isOut
        if (shots % 2 === 1 && !isWithin(sim, room)) throw new Error(`${seed} leaves ${room.columns}`)
      } while (sim.scene === 'launcher')
      expect(shots >= 2 && shots <= 3 && was).toBe(true)
    }
  }
})

test('a thrown ball lands where it was thrown, and the cat brings it back', () => {
  const room = ROOMS[0] as Room
  const toss = { n: 1, right: 100, up: 20 }
  let sim = start(room, 7)
  for (let i = 0; i < 14; i++) sim = step(sim, room, 'busy', { toss })
  const ball = () => sim.cast.find(one => one.id === 'ball')
  expect([ball()?.x, ball()?.y]).toEqual(Object.values(landing(toss, room)))
  let isCarried = false
  for (let i = 0; i < 200 && sim.scene === 'fetch'; i++) {
    isCarried ||= ball()?.isHeld === true
    if (sim.say?.text === 'again!') break
    sim = step(sim, room, 'busy', { toss })
  }
  expect(isCarried).toBe(true)
  expect((ball()?.x ?? 0) > room.columns - 35).toBe(true)
})

test('it plays with a cursor that comes near, then leaves it alone for a while', () => {
  const room = ROOMS[0] as Room
  const played = new Set<string>()
  for (let seed = 1; seed < 400; seed += 13) {
    let sim = start(room, seed)
    for (let i = 0; i < 40; i++) sim = step(sim, room, 'busy')
    const cursor = { x: 60, y: 15, clicks: 0 }
    let ticks = 0
    do {
      sim = step(sim, room, 'busy', { cursor: { ...cursor, x: 60 + (ticks % 30) } })
      played.add(sim.now.act)
      expect(isWithin(sim, room)).toBe(true)
      ticks += 1
    } while (sim.isTeasing && ticks < 400)
    expect(sim.isTeasing).toBe(false)
    expect(reach(sim, room)).toBe(null)
    for (let i = 0; i < 61; i++) sim = step(sim, room, 'busy')
    const near = reach(sim, room)
    expect(near !== null && near.x + near.columns <= room.columns && near.rows <= 15).toBe(true)
  }
  expect(['hang', 'leap', 'run', 'bat', 'bunt', 'hiss'].filter(act => !played.has(act))).toEqual([])
  const petted = step(start(room, 3), room, 'idle', { cursor: { x: 140, y: 30, clicks: 1 } })
  expect(petted.say?.text).toMatch(/purr/)
})

test('it wrecks the working line now and then, and always puts it right', () => {
  const room = ROOMS[0] as Room
  let sim = start(room, 7)
  const done = new Set<string>()
  let broken = 0
  for (let i = 0; i < 150000; i++) {
    sim = step(sim, room, 'busy', { word: 'Calculating' })
    if ((MENACES as readonly string[]).includes(sim.scene)) done.add(sim.scene)
    broken = sim.wreck === 0 ? 0 : broken + 1
    if (broken >= 300) throw new Error(`${sim.scene} leaves it broken`)
  }
  expect(done.size).toBe(MENACES.length)
  expect(wrecked('Calculating', 0)).toBe('Calculating')
  for (const stage of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) expect(wrecked('Calculating', stage) === 'Calculating').toBe(false)
  expect(scars(0, 80)).toEqual([])
  // The clock at the end of the row stays in sight.
  expect(scars(3, 150).every(mark => mark.left + mark.text.length <= 132)).toBe(true)
})

test('told to behave it drops the menace it is at and starts no more, unless asked', () => {
  const room = ROOMS[0] as Room
  const isBad = (sim: Sim) => (MENACES as readonly string[]).includes(sim.scene)
  let sim = start(room, 7)
  while (!isBad(sim) || sim.wreck === 0) sim = step(sim, room, 'busy')
  const seen = new Set<string>()
  for (let i = 0; i < 60000; i++) {
    sim = step(sim, room, 'busy', { isGood: true })
    seen.add(sim.scene)
    if (isBad(sim) || sim.wreck !== 0) throw new Error(`${sim.scene} at ${i}`)
  }
  expect(seen.size > 20).toBe(true)
  sim = step(sim, room, 'busy', { isGood: true, wish: { n: 1, name: 'giant' } })
  expect(sim.scene).toBe('giant')
})

test('it thinks twice about a menace: it puts itself in timeout, and a ball or a pet lets it off', () => {
  const room = ROOMS[0] as Room
  let sim = start(room, 7)
  const after = new Map<string, number>()
  let menaces = 0
  for (let i = 0; i < 400000; i++) {
    const was = sim.scene
    sim = step(sim, room, 'busy')
    if (sim.scene === was) continue
    if ((MENACES as readonly string[]).includes(was)) menaces += 1
    if (!REGRETS.includes(sim.scene)) continue
    // Never out of the blue.
    if (!(MENACES as readonly string[]).includes(was)) throw new Error(`${sim.scene} after ${was}`)
    after.set(sim.scene, (after.get(sim.scene) ?? 0) + 1)
  }
  const sorry = [...after.values()].reduce((sum, n) => sum + n, 0)
  expect(sorry > menaces * 0.6 && sorry < menaces).toBe(true)
  expect(sim.crimes >= menaces).toBe(true)
  expect(REGRETS.filter(name => !after.has(name))).toEqual([])

  const said = (from: Sim, asks: Parameters<typeof step>[3], ticks: number): string => {
    let now = from
    let all = ''
    for (let i = 0; i < ticks; i++) {
      now = step(now, room, 'idle', asks)
      if (now.say !== undefined) all += `${now.say.text}|`
    }
    return all
  }
  const wish = { n: 1, name: 'timeout' }
  let alone = start(room, 3)
  for (let i = 0; i < 130; i++) alone = step(alone, room, 'idle', { wish })
  expect(alone.cast.some(one => one.text?.includes('TIMEOUT'))).toBe(true)
  expect(said(alone, { wish, toss: { n: 1, right: 60, up: 5 } }, 80)).toMatch(/timeout's over!/)
  const cursor = { x: alone.cat.x + 5, y: alone.cat.y + 3, clicks: 1 }
  expect(said(alone, { wish, cursor }, 80)).toMatch(/am i forgiven/)
})

test('petted too much it bites, and it knows how long you were gone', () => {
  const room = ROOMS[0] as Room
  let sim = start(room, 3)
  const said: string[] = []
  for (let clicks = 1; clicks <= 5; clicks++) {
    for (let i = 0; i < 4; i++) sim = step(sim, room, 'idle', { cursor: { x: 140, y: 30, clicks } })
    said.push(sim.say?.text ?? '')
  }
  expect(said.slice(0, 3).every(text => /purrrr/.test(text))).toBe(true)
  expect(said.slice(3)).toEqual(['careful', '...enough.'])
  expect(sim.pets).toBe(5)

  let back = start(room, 3)
  let words = ''
  const facts = { ...NO_FACTS, visits: 4, hoursAway: 75 }
  for (let i = 0; i < 200; i++) {
    back = step(back, room, 'busy', { facts })
    words += back.say?.text ?? ''
  }
  expect(words).toMatch(/3 days\. i counted\./)
})

test('begging comes after a minute in the pane, then waits longer each time, and never anywhere else', () => {
  const room = { columns: 42, rows: 20 }
  const begun = (isPenned: boolean): number[] => {
    let sim = start(room, 5, { look: 'old' })
    const at: number[] = []
    for (let i = 0; i < 24000; i++) {
      const { begs } = sim
      sim = step(sim, room, 'idle', { isPenned })
      if (sim.begs > begs) at.push(i)
    }
    return at
  }
  const at = begun(true)
  const gaps = at.map((one, i) => one - (at[i - 1] ?? 0))
  expect(gaps.slice(0, 3).map(gap => Math.round(gap / 667))).toEqual([1, 4, 8])
  expect(begun(false)).toEqual([])
})
