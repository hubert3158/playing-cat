import { expect, test } from 'claude-code/testing'

import { ACTS } from '../hooks/poses'
import { isAsleep, landing, pieces, reach, start, step } from '../hooks/roam'
import type { Room, Sim } from '../hooks/roam'
import { MENACES, NAMES } from '../hooks/scenes'
import { scars, wrecked } from '../hooks/wreck'

const ROOMS: Room[] = [{ columns: 147, rows: 33 }, { columns: 40, rows: 8 }, { columns: 20, rows: 6 }]
const KEEPERS = { mood: 'idle' as const }

const isWithin = (sim: Sim, room: Room): boolean =>
  pieces(sim, room).every(one =>
    one.x >= 0 && one.y >= 0 && one.y < room.rows && one.x + [...one.text].length <= room.columns)

const PARTS = 4
const acts = new Set<string>()
for (const [i, room] of ROOMS.flatMap(one => Array(PARTS).fill(one) as Room[]).entries()) {
  const part = i % PARTS
  test(`every scene plays to its end in ${room.columns} by ${room.rows}, then the cat naps (${part + 1} of ${PARTS})`, () => {
    const wrong: string[] = []
    for (const [i, name] of NAMES.entries()) {
      if (i % PARTS !== part) continue
      let sim = start(room, 11 + i * 977)
      let ticks = 0
      do {
        const was = sim
        sim = step(sim, room, KEEPERS.mood, { wish: { n: 1, name } })
        acts.add(sim.now.act)
        const far = Math.max(Math.abs(sim.cat.x - was.cat.x), Math.abs(sim.cat.y - was.cat.y))
        if (far >= 6) wrong.push(`${name} jumps ${far} at ${ticks} in ${room.columns}`)
        const drawn = pieces(sim, room)
        if (!isWithin(sim, room)) wrong.push(`${name} leaves the room at ${ticks} in ${room.columns}`)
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

test('through a turn all scenes come round, all over the room, then it goes home', () => {
  const room = ROOMS[0] as Room
  let sim = start(room, 7)
  const seen = new Set<string>()
  const xs: number[] = []
  const ys: number[] = []
  for (let i = 0; i < 30000; i++) {
    sim = step(sim, room, 'busy')
    seen.add(sim.scene)
    xs.push(sim.cat.x)
    ys.push(sim.cat.y)
  }
  expect(NAMES.filter(name => !seen.has(name))).toEqual([])
  expect(Math.min(...xs) <= 1 && Math.max(...xs) >= room.columns - 14).toBe(true)
  expect(Math.min(...ys) <= 1 && Math.max(...ys) >= room.rows - 6).toBe(true)
  for (let i = 0; i < 100; i++) sim = step(sim, room, 'idle')
  expect(isAsleep(sim)).toBe(true)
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
  expect((ball()?.x ?? 0) > room.columns - 25).toBe(true)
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
  for (let i = 0; i < 12000; i++) {
    sim = step(sim, room, 'busy', { word: 'Calculating' })
    if ((MENACES as readonly string[]).includes(sim.scene)) done.add(sim.scene)
    broken = sim.wreck === 0 ? 0 : broken + 1
    expect(broken < 300).toBe(true)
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
  for (let i = 0; i < 12000; i++) {
    sim = step(sim, room, 'busy', { isGood: true })
    seen.add(sim.scene)
    if (isBad(sim) || sim.wreck !== 0) throw new Error(`${sim.scene} at ${i}`)
  }
  expect(seen.size > 20).toBe(true)
  sim = step(sim, room, 'busy', { isGood: true, wish: { n: 1, name: 'giant' } })
  expect(sim.scene).toBe('giant')
})

const CELL = {
  plugin: 'playing-cat',
  component: 'BesidePrompt',
  props: { maxColumns: 20, floatRows: 30, floatColumns: 120, isWorking: false, view: {} },
} as const
const run = (args: string) => ({
  command: 'cat', args, origin: { kind: 'composer' },
  presentation: { isFullscreen: true, columns: 170 },
}) as never

test('/cat plays a trick, throws the ball, and hides both cat and ball', async ($, on) => {
  on('session.state', (_, e) => ({ status: e.status }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>nothing</Text>
  })

  const ui = await $.ui.mount({ ...CELL, surface: 'terminal' })
  await ui.resize({ columns: 120, rows: 30, in: 'roamer' })
  await ui.advance(300)
  expect(await ui.find({ in: 'hand', type: 'Text', text: /◐/ })).toBeDefined()

  const isSeen = async (text: RegExp): Promise<boolean> => {
    for (let i = 0; i < 250; i++) {
      await ui.advance(90)
      if (await ui.find({ in: 'roamer', type: 'Text', text })) return true
    }
    return false
  }
  await $.command.run(run('dance'))
  expect(await isSeen(/♪/)).toBe(true)

  const asked = await $.command.run(run('menace'))
  expect(asked.text).toMatch(/when Claude works/)
  await $.command.run(run('throw'))
  expect(await isSeen(/again!/)).toBe(true)

  // Dragged 40 left and 12 up from its cell, and held there before letting go.
  await ui.pointer({ in: 'hand', type: 'down', x: 1, y: 0, button: 'left' })
  await ui.pointer({ in: 'hand', type: 'move', x: -40, y: -12, button: 'left' })
  await ui.advance(400)
  const isBallThere = async () =>
    (await ui.findAll({ in: 'roamer', type: 'Box' })).some(box =>
      box.props.left === 77 && box.props.top === 22 && /[◐◓◑◒]/.test(box.text))
  expect(await isBallThere()).toBe(true)
  await ui.pointer({ in: 'hand', type: 'up', x: -40, y: -12, button: 'left' })
  await ui.advance(90 * 3)
  expect(await isBallThere()).toBe(false)
  await ui.advance(90 * 11)
  expect(await isBallThere()).toBe(true)

  await $.command.run(run(''))
  expect(await ui.find({ type: 'Client' })).toBeUndefined()
  await ui.unmount()
})

test('the messiest scenes still draw in a very large window', async ($, on) => {
  on('session.state', (_, e) => ({ status: e.status }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>nothing</Text>
  })
  const ui = await $.ui.mount({ ...CELL, surface: 'terminal' })
  await ui.resize({ columns: 400, rows: 100, in: 'roamer' })
  await ui.advance(300)
  await $.command.run(run('rampage'))
  let most = 0
  for (let i = 0; i < 120; i++) {
    await ui.advance(90 * 4)
    most = Math.max(most, (await ui.findAll({ in: 'roamer', type: 'Text' })).length)
  }
  expect(most > 300).toBe(true)
  expect(await ui.find({ in: 'roamer', type: 'Text', text: /\S/ })).toBeDefined()
  await ui.unmount()
})

test('damage changes the word on the working line, never a message or the prompt', async ($, on) => {
  on('session.state', (_, e) => ({ status: e.status }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    const props = e.props as { word?: string; message?: string | null }
    return <Text>{props.message ?? props.word ?? ''}</Text>
  })
  const line = (message: string | null) => ({
    plugin: 'playing-cat', component: 'Spinner' as const, surface: 'terminal' as const,
    viewport: { columns: 150, rows: 40, isFullscreen: true },
    props: { word: 'Calculating', message, suffix: '…', mode: 'thinking' as const },
  })

  const ui = await $.ui.mount(line(null))
  expect(await ui.find({ type: 'Text', text: 'Calculating' })).toBeDefined()
  await ui.post({ kind: 'cat', reach: { x: 5, y: 5, columns: 20, rows: 7 }, wreck: 3, isOnLine: true }, { in: 'roamer' })
  expect(await ui.find({ type: 'Text', text: /was here/ })).toBeDefined()
  expect(await ui.find({ type: 'Client', key: 'sense' })).toBeDefined()
  await ui.unmount()

  const told = await $.ui.mount(line('Retrying in 5s'))
  expect(await told.find({ type: 'Text', text: 'Retrying in 5s' })).toBeDefined()
  await told.unmount()

  await $.session.state({ status: 'idle' })
  const next = await $.ui.mount(line(null))
  expect(await next.find({ type: 'Text', text: 'Calculating' })).toBeDefined()
  await next.unmount()
})
