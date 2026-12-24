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
