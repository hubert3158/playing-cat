import type { Mood } from '../../types'

export type Ink = 'cat' | 'ball' | 'zzz' | 'floor'
export type Run = { text: string; ink: Ink }

export const ROWS = 9
export const CAPTION: Record<Mood, string> = {
  busy: 'Claude is working',
  waiting: 'Waiting for you',
  idle: 'Nap time',
}

export const SPRITE = 13
const FLOOR = ROWS - 1
const BAT_TICKS = 12
const MIN_COLUMNS = SPRITE + 5

const FLIP: Record<string, string> = {
  '/': '\\', '\\': '/', '(': ')', ')': '(', '<': '>', '>': '<', '{': '}', '}': '{',
}
export const mirror = (line: string, width: number = SPRITE): string =>
  [...line.padEnd(width)].reverse().map(ch => FLIP[ch] ?? ch).join('')

export const chasing = (tick: number): string[] => [
  tick % 4 < 2 ? '\\     /\\_/\\' : '|     /\\_/\\',
  ' \\___( ^.^ )',
  ' (      )',
  tick % 2 === 0 ? '  /\\   /\\' : '   |\\  |\\',
]
export const batting = (tick: number): string[] => [
  '/     /\\_/\\',
  ' \\___( >.< )',
  tick % 4 < 2 ? ' (      )__/' : ' (      )___',
  '  /\\   |',
]
export const sitting = (tick: number): string[] => [
  '  /\\_/\\   ?',
  tick % 24 < 2 ? ' ( -.- )' : ' ( o.o )',
  '  > ^ <',
  ' /     \\',
  tick % 12 < 6 ? '(_______)__/' : '(_______)__~',
]
export const napping = (tick: number): string[] => [
  '  /\\_/\\',
  tick % 24 < 12 ? ' ( -.- )___' : ' ( -.- )~~~',
  '  \\ v      \\',
  '   `--~~---\'',
]

/** One frame, as rows of same-coloured runs. */
export function draw(mood: Mood, tick: number, columns: number): Run[][] {
  const width = Math.max(MIN_COLUMNS, columns)
  const cells: ({ ch: string; ink: Ink } | undefined)[][] = Array.from(
    { length: ROWS },
    () => Array.from({ length: width }, () => undefined),
  )
  const put = (x: number, y: number, ch: string, ink: Ink): void => {
    const row = cells[y]
    if (row !== undefined && x >= 0 && x < width && ch !== ' ') row[x] = { ch, ink }
  }
  const stamp = (lines: string[], x: number): void =>
    lines.forEach((line, i) =>
      [...line].forEach((ch, j) => put(x + j, FLOOR - lines.length + i, ch, 'cat')),
    )

  for (let x = 0; x < width; x++) put(x, FLOOR, '─', 'floor')

  if (mood === 'busy') {
    // Half a cycle: chase the ball to one wall, then bat it back over its head.
    const range = width - SPRITE - 2
    const half = range + BAT_TICKS
    const step = tick % half
    const isLeftward = Math.floor(tick / half) % 2 === 1
    const from = SPRITE + 2
    const wall = width - 1
    let catX: number
    let ballX: number
    let ballY: number
    let lines: string[]
    if (step < range) {
      const p = Math.min(1, (step / range) * 1.4)
      catX = 1 + step
      ballX = Math.max(catX + SPRITE, Math.round(from + (wall - from) * (1 - (1 - p) ** 2)))
      ballY = Math.round(Math.abs(Math.sin(p * Math.PI * 2)) * 3 * (1 - p))
      lines = chasing(tick)
    } else {
      const wait = 4
      const q = Math.max(0, (step - range - wait) / (BAT_TICKS - wait))
      catX = 1 + range
      ballX = Math.round(wall + (width - 1 - from - wall) * q)
      ballY = Math.round(4 * q * (1 - q) * (FLOOR - 1))
      lines = batting(tick)
    }
    if (isLeftward) {
      lines = lines.map(line => mirror(line))
      catX = width - SPRITE - catX
      ballX = width - 1 - ballX
    }
    stamp(lines, catX)
    put(ballX, FLOOR - 1 - ballY, '◐◓◑◒'[tick % 4] ?? '◐', 'ball')
  } else {
    const x = Math.floor((width - SPRITE) / 2)
    stamp(mood === 'waiting' ? sitting(tick) : napping(tick), x)
    if (mood === 'idle') {
      put(x + SPRITE, FLOOR - 1, '◐', 'ball')
      const stage = Math.floor(tick / 6) % 4
      if (stage > 0) put(x + 8, 3, 'z', 'zzz')
      if (stage > 1) put(x + 10, 2, 'z', 'zzz')
      if (stage > 2) put(x + 12, 1, 'Z', 'zzz')
    }
  }

  return cells.map(row => {
    const runs: Run[] = []
    for (const cell of row) {
      const last = runs.at(-1)
      const ink = cell?.ink ?? last?.ink ?? 'cat'
      if (last?.ink === ink) last.text += cell?.ch ?? ' '
      else runs.push({ text: cell?.ch ?? ' ', ink })
    }
    return runs
  })
}
