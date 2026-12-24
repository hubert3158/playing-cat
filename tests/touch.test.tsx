import { expect, test } from 'claude-code/testing'

const CELL = {
  plugin: 'playing-cat',
  component: 'BesidePrompt',
  props: { maxColumns: 20, floatRows: 30, floatColumns: 120, isWorking: false, view: {} },
} as const

// In a file of its own: a cat left over from another test hides a lost click.
test('a napping cat still feels the cursor after a command, and every click pets it', async ($, on) => {
  on('session.state', (_, e) => ({ status: e.status }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('store.set', () => ({ value: undefined }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>nothing</Text>
  })
  await $.command.run({ command: 'cat', args: 'roam', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 170 } } as never)
  await $.session.state({ status: 'idle' })
  const ui = await $.ui.mount({ ...CELL, surface: 'terminal' })
  await ui.resize({ columns: 110, rows: 28, in: 'roamer' })
  const isFelt = async (): Promise<boolean> => {
    for (let i = 0; i < 150; i++) {
      await ui.advance(90)
      if (await ui.find({ type: 'Client', key: 'sense' })) return true
    }
    return false
  }
  expect(await isFelt()).toBe(true)

  // What a slash command between turns does, too fast for the cat to notice.
  await $.session.state({ status: 'busy' })
  await $.session.state({ status: 'idle' })
  expect(await isFelt()).toBe(true)

  for (let pet = 0; pet < 3; pet++) {
    // The click comes with the cursor, before the cat has heard of either.
    await ui.pointer({ in: 'sense', type: 'down', x: 8, y: 3, button: 'left' })
    await ui.pointer({ in: 'sense', type: 'up', x: 8, y: 3, button: 'left' })
    let isPurring = false
    for (let i = 0; i < 10 && !isPurring; i++) {
      await ui.advance(90)
      isPurring = (await ui.find({ in: 'roamer', type: 'Text', text: /purrrr/ })) !== undefined
    }
    expect([pet, isPurring]).toEqual([pet, true])
    await ui.advance(90 * 170)
    expect(await isFelt()).toBe(true)
  }
  await ui.unmount()
})
