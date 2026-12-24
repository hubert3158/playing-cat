export type Mood = 'busy' | 'waiting' | 'idle'
/** Over the whole conversation, in a pane at the side, or nowhere. */
export type Place = 'roam' | 'side' | 'hidden'
/** The first cat, drawn in letters, or the pixel one. */
export type Look = 'new' | 'old'
/** A scene asked for by name; `n` counts them, so the same one can come twice. */
export type Wish = { n: number; name: string }
/** A ball thrown by the person: cells in from the window's right and up from its foot. */
export type Throw = { n: number; right: number; up: number }
/** The ball in their hand while they drag it. */
export type Hand = { right: number; up: number }
/** The cursor while it is by the cat, as `Hand` counts; `clicks` counts pets. */
export type Cursor = { right: number; up: number; clicks: number }
/** Cells of the cat's room in which it notices the cursor. */
export type Reach = { x: number; y: number; columns: number; rows: number }

/** Counts and the clock; nothing you or Claude wrote. */
export type Past = { visits: number; crimes: number; pets: number; throws: number; hoursAway: number; hour: number; day: number }

declare module 'claude-code' {
  interface PluginState {
    'playing-cat': {
      mood: Mood
      place: Place
      look: Look
      wish: Wish
      toss: Throw
      hand: Hand | null
      cursor: Cursor | null
      reach: Reach | null
      wreck: number
      isGood: boolean
      past: Past
      isHere: boolean
    }
  }
}
