import { cat } from './look'

/** Everyone and everything the cat meets, drawn facing right. */
export type Ink =
  | 'cat' | 'ball' | 'zzz' | 'dust' | 'claw' | 'say' | 'mouse' | 'bird' | 'wing' | 'fish'
  | 'bug' | 'laser' | 'wood' | 'glass' | 'green' | 'metal' | 'ghost' | 'dog' | 'sun' | 'crab' | 'scrap' | 'ink' | 'coffee' | 'spam' | 'note' | 'slate' | 'stamp' | 'machine'
/** With `isPixels` a frame's letters are colours, two rows of them to a cell. */
type Art = { frames: string[][]; hold: number; ink: Ink; isPixels?: true; isSolid?: true; isTurning?: true; isClose?: true }

const CAST = {
  ball: { frames: [['pr', 'rr'], ['rp', 'rr'], ['rr', 'rp'], ['rr', 'pr']], hold: 2, ink: 'ball', isPixels: true },
  ballNear: { frames: [['(◐)'], ['(◓)'], ['(◑)'], ['(◒)']], hold: 1, ink: 'ball', isClose: true },
  ballClose: { frames: [[' .-~-.', '(~ ~ ~)', ' \'-~-\''], [' .~-~.', '( ~ ~ )', ' \'~-~\'']], hold: 1, ink: 'ball', isSolid: true, isClose: true },
  ballHuge: {
    frames: [['   .-~~~~~-.', ' /~  ~ ~  ~\\', '|  ~  ~  ~  |', '|~  ~  ~  ~ |', ' \\ ~  ~  ~ /', '  \'-~~~~~-\'']],
    hold: 1, ink: 'ball', isSolid: true, isClose: true,
  },
  crack: { frames: [['  \\  |  /', ' --\\ | /--', '---- * ----', ' --/ | \\--', '  /  |  \\']], hold: 1, ink: 'glass', isClose: true },
  mouse: {
    frames: [
      ['.......pp.', 'p..mmmmmp.', '.pmmmmmmkm', '...mmmmmmp', '...p...p..'],
      ['p......pp.', '.p.mmmmmp.', '..mmmmmmkm', '...mmmmmmp', '....p.p...'],
    ],
    hold: 2, ink: 'mouse', isPixels: true, isTurning: true,
  },
  bird: {
    frames: [
      ['.bb.......', '.bbb.bbb..', '..bbbbbkb.', 'b.bbbbbbby', 'bbbwwwwb..', '...www....'],
      ['.....bbb..', '..bbbbbkb.', 'b.bbbbbbby', 'bbbbbwwb..', '.bbbwww...', '.bb.......'],
    ],
    hold: 2, ink: 'bird', isPixels: true, isTurning: true,
  },
  perched: {
    frames: [
      ['.....bbb..', '....bbkbb.', '...bbbbbby', 'bbbbwwwb..', '.bbbwww...', '....y.y...'],
    ],
    hold: 1, ink: 'bird', isPixels: true, isTurning: true,
  },
  butterfly: { frames: [['}i{'], [')i('], [' i '], [')i(']], hold: 2, ink: 'wing' },
  bee: { frames: [['=(8>'], ['-(8>']], hold: 1, ink: 'sun', isTurning: true },
  ladybug: { frames: [['(:)'], ['(:)\'']], hold: 3, ink: 'claw' },
  firefly: { frames: [['*'], ['+'], ['.'], [' ']], hold: 3, ink: 'sun' },
  fish: {
    frames: [
      ['o...ooo..', 'oo.ooooo.', '.ooooowko', 'oo.ooooo.', 'o...ooo..'],
      ['....ooo..', 'oo.ooooo.', '.ooooowko', 'oo.ooooo.', '....ooo..'],
    ],
    hold: 2, ink: 'fish', isPixels: true, isTurning: true,
  },
  bowl: {
    frames: [
      [' .-----.', '( ><>   )', ' \\_____/'], [' .-----.', '(   ><> )', ' \\_____/'],
      [' .-----.', '(   <>< )', ' \\_____/'], [' .-----.', '( <><   )', ' \\_____/'],
    ],
    hold: 6, ink: 'glass', isSolid: true,
  },
  frog: { frames: [[' @..@', '(----)', '^^  ^^']], hold: 1, ink: 'green', isSolid: true },
  crab: { frames: [['(\\/)o.o(\\/)'], ['(|/)o.o(\\|)']], hold: 3, ink: 'crab' },
  snail: { frames: [['__@_\''], ['_-@_"']], hold: 8, ink: 'bug', isTurning: true },
  dog: {
    frames: [
      ['............UUUUUU...', '..........UUuuuuuuU..', '..........UUuuwkuuuu.', '.u........UUuuuuuuukk', '.uu.......UUuuuuuuuuu', '..uu......UUuuuuuuuu.', '...uuuuuuuUuuuuukkk..', '..uuuuuuuuuuuuuuup...', '..uuuuuuuuuuruyr..p..', '..uuuuuuuuuuuuu......', '..uuwwwwwwuuuuu......', '..uu.uu...uu.uu......', '..uu.uu...uu.uu......', '..ww.ww...ww.ww......'],
      ['.u..........UUUUUU...', '.u........UUuuuuuuU..', '.uu.......UUuuwkuuuu.', '..u.......UUuuuuuuukk', '..uu......UUuuuuuuuuu', '...u......UUuuuuuuuu.', '...uuuuuuuUuuuuuuuu..', '..uuuuuuuuuuuuuu.....', '..uuuuuuuuuuruyr.....', '..uuuuuuuuuuuuu......', '..uuwwwwwwuuuuu......', '..uu.uu...uu.uu......', '..uu.uu...uu.uu......', '..ww.ww...ww.ww......'],
    ],
    hold: 3, ink: 'dog', isPixels: true, isTurning: true,
  },
  kitten: {
    frames: [
      ['......m...m.', '......mm.mm.', 'M.....mmmmm.', 'm.....mkmkm.', '.mmmmmmmpmm.', '.mmmmmmmwm..', '.mmmmmmw....', '.m.m..m.m...'],
      ['......m...m.', 'M.....mm.mm.', 'm.....mmmmm.', '.m....mkmkm.', '.mmmmmmmpmm.', '.mmmmmmmwm..', '.mmmmmmw....', '..m.m..m.m..'],
    ],
    hold: 3, ink: 'bug', isPixels: true, isTurning: true,
  },
  ghost: {
    frames: [
      ['...wwwwww...', '..wwwwwwww..', '.wwwwwwwwww.', '.wwkkwwkkww.', '.wwkkwwkkww.', '.wwwwwwwwww.', '.wwwwkkwwww.', '.wwwwkkwwww.', '.wwwwwwwwww.', '.wwwwwwwwww.', '.ww.wwww.ww.', '.w...ww...w.'],
      ['...wwwwww...', '..wwwwwwww..', '.wwwwwwwwww.', '.wwkkwwkkww.', '.wwkkwwkkww.', '.wwwwwwwwww.', '.wwwwkkwwww.', '.wwwwwwwwww.', '.wwwwwwwwww.', '.wwwwwwwwww.', '.www.ww.www.', '..w..ww..w..'],
    ],
    hold: 5, ink: 'ghost', isPixels: true,
  },
  laser: { frames: [['●'], ['•']], hold: 2, ink: 'laser' },
  box: {
    frames: [
      ['uuu................uuu', '.UUUUUUUUUUUUUUUUUUUU.', '.UuuuuuuuuuuuuuuuuuuU.', '.UuuuuuuuuuuuuuuuuuuU.', '.UuuuuuuuUUUUuuuuuuuU.', '.UuuuuuuuuuuuuuuuuuuU.', '.UuuuuuuuuuuuuuuuuuuU.', '.UuuuuuuuuuuuuuuuuuuU.', '.UUUUUUUUUUUUUUUUUUUU.'],
    ],
    hold: 1, ink: 'wood', isPixels: true,
  },
  shelf: { frames: [['=====================']], hold: 1, ink: 'wood' },
  cup: { frames: [['c[_]']], hold: 1, ink: 'glass' },
  vase: { frames: [[' @%', '\\_/']], hold: 1, ink: 'green' },
  crash: { frames: [['\\*.\'/'], ['. * \''], ['_,._.']], hold: 5, ink: 'glass' },
  cucumber: { frames: [['(:::::)']], hold: 1, ink: 'green', isSolid: true },
  feather: { frames: [['|', '|', '|', '}{'], ['|', '|', '/', '{}'], ['|', '|', '|', '}{'], ['|', '|', '\\', ' {}']], hold: 3, ink: 'wing' },
  food: { frames: [['\\ooo/']], hold: 1, ink: 'claw' },
  milk: { frames: [['\\~~~/']], hold: 1, ink: 'glass' },
  post: { frames: [['===', '|#|', '|#|', '|#|', '===']], hold: 1, ink: 'wood', isSolid: true },
  roomba: { frames: [['(_________o_)'], ['(_________*_)']], hold: 3, ink: 'metal', isSolid: true },
  board: { frames: [['\\_o_____o_/'], ['\\_O_____O_/']], hold: 1, ink: 'claw' },
  balloon: { frames: [['  .-.', ' (   )', '  \\ /', '   |']], hold: 1, ink: 'ball' },
  pop: { frames: [['\\ | /', '- * -', '/ | \\']], hold: 1, ink: 'ball' },
  ufo: { frames: [['    .--.', ' .-(____)-.', '(_o__o__o_)'], ['    .--.', ' .-(____)-.', '(__o__o__o)']], hold: 2, ink: 'metal', isSolid: true },
  beam: { frames: [['/       \\', '/       \\'], [' :     :', ' :     :']], hold: 2, ink: 'sun' },
  sun: { frames: [[' \\ | /', '-- O --', ' / | \\'], [' / | \\', '-- O --', ' \\ | /']], hold: 6, ink: 'sun' },
  cloud: { frames: [['   .---.', ' (      ).', '(__(_____))', ' \' , \' , \'', ', \' , \' ,'], ['   .---.', ' (      ).', '(__(_____))', ', \' , \' ,', ' \' , \' , \'']], hold: 2, ink: 'zzz' },
  hairball: { frames: [['@~']], hold: 1, ink: 'wood' },
  bubble: { frames: [['O'], ['o'], ['O'], ['0']], hold: 5, ink: 'glass' },
  gash: { frames: [['\\  \\  \\', ' \\  \\  \\', '  \\  \\  \\', '   \\  \\  \\']], hold: 1, ink: 'claw' },
  gashBack: { frames: [['   /  /  /', '  /  /  /', ' /  /  /', '/  /  /']], hold: 1, ink: 'claw' },
  paw: { frames: [['°o°', '(_)']], hold: 1, ink: 'ink' },
  mug: { frames: [[' ~ ~', '[___]D']], hold: 1, ink: 'glass' },
  coffee: { frames: [['~']], hold: 1, ink: 'coffee', isSolid: true },
  spam: { frames: [['j']], hold: 1, ink: 'spam', isSolid: true },
  hole: {
    frames: [[
      '   .~^~v~^~^~v~^~^~v~.', ' {                    }', '{                      }', '{                      }',
      '{                      }', '{                      }', ' {                    }', '  \'~v~^~~v~^~~v~^~~v~\'',
    ]],
    hold: 1, ink: 'wood', isSolid: true,
  },
  /** Drawn from its own head, eyes and all: see `pieces`. */
  giant: { frames: [['']], hold: 1, ink: 'cat', isClose: true },
  launcher: {
    frames: [
      ['mmmmmmmmm.......', '.MMMMMMM.....rrr', '..MMMMM....mmmrr', '...MMM...mmmmmm.', '.vvvvvvvmmmmmm..', 'vvvvvvvvvmmmm...', 'vwwwwwwvvvmm....', 'vwkwwkwvvvv.....', 'vwwwwwwvvvv.....', 'vvvvvvvvyvv.....', 'vvvvvvvvvvv.....', '.MMM...MMM......', '.MkM...MkM......', '..M.....M.......'],
      ['mmmmmmmmm.......', '.MMMMMMM.....rrr', '..MMMMM....mmmrr', '...MMM...mmmmmm.', '.vvvvvvvmmmmmm..', 'vvvvvvvvvmmmm...', 'vwwwwwwvvvmm....', 'vwkwwkwvvvv.....', 'vwwwwwwvvvv.....', 'vvvvvvvvMvv.....', 'vvvvvvvvvvv.....', '.MMM...MMM......', '.MkM...MkM......', '..M.....M.......'],
    ],
    hold: 7, ink: 'ball', isPixels: true, isTurning: true,
  },
  /** About to fire. */
  launcherHot: {
    frames: [
      ['mmmmmmmmm.......', '.MMMMMMM.....rrr', '..MMMMM....mmmrr', '...MMM...mmmmmm.', '.vvvvvvvmmmmmm..', 'vvvvvvvvvmmmm...', 'vkwwwwkvvvmm....', 'vwkwwkwvvvv.....', 'vwwkkwwvvvv.....', 'vvvvvvvvrvv.....', 'vvvvvvvvvvv.....', '.MMM...MMM......', '.MkM...MkM......', '..M.....M.......'],
      ['.mmmmmmmmm......', '..MMMMMMM.....rr', '...MMMMM....mmmr', '....MMM...mmmmmm', '..vvvvvvvmmmmmm.', '.vvvvvvvvvmmmm..', '.vkwwwwkvvvmm...', '.vwkwwkwvvvv....', '.vwwkkwwvvvv....', '.vvvvvvvvrvv....', '.vvvvvvvvvvv....', '.MMM...MMM......', '.MkM...MkM......', '..M.....M.......'],
    ],
    hold: 1, ink: 'ball', isPixels: true, isTurning: true,
  },
  puff: { frames: [['*'], ['+'], ['.']], hold: 2, ink: 'dust' },
  duck: {
    frames: [
      ['....yyyy..', '...yyykyy.', '...yyyyyoo', 'y..yyyyyy.', 'yyyyyyyyy.', 'yyyydddyy.', '.yyyyyyy..', '..yyyyy...'],
      ['....yyyy..', '...yyykyyo', '...yyyyyoo', 'y..yyyyyyo', 'yyyyyyyyy.', 'yyyydddyy.', '.yyyyyyy..', '..yyyyy...'],
    ],
    hold: 4, ink: 'sun', isPixels: true, isTurning: true,
  },
  angel: {
    frames: [
      ['..yyyyy..', '.........', 'o.......o', 'oo.....oo', 'ooooooooo', 'ookoookoo', 'ooccpccoo', '.occkcco.', 'wwwwwwwww', '.wwwwwww.'],
      ['.........', '..yyyyy..', 'o.......o', 'oo.....oo', 'ooooooooo', 'ookoookoo', 'ooccpccoo', '.occkcco.', '.wwwwwww.', 'wwwwwwwww'],
    ],
    hold: 5, ink: 'ghost', isPixels: true,
  },
  devil: {
    frames: [
      ['.r.....r.', '.r.....r.', 'r.......r', 'rr.....rr', 'rrrrrrrrr', 'rrkrrrkrr', 'rrppppprr', '.rppkppr.', '..rrrrr..', '...rrr..r'],
      ['.r.....r.', '.r.....r.', 'r.......r', 'rr.....rr', 'rrrrrrrrr', 'rrkrrrkrr', 'rrppppprr', '.rppkppr.', '..rrrrr..', '...rrr.r.'],
    ],
    hold: 5, ink: 'claw', isPixels: true,
  },
  broom: {
    frames: [
      ['....UU', '....UU', '...UU.', '...UU.', '..UU..', '..UU..', '.rrrr.', 'yyyyyy', 'yyyyyy', 'y.yy.y'],
      ['.UU...', '.UU...', '..UU..', '..UU..', '...UU.', '...UU.', '.rrrr.', 'yyyyyy', 'yyyyyy', 'y.yy.y'],
    ],
    hold: 4, ink: 'wood', isPixels: true,
  },
  crumb: { frames: [['*'], ['+']], hold: 3, ink: 'dust' },
  note: { frames: [[' ']], hold: 1, ink: 'note', isSolid: true },
  slate: { frames: [[' ']], hold: 1, ink: 'slate', isSolid: true },
  stamp: { frames: [[' ']], hold: 1, ink: 'stamp', isSolid: true, isClose: true },
  sign: { frames: [[' ']], hold: 1, ink: 'say', isSolid: true },
  jar: { frames: [['.-----.', '|     |', '| \u00a2 \u00a2 |', '|\u00a2 \u00a2 \u00a2|', '\'-----\'']], hold: 1, ink: 'glass', isSolid: true },
  /** Its own reflection: see `pieces`. */
  twin: { frames: [['']], hold: 1, ink: 'cat' },
  scrap: { frames: [['#']], hold: 1, ink: 'scrap' },
  leaf: { frames: [['~'], ['%'], ['-'], ['%']], hold: 4, ink: 'green' },
} as const satisfies Record<string, Art>

export type Kind = keyof typeof CAST
/** As the old cat knows them: in letters, and of its own size. */
const IN_LETTERS: Partial<Record<Kind, Art>> = {
  ball: { frames: [['◐'], ['◓'], ['◑'], ['◒']], hold: 1, ink: 'ball' },
  mouse: { frames: [['~( 3:>'], ['-( 3:>']], hold: 2, ink: 'mouse', isTurning: true },
  bird: { frames: [['\\ /', ' (o>'], [' _', '/(o>']], hold: 2, ink: 'bird', isTurning: true },
  perched: { frames: [[' (o>', '<_)', ' "']], hold: 1, ink: 'bird', isTurning: true },
  fish: { frames: [['><>'], ['>-<>']], hold: 2, ink: 'fish', isTurning: true },
  dog: {
    frames: [
      [' /^-----^\\', ' V  o o  V', '  |  Y  |', '   \\ U /'],
      [' /^-----^\\', ' V  O O  V', '  |  Y  |', '   \\_O_/'],
    ],
    hold: 3, ink: 'dog', isSolid: true,
  },
  kitten: { frames: [['/\\_/\\', '(o.o)~'], ['/\\_/\\', '(^.^)-']], hold: 4, ink: 'bug', isSolid: true, isTurning: true },
  ghost: { frames: [[' .--.', '( oo )', '|    |', '\'^^^^\''], [' .--.', '( oo )', '|    |', '^\'\'\'\'^']], hold: 4, ink: 'ghost' },
  box: { frames: [['  _______', ' |       |', ' |_______|']], hold: 1, ink: 'wood', isSolid: true },
  shelf: { frames: [['=============']], hold: 1, ink: 'wood' },
  hole: {
    frames: [['  .~^~v~^~^~.', ' {           }', '{             }', '{             }', ' {           }', '  \'~v~^~v~~\'']],
    hold: 1, ink: 'wood', isSolid: true,
  },
  giant: {
    frames: [
      [
        '  /\\_______________/\\', ' /  \\             /  \\', '|    \\___________/    |', '|    ___       ___    |',
        '|   ( @ )     ( @ )   |', '|         \\_/         |', '| ====    _|_    ==== |', ' \\       \\___/       /',
        '  \'---._________.---\'',
      ],
      [
        '  /\\_______________/\\', ' /  \\             /  \\', '|    \\___________/    |', '|    ___       ___    |',
        '|   (@  )     (@  )   |', '|         \\_/         |', '| ====   /^^^\\   ==== |', ' \\       \\VVV/       /',
        '  \'---._________.---\'',
      ],
    ],
    hold: 7, ink: 'cat', isSolid: true, isClose: true,
  },
  launcher: {
    frames: [['\\_____/', ' |___|__//o', ' |o o |_/', ' |_-__|', '  O  O'], ['\\_____/', ' |___|__//o', ' |o o |_/', ' |_-_*|', '  O  O']],
    hold: 7, ink: 'machine', isSolid: true, isTurning: true,
  },
  /** About to fire. */
  launcherHot: {
    frames: [['\\_____/', ' |___|__//o', ' |> < |_/', ' |_O_*|', '  O  O'], [' \\_____/', '  |___|_//o', '  |> < |/', '  |_O_*|', '   O  O']],
    hold: 1, ink: 'machine', isSolid: true, isTurning: true,
  },
  duck: { frames: [['   _', ' >(o)__', '  (_~_/'], ['   _', ' =(o)__', '  (_~_/']], hold: 4, ink: 'sun', isSolid: true },
  angel: { frames: [[' (=)', '/\\_/\\', '(^.^)', '<) (>'], [' (=)', '/\\_/\\', '(^.^)', '-) (-']], hold: 5, ink: 'ghost', isSolid: true },
  devil: { frames: [['w   w', '/\\_/\\', '(>w<)', ' ) (~'], ['w   w', '/\\_/\\', '(>w<)', ' ) (_']], hold: 5, ink: 'claw', isSolid: true },
  broom: { frames: [['   /', '  /', ' /', '/#\\', '|||'], [' \\', '  \\', '   \\', '  /#\\', '  |||']], hold: 4, ink: 'wood' },
}
export const art = (kind: Kind): Art => (cat.look === 'old' ? IN_LETTERS[kind] : undefined) ?? CAST[kind]
/** In cells. */
export const wide = (kind: Kind): number =>
  Math.max(...art(kind).frames[0]!.map(line => [...line].length))
export const tall = (kind: Kind): number => {
  const { frames, isPixels } = art(kind)
  return isPixels === true ? Math.ceil(frames[0]!.length / 2) : frames[0]!.length
}
const FLIP: Record<string, string> = {
  '/': '\\', '\\': '/', '(': ')', ')': '(', '<': '>', '>': '<', '{': '}', '}': '{',
}
export const mirror = (line: string, width: number): string =>
  [...line.padEnd(width)].reverse().map(ch => FLIP[ch] ?? ch).join('')
