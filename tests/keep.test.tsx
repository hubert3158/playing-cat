import { expect, test } from 'claude-code/testing'

const run = (args: string, isFullscreen = true) => ({
  command: 'cat', args, origin: { kind: 'composer' }, presentation: { isFullscreen, columns: 170 },
}) as never
const START = { cwd: '/', surface: 'terminal', isInteractive: true } as const
const CELL = {
  plugin: 'playing-cat', component: 'BesidePrompt', surface: 'terminal',
  props: { maxColumns: 20, floatRows: 30, floatColumns: 120, isWorking: false, view: {} },
} as const

test('hidden and well behaved are remembered, and no trick is claimed where none shows', async ($, on) => {
  const kept = new Map<string, unknown>()
  on('store.get', (_, e) => ({ value: kept.get(e.key) }))
  on('store.set', (_, e) => {
    kept.set(e.key, e.value)
    return { value: undefined }
  })
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>nothing</Text>
  })
  const isThere = async (): Promise<boolean> => {
    const ui = await $.ui.mount(CELL)
    const found = await ui.find({ type: 'Client', key: 'hand' })
    await ui.unmount()
    return found !== undefined
  }

  expect((await $.command.run(run('behave'))).text).toMatch(/will behave/)
  expect(kept.get('isGood')).toBe(true)
  expect((await $.command.run(run('misbehave'))).text).toMatch(/menace again/)
  expect(kept.get('isGood')).toBe(false)

  expect((await $.command.run(run('dance', false))).text).toMatch(/only roams in the fullscreen/)
  expect((await $.command.run(run('dance'))).text).toBe('Cat does: dance')

  expect(await isThere()).toBe(true)
  await $.command.run(run(''))
  expect(kept.get('place')).toBe('hidden')
  expect(await isThere()).toBe(false)

  // As a new session finds it: what is kept decides.
  kept.set('place', 'roam')
  await $.session.start(START)
  expect(await isThere()).toBe(true)
  kept.set('place', 'hidden')
  await $.session.start(START)
  expect(await isThere()).toBe(false)
})

test('/cat old and /cat new swap the cat, and the choice is remembered', async ($, on) => {
  const kept = new Map<string, unknown>()
  on('store.get', (_, e) => ({ value: kept.get(e.key) }))
  on('store.set', (_, e) => {
    kept.set(e.key, e.value)
    return { value: undefined }
  })
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.state', (_, e) => ({ status: e.status }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>nothing</Text>
  })
  await $.session.state({ status: 'idle' })
  const ui = await $.ui.mount(CELL)
  const drawn = async (key: string): Promise<string> => {
    await ui.resize({ columns: 110, rows: 28, in: key })
    await ui.advance(900)
    return (await ui.findAll({ in: key, type: 'Text' })).map(one => one.text).join('')
  }
  expect(await drawn('roamer')).toMatch(/[▀▄█]/)

  expect((await $.command.run(run('old'))).text).toMatch(/old cat is back/)
  expect(kept.get('look')).toBe('old')
  const old = await drawn('classic')
  expect(old).toMatch(/[/\\]/)
  expect(old).not.toMatch(/[▀▄█]/)
  expect(await ui.find({ type: 'Client', key: 'roamer' })).toBeUndefined()
  expect((await $.command.run(run('launcher'))).text).toMatch(/Only the new cat/)
  expect((await $.command.run(run('list'))).text).not.toMatch(/launcher/)
  expect((await $.command.run(run('dance'))).text).toBe('Cat does: dance')

  // The next session finds the old one, until told otherwise.
  await $.session.start(START)
  expect(await ui.find({ type: 'Client', key: 'classic' })).toBeDefined()
  await $.command.run(run('new'))
  expect(await drawn('roamer')).toMatch(/[▀▄█]/)
  await ui.unmount()
})

test('crimes, pets and throws add up across sessions, and nothing else is kept', async ($, on) => {
  const kept = new Map<string, unknown>([['visits', 3], ['crimes', 40], ['pets', 2], ['throws', 7], ['last', 0]])
  on('store.get', (_, e) => ({ value: kept.get(e.key) }))
  on('store.set', (_, e) => {
    kept.set(e.key, e.value)
    return { value: undefined }
  })
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('session.state', (_, e) => ({ status: e.status }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>nothing</Text>
  })
  await $.session.start(START)
  expect(kept.get('visits')).toBe(4)
  // A reload is not a visit.
  await $.session.start(START)
  expect(kept.get('visits')).toBe(4)

  const ui = await $.ui.mount(CELL)
  const told = { kind: 'cat', reach: null, wreck: 0, isOnLine: false }
  await ui.post({ ...told, crimes: 2, pets: 1 }, { in: 'roamer' })
  await $.command.run(run('throw'))
  // Another session kept its own in the meantime.
  kept.set('crimes', 45)
  await $.session.state({ status: 'idle' })
  await $.session.state({ status: 'idle' })
  await ui.unmount()
  expect([kept.get('crimes'), kept.get('pets'), kept.get('throws')]).toEqual([47, 3, 8])
  expect([...kept.keys()].sort()).toEqual(['crimes', 'last', 'pets', 'throws', 'visits'])
})
