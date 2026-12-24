import type { Look } from '../types'

/** The cat's box in cells, and the row of it that its front paw is at. */
const SIZES = {
  new: { columns: 22, rows: 8, paw: 5 },
  old: { columns: 13, rows: 5, paw: 2 },
} as const satisfies Record<Look, { columns: number; rows: number; paw: number }>

// Both cats play the same scenes, which ask here how big the one at play is. It is
// set on every way into `roam`, and nothing in there waits for anything.
export const cat: { look: Look; columns: number; rows: number; paw: number } = { look: 'new', ...SIZES.new }
export function dress(look: Look): void {
  Object.assign(cat, SIZES[look], { look })
}
