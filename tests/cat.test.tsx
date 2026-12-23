import { expect, test } from 'claude-code/testing'

import { ROWS, draw } from '../hooks/scene'

const PANE = {
  plugin: 'playing-cat',
  component: 'Pane',
  requestId: 'playing-cat',
  props: {
    title: 'Cat',
    isFocused: false,
    bodyColumns: 34,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

test('the cat follows what the session is doing', async ($, on) => {
  on('session.state', (_, e) => ({ status: e.status }))

  for (const surface of ['terminal', 'desktop'] as const) {
    await $.session.state({ status: 'idle' })
    const ui = await $.ui.mount({ ...PANE, surface })
    await ui.resize({ columns: 34, rows: 10 })
    expect(await ui.find({ in: 'cat', type: 'Text', text: /Nap time/ })).toBeDefined()

    await $.session.state({ status: 'busy' })
    expect(await ui.find({ in: 'cat', type: 'Text', text: /Claude is working/ })).toBeDefined()
    const frame = async () =>
      (await ui.findAll({ in: 'cat', type: 'Text' })).map(one => one.text).join('|')
    const before = await frame()
    await ui.advance(500)
    expect((await frame()) === before).toBe(false)

    await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
    expect(await ui.find({ in: 'cat', type: 'Text', text: /Waiting for you/ })).toBeDefined()
    await ui.unmount()
  }
})

test('every frame fills the room exactly, cat and ball always in it', () => {
  for (const columns of [18, 24, 34, 60]) {
    for (const mood of ['busy', 'waiting', 'idle'] as const) {
      for (let tick = 0; tick < 240; tick++) {
        const rows = draw(mood, tick, columns).map(row => row.map(run => run.text).join(''))
        expect(rows.length).toBe(ROWS)
        expect(rows.every(row => [...row].length === columns)).toBe(true)
        expect(rows.some(row => row.includes('_/\\') || row.includes('/\\_'))).toBe(true)
        if (mood !== 'waiting') expect(/[◐◓◑◒]/.test(rows.join(''))).toBe(true)
      }
    }
  }
})
