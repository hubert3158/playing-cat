import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Cursor, Hand, Look, Mood, Past, Place, Reach, Throw, Wish } from '../types'
import { NAMES, isMenace, isScene } from './scenes'
import { scars, wrecked } from './wreck'

const NAME = 'playing-cat'
const PANE = { id: NAME, title: 'Cat', columns: 44, rows: 14 }
const PANE_ROWS = 12
// With this many the ball machine has a floor of its own, below the cat's.
const MOST_PANE_ROWS = 20
// Room the prompt and its footer take, with the scrollbar's column.
const MARGIN = { columns: 3, rows: 7 }
// The ball's cell beside the prompt, and how far each picture stands in from the
// window's corner, so that a throw lands where the hand let go.
const HAND_COLUMNS = 3
const HAND_UP = 0
const SPINNER_INSET = { right: MARGIN.columns, up: 7 }
const CORNER_INSET = { right: 0, up: 5 }

const mood = atom({ plugin: 'playing-cat', key: 'mood' } as const, 'idle' as Mood)
const place = atom({ plugin: 'playing-cat', key: 'place' } as const, 'side' as Place)
const look = atom({ plugin: 'playing-cat', key: 'look' } as const, 'old' as Look)
const wish = atom({ plugin: 'playing-cat', key: 'wish' } as const, { n: 0, name: '' } as Wish)
const toss = atom({ plugin: 'playing-cat', key: 'toss' } as const, { n: 0, right: 0, up: 0 } as Throw)
const hand = atom({ plugin: 'playing-cat', key: 'hand' } as const, null as Hand | null)
const cursor = atom({ plugin: 'playing-cat', key: 'cursor' } as const, null as Cursor | null)
const reach = atom({ plugin: 'playing-cat', key: 'reach' } as const, null as Reach | null)
const wreck = atom({ plugin: 'playing-cat', key: 'wreck' } as const, 0)

const isHere = atom({ plugin: 'playing-cat', key: 'isHere' } as const, false)
const past = atom({ plugin: 'playing-cat', key: 'past' } as const, {
  visits: 1, crimes: 0, pets: 0, throws: 0, hoursAway: 0, hour: 12, day: 3,
} as Past)
const isGood = atom({ plugin: 'playing-cat', key: 'isGood' } as const, false)

const CAPTION: Record<Mood, string> = {
  busy: 'Claude is working', waiting: 'Waiting for you', idle: 'Nap time',
}
// Smaller than this and the cat has no room to turn round in.
const LEAST = { new: { columns: 30, rows: 10 }, old: { columns: 20, rows: 6 } }
const LOOKS: Record<Look, string> = {
  new: 'The new cat is here, pixels and all. /cat old brings the old one back.',
  old: 'The old cat is back, letters and all. /cat new brings the new one back.',
}

const SAYS: Record<Place, string> = {
  roam: 'Cat is loose! /cat list shows what it can do, /cat side calls it back, /cat hides it.',
  side: 'Cat is in the side pane. /cat roam lets it loose, /cat hides it.',
  hidden: 'Cat hidden. /cat brings it back.',
}
const BEHAVES = 'Cat will behave: it still plays, but leaves your words and the working line alone. /cat misbehave undoes it.'
const MISBEHAVES = 'Cat is a menace again. /cat behave calms it.'
const TOO_NARROW = 'Meow? No room for the cat at the side here. /cat roam lets it run around instead.'
// Said on the first few visits only.
const HINT_VISITS = 3
const NO_ROOM = 'The cat only roams in the fullscreen layout, so you would not see it here. /cat side puts it in a pane.'

// A menace asked for between turns, when there is no working line to go for.
let owed: string | undefined
// Whether that line is up. The session's state will not tell: a slash command run
// between turns counts as busy too.
let isLineUp = false
// Where it comes back to from hiding.
let before: Exclude<Place, 'hidden'> = 'side'
// What this session adds to the record, and how much of it is written down.
const tally = { crimes: 0, pets: 0, throws: 0 }
let written = { ...tally }

/** Whether it can be seen there, as far as this can tell. */
async function seat($: EngineInterface, to: Place): Promise<boolean> {
  if (to !== 'hidden') before = to
  await update($, place, () => to)
  if (to === 'side') return (await $.ui.open(PANE)).isPlaced
  await $.ui.close({ id: PANE.id })
  return true
}
async function settle($: EngineInterface): Promise<void> {
  const to = await read($, place)
  if (await seat($, to)) return
  if ((await read($, past)).visits <= HINT_VISITS) $.ui.toast(TOO_NARROW, { timeoutMs: 9000 })
}
/** For the sessions to come; the cat does as told in this one even if that fails. */
async function keep($: EngineInterface, key: 'place' | 'isGood' | 'look', value: Place | Look | boolean): Promise<void> {
  await $.store.set(key, value).catch(() => undefined)
}
async function recall($: EngineInterface): Promise<void> {
  const [to, good, one] = await Promise.all([$.store.get('place'), $.store.get('isGood'), $.store.get('look')])
    .catch(() => [undefined, undefined, undefined])
  if (one === 'new' || one === 'old') await update($, look, () => one)
  if (to === 'roam' || to === 'side' || to === 'hidden') await update($, place, () => to)
  if (typeof good === 'boolean') await update($, isGood, () => good)
}
const count = (value: unknown): number => (typeof value === 'number' && value >= 0 ? value : 0)
const clock = (): { hour: number; day: number } => {
  const now = new Date()
  return { hour: now.getHours(), day: now.getDay() }
}
/** Adds one to the visits and learns how the last ones went. */
async function arrive($: EngineInterface): Promise<void> {
  const [visits, crimes, pets, throws, last] = (await Promise.all(
    ['visits', 'crimes', 'pets', 'throws', 'last'].map(key => $.store.get(key)),
  ).catch(() => [])).map(count)
  const now = Date.now()
  await update($, past, () => ({
    visits: (visits ?? 0) + 1, crimes: crimes ?? 0, pets: pets ?? 0, throws: throws ?? 0,
    hoursAway: last === undefined || last === 0 ? 0 : Math.floor(Math.max(0, now - last) / 3600000),
    ...clock(),
  }))
  await $.store.set('visits', (visits ?? 0) + 1).catch(() => undefined)
  await $.store.set('last', now).catch(() => undefined)
}
/** Other sessions keep the same record, so only what is new here is added to it. */
async function remember($: EngineInterface): Promise<void> {
  for (const key of ['crimes', 'pets', 'throws'] as const) {
    const fresh = tally[key] - written[key]
    if (fresh <= 0) continue
    written = { ...written, [key]: tally[key] }
    await $.store.set(key, count(await $.store.get(key).catch(() => 0)) + fresh).catch(() => undefined)
  }
  await $.store.set('last', Date.now()).catch(() => undefined)
}
/** Throws the ball there, or anywhere. */
async function hurl($: EngineInterface, at?: Hand): Promise<void> {
  const [far, high] = (await read($, place)) === 'side' ? [PANE.columns - 12, PANE_ROWS - 4] : [90, 22]
  const to = at ?? { right: 5 + Math.random() * far, up: 6 + Math.random() * high }
  await update($, hand, () => null)
  await update($, toss, was => ({ n: was.n + 1, ...to }))
  await update($, past, was => ({ ...was, throws: was.throws + 1 }))
  tally.throws += 1
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'cat',
      description: 'Show or hide the cat, throw its ball, or ask for a trick',
      argumentHint: '[throw|list|<trick>|behave|misbehave|old|new|roam|side]',
      immediate: true,
    })
    await recall($)
    if (!(await read($, isHere))) {
      await update($, isHere, () => true)
      await arrive($)
    }
    void settle($)

    return next(e)
  })

  on('command.run', { command: 'cat' }, async ($, e) => {
    const asked = e.args.trim().toLowerCase()
    if (asked === 'list') return { text: `/cat throw, or /cat and one of: ${NAMES.join(', ')}` }
    if (asked === 'old' || asked === 'new') {
      // What the other was in the middle of stays with it.
      owed = undefined
      await update($, reach, () => null)
      await update($, cursor, () => null)
      await update($, wreck, () => 0)
      await update($, look, () => asked)
      await keep($, 'look', asked)
      return { text: LOOKS[asked] }
    }
    if (asked === 'behave' || asked === 'misbehave') {
      const good = asked === 'behave'
      if (good) owed = undefined
      await update($, isGood, () => good)
      await keep($, 'isGood', good)
      return { text: good ? BEHAVES : MISBEHAVES }
    }
    const isSeen = e.presentation.isFullscreen || (await $.session.surfaces()).includes('desktop')
    if (asked === 'throw' || isScene(asked)) {
      // It does its tricks where it is.
      const isInPane = (await read($, place)) !== 'roam' && (await seat($, 'side'))
      if (!isInPane) {
        if (!isSeen) return { text: NO_ROOM }
        if ((await read($, place)) !== 'roam') await seat($, 'roam')
      }
      if (asked === 'throw') await hurl($)
      else await update($, wish, was => ({ n: was.n + 1, name: asked }))
      if (isMenace(asked) && !isInPane && !isLineUp) {
        owed = asked
        return { text: `Cat practises: ${asked}. The real thing comes when Claude works.` }
      }
      return { text: asked === 'throw' ? 'You throw the ball!' : `Cat does: ${asked}` }
    }
    if (asked !== '' && asked !== 'roam' && asked !== 'side') {
      return { text: `The cat does not know "${asked}". /cat list shows what it does.` }
    }
    const now = await read($, place)
    const to: Place = asked !== '' ? asked : now === 'hidden' ? before : 'hidden'
    await seat($, to)
    if (to === 'roam' && now === 'side') await update($, wish, was => ({ n: was.n + 1, name: 'freed' }))
    await keep($, 'place', to)

    return { text: to === 'roam' && !isSeen ? NO_ROOM : SAYS[to] }
  })

  // The person closed the pane by its mark.
  on('ui.close', { id: PANE.id }, async ($, e, next) => {
    if (e.origin.kind === 'person') {
      await update($, place, () => 'hidden')
      await keep($, 'place', 'hidden')
    }

    return next(e)
  })

  on('session.state', async ($, e, next) => {
    await update($, mood, () => e.status)
    if (e.status === 'idle') {
      isLineUp = false
      void remember($)
    }
    await update($, past, was => ({ ...was, ...clock() }))
    // Its picture may go before it has put things right.
    await update($, wreck, () => 0)
    await update($, reach, () => null)
    await update($, cursor, () => null)

    return next(e)
  })

  on('ui.message', async ($, e, next) => {
    if (e.element === 'roamer' || e.element === 'cat') {
      const told = e.data as { reach: Reach | null; wreck: number; isOnLine: boolean; crimes: number; pets: number }
      tally.crimes = Math.max(tally.crimes, count(told.crimes))
      tally.pets = Math.max(tally.pets, count(told.pets))
      // From its pane it reaches neither the cursor nor the working line.
      if (e.element === 'cat') return next(e)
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
    const cat = await read($, look)
    if (columns < LEAST[cat].columns || rows < LEAST[cat].rows) return next(e)

    // A message in the word's place says something the person has to know.
    const { word, message } = e.props
    const damage = message === null ? await read($, wreck) : 0
    const line = damage === 0 ? e : { ...e, props: { ...e.props, word: wrecked(word, damage) } }
    const near = await read($, reach)

    const props = {
      mood: 'busy',
      wish: await read($, wish),
      toss: await read($, toss),
      hand: await read($, hand),
      cursor: await read($, cursor),
      word,
      look: cat,
      isGood: await read($, isGood),
      facts: { ...(await read($, past)), minutes: 0 },
      isOnLine: true,
      isFelt: near !== null,
      inset: SPINNER_INSET,
    }

    return (
      <Box flexDirection="column">
        {await next(line)}
        <Box position="absolute" left={0} bottom={0} width={columns} height={rows}>
          <Client key="roamer" module="./roamer.tsx" props={props} width={columns} height={rows} />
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
    const cat = await read($, look)
    const near = await read($, reach)
    const isNapping =
      (e.surface === 'desktop' || !e.props.isWorking) && floatColumns >= LEAST[cat].columns && floatRows >= LEAST[cat].rows

    const props = {
      mood: await read($, mood),
      wish: await read($, wish),
      toss: await read($, toss),
      hand: await read($, hand),
      cursor: await read($, cursor),
      word: '',
      look: cat,
      isGood: await read($, isGood),
      facts: { ...(await read($, past)), minutes: 0 },
      isOnLine: false,
      isFelt: near !== null,
      inset: CORNER_INSET,
    }

    return (
      <Box width={HAND_COLUMNS} height={1}>
        <Client key="hand" module="./hand.tsx" props={{}} width={HAND_COLUMNS} height={1} />
        {isNapping && (
          <Box position="absolute" anchor="above" right={0} width={floatColumns} height={floatRows}>
            <Client key="roamer" module="./roamer.tsx" props={props} width={floatColumns} height={floatRows} />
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
      const { Box, Client, Text } = $.ui.resolve(e)
      const cat = await read($, look)
      const spare = e.props.placement === 'inline' ? PANE_ROWS : e.props.scroll.bodyRows - 1
      const rows = Math.max(LEAST[cat].rows, Math.min(spare, MOST_PANE_ROWS))

      return (
        <Box flexDirection="column" width={e.props.bodyColumns}>
          <Client
            key="cat"
            module="./roamer.tsx"
            props={{
              mood: now, wish: await read($, wish), toss: await read($, toss), hand: null, cursor: null,
              word: '', look: cat, isGood: await read($, isGood), facts: { ...(await read($, past)), minutes: 0 },
              isOnLine: false, isFelt: true, isPenned: true, inset: CORNER_INSET,
            }}
            width="100%"
            height={rows}
          />
          <Text dimColor>{CAPTION[now]}</Text>
        </Box>
      )
    }
    const { Text } = $.ui.resolve(e)

    return <Text>{CAPTION[now]}</Text>
  })
}
