import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'playing-cat', component: 'Pane', requestId: 'playing-cat',
  props: {
    title: 'Cat', isFocused: false, bodyColumns: 42, placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 }, view: {},
  },
} as const

const run = (args: string) => ({
  command: 'cat', args, origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 170 },
}) as never

test('in the side pane either cat follows what the session is doing', async ($, on) => {
  on('session.state', (_, e) => ({ status: e.status }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('store.set', () => ({ value: undefined }))

  for (const [surface, look] of [['terminal', 'old'], ['terminal', 'new'], ['desktop', 'old'], ['desktop', 'new']] as const) {
    await $.command.run(run(look))
    await $.session.state({ status: 'idle' })
    const ui = await $.ui.mount({ ...PANE, surface })
    await ui.resize({ columns: 42, rows: 19, in: 'cat' })
    await ui.advance(300)
    expect(await ui.find({ type: 'Text', text: /Nap time/ })).toBeDefined()

    await $.session.state({ status: 'busy' })
    expect(await ui.find({ type: 'Text', text: /Claude is working/ })).toBeDefined()
    const frame = async () =>
      (await ui.findAll({ in: 'cat', type: 'Box' })).map(one => `${one.props.left},${one.props.top},${one.text}`).join('|')
    const before = await frame()
    expect(/[▀▄█]/.test(before)).toBe(look === 'new')
    await ui.advance(4000)
    expect((await frame()) === before).toBe(false)

    await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
    expect(await ui.find({ type: 'Text', text: /Waiting for you/ })).toBeDefined()
    await ui.unmount()
  }
})

test('from the pane it asks to be let out, ever more seldom, and is glad when it is', async ($, on) => {
  on('session.state', (_, e) => ({ status: e.status }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('store.set', () => ({ value: undefined }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>nothing</Text>
  })
  await $.command.run(run('side'))
  await $.session.state({ status: 'idle' })
  const pane = await $.ui.mount({ ...PANE, surface: 'terminal' })
  await pane.resize({ columns: 42, rows: 19, in: 'cat' })
  let isAsked = false
  for (let i = 0; i < 90 && !isAsked; i++) {
    await pane.advance(900)
    isAsked = (await pane.find({ in: 'cat', type: 'Text', text: /\/cat roam/ })) !== undefined
  }
  expect(isAsked).toBe(true)

  await $.command.run(run('roam'))
  await pane.unmount()
  const ui = await $.ui.mount({
    plugin: 'playing-cat', component: 'BesidePrompt', surface: 'terminal',
    props: { maxColumns: 20, floatRows: 30, floatColumns: 120, isWorking: false, view: {} },
  })
  await ui.resize({ columns: 120, rows: 30, in: 'roamer' })
  let isGlad = false
  for (let i = 0; i < 20 && !isGlad; i++) {
    await ui.advance(90)
    isGlad = (await ui.find({ in: 'roamer', type: 'Text', text: /FREEDOM|YES|best\. human/ })) !== undefined
  }
  expect(isGlad).toBe(true)
  await ui.unmount()
})
