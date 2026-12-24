import { expect, test } from 'claude-code/testing'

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
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('store.set', () => ({ value: undefined }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>nothing</Text>
  })

  await $.command.run(run('roam'))
  await $.command.run(run('new'))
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
      box.props.left === 77 && box.props.top === 22 && box.text.length === 2)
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
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('store.set', () => ({ value: undefined }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>nothing</Text>
  })
  await $.command.run(run('roam'))
  await $.command.run(run('new'))
  const ui = await $.ui.mount({ ...CELL, surface: 'terminal' })
  await ui.resize({ columns: 360, rows: 90, in: 'roamer' })
  await ui.advance(300)
  await $.command.run(run('rampage'))
  let most = 0
  for (let i = 0; i < 40; i++) {
    await ui.advance(90 * 10)
    most = Math.max(most, (await ui.findAll({ in: 'roamer', type: 'Text' })).length)
  }
  expect(most > 300).toBe(true)
  expect(await ui.find({ in: 'roamer', type: 'Text', text: /\S/ })).toBeDefined()
  await ui.unmount()
})

test('damage changes the word on the working line, never a message or the prompt', async ($, on) => {
  on('session.state', (_, e) => ({ status: e.status }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('store.set', () => ({ value: undefined }))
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

  await $.command.run(run('roam'))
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
