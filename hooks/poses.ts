import { batting, chasing, mirror, napping, sitting } from './scene'

/** `solid` is the span of rows whose inside hides the words beneath. */
export type Pose = { lines: string[]; solid: readonly [number, number] }
type Sheet = { frames: string[][]; hold: number; solid: readonly [number, number] }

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
  sit: { frames: every(24, t => sitting(t).map(l => l.replace('?', ''))), hold: 1, solid: [1, 5] },
  run: { frames: every(4, chasing), hold: 1, solid: [1, 3] },
  walk: { frames: every(4, chasing), hold: 3, solid: [1, 3] },
  bat: { frames: every(4, batting), hold: 1, solid: [1, 3] },
  spin: {
    frames: every(4, t => (t < 2 ? chasing(t) : chasing(t).map(line => mirror(line)))), hold: 1, solid: [1, 3],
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
    frames: [LOAF, LOAF.map(line => mirror(line)), BELLY_UP.map(line => mirror(line)), BELLY_UP], hold: 2, solid: [1, 3],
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
    frames: [LOAF, BELLY_UP, LOAF.map(line => mirror(line)), BELLY_UP.map(line => mirror(line))], hold: 3, solid: [1, 3],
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
  look: { frames: [upright('o.o '.trim()), upright('o.O'), upright('O.o')], hold: 6, solid: [1, 5] },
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
} as const satisfies Record<string, Sheet>

export type Act = keyof typeof SHEETS
export const ACTS = Object.keys(SHEETS) as Act[]

export function pose(act: Act, t: number, isLeftward: boolean): Pose {
  const { frames, hold, solid }: Sheet = SHEETS[act]
  const lines = frames[Math.floor(t / hold) % frames.length] ?? []
  return { lines: isLeftward ? lines.map(line => mirror(line)) : lines, solid }
}
