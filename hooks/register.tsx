import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Cursor, Hand, Mood, Place, Reach, Throw, Wish } from '../types'
import { CAPTION } from './scene'
import { NAMES, isMenace, isScene } from './scenes'
import { scars, wrecked } from './wreck'

const NAME = 'playing-cat'
const PANE = { id: NAME, title: 'Cat', columns: 36, rows: 11 }
// Room the prompt and its footer take, with the scrollbar's column.
const MARGIN = { columns: 3, rows: 7 }
// The ball's cell beside the prompt, and how far each picture stands in from the
// window's corner, so that a throw lands where the hand let go.
const HAND_COLUMNS = 3
const HAND_UP = 0
const SPINNER_INSET = { right: MARGIN.columns, up: 7 }
const CORNER_INSET = { right: 0, up: 5 }

const mood = atom({ plugin: 'playing-cat', key: 'mood' } as const, 'idle' as Mood)
const place = atom({ plugin: 'playing-cat', key: 'place' } as const, 'roam' as Place)
const wish = atom({ plugin: 'playing-cat', key: 'wish' } as const, { n: 0, name: '' } as Wish)
const toss = atom({ plugin: 'playing-cat', key: 'toss' } as const, { n: 0, right: 0, up: 0 } as Throw)
const hand = atom({ plugin: 'playing-cat', key: 'hand' } as const, null as Hand | null)
const cursor = atom({ plugin: 'playing-cat', key: 'cursor' } as const, null as Cursor | null)
const reach = atom({ plugin: 'playing-cat', key: 'reach' } as const, null as Reach | null)
const wreck = atom({ plugin: 'playing-cat', key: 'wreck' } as const, 0)

const SAYS: Record<Place, string> = {
  roam: 'Cat is loose. /cat list shows what it can do, /cat hides it.',
  side: 'Cat is in the side pane. /cat roam lets it loose, /cat hides it.',
  hidden: 'Cat hidden. /cat brings it back.',
}

// A menace asked for between turns, when there is no working line to go for.
let owed: string | undefined
// Whether that line is up. The session's state will not tell: a slash command run
// between turns counts as busy too.
let isLineUp = false

async function seat($: EngineInterface, to: Place): Promise<void> {
  await update($, place, () => to)
  if (to === 'side') await $.ui.open(PANE)
  else await $.ui.close({ id: PANE.id })
}
/** Throws the ball there, or anywhere. */
async function hurl($: EngineInterface, at?: Hand): Promise<void> {
  const to = at ?? { right: 5 + Math.random() * 90, up: 6 + Math.random() * 22 }
  await update($, hand, () => null)
  await update($, toss, was => ({ n: was.n + 1, ...to }))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'cat',
      description: 'Show or hide the cat, throw its ball, or ask for a trick',
      argumentHint: '[throw|list|<trick>|roam|side]',
      immediate: true,
    })
    void seat($, await read($, place))

    return next(e)
  })

  on('command.run', { command: 'cat' }, async ($, e) => {
    const asked = e.args.trim().toLowerCase()
    if (asked === 'list') return { text: `/cat throw, or /cat and one of: ${NAMES.join(', ')}` }
    if (asked === 'throw' || isScene(asked)) {
      if ((await read($, place)) !== 'roam') await seat($, 'roam')
      if (asked === 'throw') await hurl($)
      else await update($, wish, was => ({ n: was.n + 1, name: asked }))
      if (isMenace(asked) && !isLineUp) {
        owed = asked
        return { text: `Cat practises: ${asked}. The real thing comes when Claude works.` }
      }
      return { text: asked === 'throw' ? 'You throw the ball!' : `Cat does: ${asked}` }
    }
    if (asked !== '' && asked !== 'roam' && asked !== 'side') {
      return { text: `The cat does not know "${asked}". /cat list shows what it does.` }
    }
    const now = await read($, place)
    const to: Place = asked !== '' ? asked : now === 'hidden' ? 'roam' : 'hidden'
    await seat($, to)

    return { text: SAYS[to] }
  })

  // The person closed the pane by its mark.
  on('ui.close', { id: PANE.id }, async ($, e, next) => {
    if (e.origin.kind === 'person') await update($, place, () => 'hidden')

    return next(e)
  })

  on('session.state', async ($, e, next) => {
    await update($, mood, () => e.status)
    if (e.status === 'idle') isLineUp = false
    // Its picture may go before it has put things right.
    await update($, wreck, () => 0)
    await update($, reach, () => null)
    await update($, cursor, () => null)

    return next(e)
  })

  on('ui.message', async ($, e, next) => {
    if (e.element === 'roamer') {
      const told = e.data as { reach: Reach | null; wreck: number; isOnLine: boolean }
      isLineUp = told.isOnLine
      if (isLineUp && owed !== undefined) {
        const name = owed
        owed = undefined
        await update($, wish, was => ({ n: was.n + 1, name }))
      }
      await update($, reach, () => told.reach)
      await update($, wreck, () => told.wreck)
      if (told.reach === null) await update($, cursor, () => null)
      return next(e)
    }
    if (e.element === 'sense') {
      const { cursor: at, clicks } = e.data as {
        cursor: { right: number; up: number } | null
        clicks: number
      }
      await update($, cursor, () => (at === null ? null : { ...at, clicks }))
      return next(e)
    }
    const said = e.data as { kind?: string; x?: number; y?: number; isClick?: boolean } | null
    if (e.element !== 'hand' || typeof said?.x !== 'number' || typeof said.y !== 'number') {
      return next(e)
    }
    const at = { right: HAND_COLUMNS - 1 - said.x, up: HAND_UP - said.y }
    if (said.kind === 'hold') await update($, hand, () => at)
    else await hurl($, said.isClick === true ? undefined : at)

    return next(e)
  })

  // The spinner's line stands in the transcript, so a Box hung from it can cover
  // the whole conversation; nothing else a mod draws reaches over the words there.
  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    if (e.surface !== 'terminal' || e.viewport?.isFullscreen !== true) return next(e)
    if ((await read($, place)) !== 'roam') return next(e)
    const { Box, Client } = $.ui.resolve(e)
    const columns = (e.viewport.columns ?? 80) - MARGIN.columns
    const rows = (e.viewport.rows ?? 24) - MARGIN.rows
    if (columns < 20 || rows < 6) return next(e)

    // A message in the word's place says something the person has to know.
    const { word, message } = e.props
    const damage = message === null ? await read($, wreck) : 0
    const line = damage === 0 ? e : { ...e, props: { ...e.props, word: wrecked(word, damage) } }
    const near = await read($, reach)

    return (
      <Box flexDirection="column">
        {await next(line)}
        <Box position="absolute" left={0} bottom={0} width={columns} height={rows}>
          <Client
            key="roamer"
            module="./roamer.tsx"
            props={{
              mood: 'busy',
              wish: await read($, wish),
              toss: await read($, toss),
              hand: await read($, hand),
              cursor: await read($, cursor),
              word,
              isOnLine: true,
              inset: SPINNER_INSET,
            }}
            width={columns}
            height={rows}
          />
          {near !== null && near.x + near.columns <= columns && near.y + near.rows <= rows && (
            <Box position="absolute" left={near.x} top={near.y} width={near.columns} height={near.rows}>
              <Client
                key="sense"
                module="./sense.tsx"
                props={{ at: near, room: { columns, rows } }}
                width={near.columns}
                height={near.rows}
              />
            </Box>
          )}
        </Box>
      </Box>
    )
  })

  // Rows above the prompt, such as another mod's progress bar, get clawed too.
  on('ui.render', { component: 'AbovePromptList' }, async ($, e, next) => {
    const damage = await read($, wreck)
    if (damage === 0 || e.surface !== 'terminal' || e.props.rows.length === 0) return next(e)
    if (!e.props.isWorking || (await read($, place)) !== 'roam') return next(e)
    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        {await next(e)}
        {scars(damage, e.props.bodyColumns).map(mark => (
          <Box position="absolute" left={mark.left} top={0} height={1}>
            <Text color="#ff6b5e" backgroundColor="#1c1c1c" weight="bold" wrap="clip">{mark.text}</Text>
          </Box>
        ))}
      </Box>
    )
  })

  // The ball to throw is always there; between turns the cat naps above it.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    if (e.surface !== 'terminal' && e.surface !== 'desktop') return next(e)
    if ((await read($, place)) !== 'roam' || e.props.maxColumns < HAND_COLUMNS) return next(e)
    const { Box, Client } = $.ui.resolve(e)
    const { floatColumns, floatRows } = e.props
    const near = await read($, reach)
    const isNapping =
      (e.surface === 'desktop' || !e.props.isWorking) && floatColumns >= 20 && floatRows >= 6

    return (
      <Box width={HAND_COLUMNS} height={1}>
        <Client key="hand" module="./hand.tsx" props={{}} width={HAND_COLUMNS} height={1} />
        {isNapping && (
          <Box position="absolute" anchor="above" right={0} width={floatColumns} height={floatRows}>
            <Client
              key="roamer"
              module="./roamer.tsx"
              props={{
                mood: await read($, mood),
                wish: await read($, wish),
                toss: await read($, toss),
                hand: await read($, hand),
                cursor: await read($, cursor),
                word: '',
                isOnLine: false,
                inset: CORNER_INSET,
              }}
              width={floatColumns}
              height={floatRows}
            />
            {near !== null && near.x + near.columns <= floatColumns && near.y + near.rows <= floatRows && (
              <Box position="absolute" left={near.x} top={near.y} width={near.columns} height={near.rows}>
                <Client
                  key="sense"
                  module="./sense.tsx"
                  props={{ at: near, room: { columns: floatColumns, rows: floatRows } }}
                  width={near.columns}
                  height={near.rows}
                />
              </Box>
            )}
          </Box>
        )}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE.id }, async ($, e) => {
    const now = await read($, mood)
    if (e.surface === 'terminal' || e.surface === 'desktop') {
      const { Box, Client } = $.ui.resolve(e)

      return (
        <Box flexDirection="column" width={e.props.bodyColumns}>
          <Client key="cat" module="./cat.tsx" props={{ mood: now }} width="100%" />
        </Box>
      )
    }
    const { Text } = $.ui.resolve(e)

    return <Text>{CAPTION[now]}</Text>
  })
}
