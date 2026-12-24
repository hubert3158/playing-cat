/** Pixels, two to a character cell, by the letter of their colour. `y` counts down. */
export type Pixels = Map<string, { x: number; y: number; ink: Dye }>

export const DYES = {
  o: '#ec9a4e', // coat
  d: '#b9642b', // stripes
  s: '#cf7f3a', // the far side, in shade
  c: '#fdebd0', // chest, muzzle and paws
  p: '#f29aa3', // inner ears, nose, tongue
  k: '#2b1a12', // pupils, mouth
  g: '#b6e35c', // iris
  w: '#ffffff',
  y: '#ffd84d', // halo, coin
  r: '#e5484d',
  b: '#6fc3ff', // tears, glass
  m: '#8d97a5', // metal
  M: '#5b6472',
  u: '#c89664', // cardboard
  U: '#9a6d42',
  v: '#6f5bd6',
} as const
export type Dye = keyof typeof DYES

export class Canvas {
  readonly pixels: Pixels = new Map()

  dot(x: number, y: number, ink: Dye): this {
    const at = { x: Math.round(x), y: Math.round(y), ink }
    this.pixels.set(`${at.x},${at.y}`, at)
    return this
  }
  row(x: number, y: number, inks: string): this {
    ;[...inks].forEach((ink, i) => {
      if (ink in DYES) this.dot(x + i, y, ink as Dye)
    })
    return this
  }
  art(x: number, y: number, rows: readonly string[]): this {
    rows.forEach((inks, i) => this.row(x, y + i, inks))
    return this
  }
  rub(x: number, y: number): this {
    this.pixels.delete(`${Math.round(x)},${Math.round(y)}`)
    return this
  }
}

/** Neighbouring cells of one row, as runs of one colour pair. */
export type Strip = { x: number; y: number; runs: { text: string; ink: Dye; under?: Dye }[] }

/** To cells: `x` in columns and `y` in rows, both from the picture's own origin. */
export function strips(pixels: Pixels): Strip[] {
  const cells = new Map<number, Map<number, { top?: Dye; foot?: Dye }>>()
  for (const { x, y, ink } of pixels.values()) {
    const row = Math.floor(y / 2)
    const line = cells.get(row) ?? new Map<number, { top?: Dye; foot?: Dye }>()
    cells.set(row, line)
    const cell = line.get(x) ?? {}
    line.set(x, y - row * 2 === 0 ? { ...cell, top: ink } : { ...cell, foot: ink })
  }
  const all: Strip[] = []
  for (const [y, line] of cells) {
    let strip: Strip | undefined
    for (const [x, { top, foot }] of [...line].sort((a, b) => a[0] - b[0])) {
      const [text, ink, under] = top === undefined ? ['▄', foot as Dye, undefined] as const
        : foot === undefined ? ['▀', top, undefined] as const
        : top === foot ? ['█', top, undefined] as const
        : ['▀', top, foot] as const
      if (strip === undefined || strip.x + strip.runs.reduce((n, run) => n + run.text.length, 0) !== x) {
        strip = { x, y, runs: [] }
        all.push(strip)
      }
      const last = strip.runs.at(-1)
      if (last !== undefined && last.ink === ink && last.under === under) last.text += text
      else strip.runs.push(under === undefined ? { text, ink } : { text, ink, under })
    }
  }
  return all
}
