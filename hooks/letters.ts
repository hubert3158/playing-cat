import type { Wear } from './body'
import { mirror } from './cast'
import type { Act, Mien } from './poses'

/** The first cat, in letters: rows of text, and the span of them whose inside hides the words beneath. */
export type Letters = { lines: string[]; solid: readonly [number, number] }
type Sheet = { frames: readonly (readonly string[])[]; hold: number; solid: readonly [number, number] }

const COLUMNS = 13
const flip = (line: string): string => mirror(line, COLUMNS)
const chasing = (tick: number): string[] => [
  tick % 4 < 2 ? '\\     /\\_/\\' : '|     /\\_/\\',
  ' \\___( ^.^ )',
  ' (      )',
  tick % 2 === 0 ? '  /\\   /\\' : '   |\\  |\\',
]
const batting = (tick: number): string[] => [
  '/     /\\_/\\',
  ' \\___( >.< )',
  tick % 4 < 2 ? ' (      )__/' : ' (      )___',
  '  /\\   |',
]
const sitting = (tick: number): string[] => [
  '  /\\_/\\',
  tick % 24 < 2 ? ' ( -.- )' : ' ( o.o )',
  '  > ^ <',
  ' /     \\',
  tick % 12 < 6 ? '(_______)__/' : '(_______)__~',
]
const napping = (tick: number): string[] => [
  '  /\\_/\\',
  tick % 24 < 12 ? ' ( -.- )___' : ' ( -.- )~~~',
  '  \\ v      \\',
  '   `--~~---\'',
]

const LOAF = ['  /\\_/\\', ' ( ^.^ )___', ' (_________)~']
const BELLY_UP = ['  _n___n__', ' (        )~', ' ( ^u^ )--\'', '  \\/-\\/']
const every = (count: number, draw: (t: number) => string[]): string[][] =>
  Array.from({ length: count }, (_, t) => draw(t))
/** Sitting up, facing you, with this face and these paws. */
const upright = (face: string, paws = '  > ^ <', tail = '(_______)__/'): string[] => [
  '  /\\_/\\', ` ( ${face} )`, paws, ' /     \\', tail,
]
/** On four legs, side on, with this face. */
const standing = (face: string, legs = '  ||   ||', tail = '\\'): string[] => [
  `${tail}     /\\_/\\`, ` \\___( ${face} )`, ' (      )', legs,
]

/** Every pose, drawn facing right: `hold` ticks to a frame, over and over. */
const SHEETS = {
  nap: { frames: every(24, napping), hold: 1, solid: [1, 4] },
  sit: { frames: every(24, sitting), hold: 1, solid: [1, 5] },
  run: { frames: every(4, chasing), hold: 1, solid: [1, 3] },
  walk: { frames: every(4, chasing), hold: 3, solid: [1, 3] },
  bat: { frames: every(4, batting), hold: 1, solid: [1, 3] },
  spin: {
    frames: every(4, t => (t < 2 ? chasing(t) : chasing(t).map(line => flip(line)))), hold: 1, solid: [1, 3],
  },
  skid: {
    frames: [['|    /\\_/\\', ' \\__( O_O )', ' (     )', '  \\\\_  \\\\_']], hold: 1, solid: [1, 3],
  },
  leap: {
    frames: [['\\     /\\_/\\', ' \\___( ^o^ )', ' (      )__', '/_/      \\_\\']],
    hold: 1, solid: [1, 3],
  },
  fall: {
    frames: [standing('O_O', ' //    \\\\', '|'), standing('O_O', ' \\\\    //', '/')],
    hold: 2, solid: [1, 3],
  },
  flip: {
    frames: [LOAF, LOAF.map(line => flip(line)), BELLY_UP.map(line => flip(line)), BELLY_UP], hold: 2, solid: [1, 3],
  },
  wiggle: {
    frames: [
      ['       /\\_/\\', '~_____( o_o )', '(_)(_____)_)'],
      ['       /\\_/\\', '/_____( O_O )', ' (_)(____)_)'],
    ],
    hold: 2, solid: [1, 3],
  },
  stalk: {
    frames: [
      ['       /\\_/\\', '~_____( o_o )', ' (_/ (__/_)'],
      ['       /\\_/\\', '-_____( o_o )', ' (_\\ (__\\_)'],
    ],
    hold: 4, solid: [1, 3],
  },
  roll: {
    frames: [LOAF, BELLY_UP, LOAF.map(line => flip(line)), BELLY_UP.map(line => flip(line))], hold: 3, solid: [1, 3],
  },
  loaf: { frames: [LOAF, ['  /\\_/\\', ' ( -.- )___', ' (_________)-']], hold: 9, solid: [1, 3] },
  belly: { frames: [BELLY_UP, ['  _n___n__', ' (        )-', ' ( -u- )--\'', '  \\/-\\/']], hold: 8, solid: [1, 3] },
  groom: {
    frames: [upright('-p-', '  >   /'), upright('-.-', '  >  _/')], hold: 3, solid: [1, 5],
  },
  stretch: {
    frames: [['/', '(\\__  /\\_/\\', ' |  \\( -o- )', ' /\\  \\____/_']], hold: 1, solid: [2, 3],
  },
  scratch: {
    frames: [
      ['  /\\_/\\ /', ' ( >.< )', ' /    \\/', ' (    )', '  \\\\ \\\\'],
      ['  /\\_/\\', ' ( >.< )/', ' /    \\/', ' (    )', '  \\\\ \\\\'],
    ],
    hold: 1, solid: [1, 4],
  },
  yawn: { frames: [upright('-.-'), upright('-o-'), upright('>O<'), upright('-o-')], hold: 5, solid: [1, 5] },
  blink: { frames: [upright('o.o'), upright('-.-'), upright('-.-')], hold: 6, solid: [1, 5] },
  happy: { frames: [upright('^.^'), upright('^w^', '  > ^ <', '(_______)__~')], hold: 5, solid: [1, 5] },
  look: { frames: [upright('o.o'), upright('o.O'), upright('O.o')], hold: 6, solid: [1, 5] },
  chatter: { frames: [standing('o.o'), standing('oWo'), standing('o.o'), standing('o-o', '  ||   ||', '|')], hold: 1, solid: [1, 3] },
  knead: {
    frames: [standing('-w-', '  ||  _||'), standing('-w-', '  ||   |_')], hold: 3, solid: [1, 3],
  },
  bunt: { frames: [standing('^.^'), standing('-.-', '  //   //', '|')], hold: 4, solid: [1, 3] },
  sneeze: {
    frames: [standing('>.<'), standing('>o<'), standing('>O<', '  \\\\   \\\\', '|')], hold: 3, solid: [1, 3],
  },
  hairball: {
    frames: [standing('x_x', '  /\\   /\\', '_'), standing('xOx', '  ||   /\\', '_')], hold: 3, solid: [1, 3],
  },
  hiss: {
    frames: [
      ['|/^^^^\\/\\_/\\', '|/^^^^( >w< )', ' (      )', '  ||   ||'],
      ['/^^^^^\\/\\_/\\', '|^^^^^( >O< )', ' (      )', '  ||   ||'],
    ],
    hold: 3, solid: [1, 3],
  },
  shock: {
    frames: [['|/^^^^\\/\\_/\\', '|^^^^^( O_O )', ' {      }', ' //    \\\\']], hold: 1, solid: [1, 3],
  },
  eat: {
    frames: [
      ['\\', ' \\____ /\\_/\\', ' (    ( -.- )', '  ||  ||\\_/'],
      ['/', ' \\____ /\\_/\\', ' (    ( -o- )', '  ||  ||\\_/'],
    ],
    hold: 3, solid: [1, 3],
  },
  dance: {
    frames: [
      ['  /\\_/\\', ' ( ^o^ )/', ' /|   |', '  |___|', '  /   \\_'],
      ['  /\\_/\\', '\\( ^o^ )', '  |   |\\', '  |___|', ' _/   \\'],
    ],
    hold: 4, solid: [1, 4],
  },
  reach: {
    frames: [
      ['  /\\_/\\_/', ' ( o.o )', '  |   |', '  |   |', '  U---U~'],
      ['\\_/\\_/\\', ' ( >.< )', '  |   |', '  |   |', '  U---U_'],
    ],
    hold: 3, solid: [1, 4],
  },
  climb: {
    frames: [
      ['   /\\_/\\ _', '  ( o.o )_|', '  |    |', '  |    |_|', '   \\_~'],
      ['   /\\_/\\', '  ( o.o )_|', '  |    |_|', '  |    |', '   \\_/  \\|'],
    ],
    hold: 3, solid: [1, 4],
  },
  hang: {
    frames: [
      ['  \\\\_ _//', '  /\\_/\\|', ' ( o.o )', '  |   |', '  U---U~'],
      ['  \\\\_ _//', '  /\\_/\\|', ' ( ^.^ )', '   \\   \\', '   U---U_'],
      ['  \\\\_ _//', '  /\\_/\\|', ' ( o.o )', '  /   /', ' U---U ~'],
    ],
    hold: 4, solid: [2, 4],
  },
  rip: {
    frames: [
      ['     /\\_/\\', '~___( >w< )_//', '(  )(    )', ' UU   UU'],
      ['     /\\_/\\ //', '\\___( >O< )_/', '(  )(    )', ' UU   UU'],
      ['     /\\_/\\', '/___( >w< )_ _', '(  )(    )  \\\\', ' UU   UU'],
    ],
    hold: 2, solid: [1, 3],
  },
  peek: { frames: [['  /\\_/\\', ' ( o.o )'], ['  /\\_/\\', ' ( -.- )'], ['  /\\_/\\', ' ( O.O )']], hold: 7, solid: [1, 2] },
  boxed: {
    frames: [
      ['   /\\_/\\', ' _( ^.^ )_', '|         |', '|_________|'],
      ['   /\\_/\\', ' _( -.- )_', '|         |', '|_________|'],
      ['', ' _/\\___/\\_', '|  o   o  |', '|_________|'],
    ],
    hold: 7, solid: [1, 4],
  },
  type: {
    frames: [
      ['  /\\_/\\', ' ( o.o ) ____', '  )   ( |   |', ' (  \\_\\_|___|', '(_______)=== '],
      ['  /\\_/\\', ' ( -.o ) ____', '  )   ( |   |', ' (  /_/_|___|', '(_______)=== '],
    ],
    hold: 2, solid: [1, 5],
  },
  float: { frames: [upright('o.o', '  >   <', '  U   U ~'), upright('O.O', '  <   >', '  U   U _')], hold: 5, solid: [1, 4] },
  wave: { frames: [upright('^.^', '  > ^ </'), upright('^.^', '  > ^ <\\', '(_______)__~')], hold: 4, solid: [1, 5] },
  think: { frames: [upright('-.o', '  > ^_/'), upright('o.-', '  > ^_/', '(_______)__~')], hold: 14, solid: [1, 5] },
  sorry: { frames: [upright(';.;', '  > v <', '(_______)___'), upright('u.u', '  > v <', '(_______)___')], hold: 14, solid: [1, 5] },
  smug: { frames: [upright('-w-'), upright('-w-', '  > ^ <', '(_______)__~')], hold: 5, solid: [1, 5] },
  stare: { frames: [upright('O.O')], hold: 1, solid: [1, 5] },
  /** Its back turned, facing the wall. */
  away: { frames: [upright('   ', '  )   ('), upright('   ', '  )   (', '(_______)__~')], hold: 9, solid: [1, 5] },
  /** The same, but it peeks round to see whether anyone is looking. */
  cheat: { frames: [upright('  o', '  )   ('), upright('   ', '  )   (')], hold: 9, solid: [1, 5] },
} as const satisfies Record<Act, Sheet>


const HEAD = '/\\_/\\'
/** On a row of its own, over the ears. */
const WEAR: Partial<Record<Wear, string>> = { halo: '(===)', horns: 'w   w', wig: '@@@@@', cone: ' /*\\ ', hat: '.[=].' }

/** Drawn facing right, then turned round; `time` runs on from pose to pose. */
export function letters(act: Act, t: number, time: number, isLeftward: boolean, mien: Mien = {}): Letters {
  const { look, wear, isBlinking } = mien
  const { frames, hold, solid }: Sheet = SHEETS[act]
  const frame = frames[Math.floor((act === 'nap' ? time : t) / hold) % frames.length] ?? []
  const eyes = isBlinking === true ? '( -.- )' : look === undefined || look.x === 0 ? '( o.o )' : look.x < 0 ? '(o.o  )' : '(  o.o)'
  const lines = (isLeftward ? frame.map(flip) : [...frame]).map(line => {
    const seen = line.replace('( o.o )', eyes)
    return wear === 'glasses' ? seen.replace(/\( ?(\S)(\S)\S {0,2}\)/, '( 0$20 )') : seen
  })
  const over = wear === undefined ? undefined : WEAR[wear]
  const row = lines.findIndex(line => line.includes(HEAD))
  if (over === undefined || row < 0) return { lines, solid }
  const at = (lines[row] ?? '').indexOf(HEAD)
  if (row > 0) {
    const was = (lines[row - 1] ?? '').padEnd(at + over.length)
    lines[row - 1] = was.slice(0, at) + over + was.slice(at + over.length)
    return { lines, solid }
  }
  return { lines: [' '.repeat(at) + over, ...lines], solid: [solid[0] + 1, solid[1] + 1] }
}
