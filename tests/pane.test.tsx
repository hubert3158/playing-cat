import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'playing-cat', component: 'Pane', requestId: 'playing-cat',
  props: {
    title: 'Cat', isFocused: false, bodyColumns: 42, placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 }, view: {},
  },
} as const

test('in the side pane the same cat follows what the session is doing', async ($, on) => {
  on('session.state', (_, e) => ({ status: e.status }))

  for (const surface of ['terminal', 'desktop'] as const) {
    await $.session.state({ status: 'idle' })
    const ui = await $.ui.mount({ ...PANE, surface })
    await ui.resize({ columns: 42, rows: 12, in: 'cat' })
    await ui.advance(300)
    expect(await ui.find({ type: 'Text', text: /Nap time/ })).toBeDefined()

    await $.session.state({ status: 'busy' })
    expect(await ui.find({ type: 'Text', text: /Claude is working/ })).toBeDefined()
    const frame = async () =>
      (await ui.findAll({ in: 'cat', type: 'Box' })).map(one => `${one.props.left},${one.props.top},${one.text}`).join('|')
    const before = await frame()
    expect(before).toMatch(/[▀▄█]/)
    await ui.advance(4000)
    expect((await frame()) === before).toBe(false)

    await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
    expect(await ui.find({ type: 'Text', text: /Waiting for you/ })).toBeDefined()
    await ui.unmount()
  }
})
