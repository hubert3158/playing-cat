/** Everyone and everything the cat meets, drawn facing right. */
export type Ink =
  | 'cat' | 'ball' | 'zzz' | 'dust' | 'claw' | 'say' | 'mouse' | 'bird' | 'wing' | 'fish'
  | 'bug' | 'laser' | 'wood' | 'glass' | 'green' | 'metal' | 'ghost' | 'dog' | 'sun' | 'crab' | 'scrap' | 'ink' | 'coffee' | 'paper' | 'spam'
type Art = { frames: string[][]; hold: number; ink: Ink; isSolid?: true; isTurning?: true; isClose?: true }

const CAST = {
  ball: { frames: [['◐'], ['◓'], ['◑'], ['◒']], hold: 1, ink: 'ball' },
  ballNear: { frames: [['(◐)'], ['(◓)'], ['(◑)'], ['(◒)']], hold: 1, ink: 'ball', isClose: true },
  ballClose: { frames: [[' .-~-.', '(~ ~ ~)', ' \'-~-\''], [' .~-~.', '( ~ ~ )', ' \'~-~\'']], hold: 1, ink: 'ball', isSolid: true, isClose: true },
  ballHuge: {
    frames: [['   .-~~~~~-.', ' /~  ~ ~  ~\\', '|  ~  ~  ~  |', '|~  ~  ~  ~ |', ' \\ ~  ~  ~ /', '  \'-~~~~~-\'']],
    hold: 1, ink: 'ball', isSolid: true, isClose: true,
  },
  crack: { frames: [['  \\  |  /', ' --\\ | /--', '---- * ----', ' --/ | \\--', '  /  |  \\']], hold: 1, ink: 'glass', isClose: true },
  mouse: { frames: [['~( 3:>'], ['-( 3:>']], hold: 2, ink: 'mouse', isTurning: true },
  bird: { frames: [['\\ /', ' (o>'], [' _', '/(o>']], hold: 2, ink: 'bird', isTurning: true },
  perched: { frames: [[' (o>', '<_)', ' "']], hold: 1, ink: 'bird', isTurning: true },
  butterfly: { frames: [['}i{'], [')i('], [' i '], [')i(']], hold: 2, ink: 'wing' },
  bee: { frames: [['=(8>'], ['-(8>']], hold: 1, ink: 'sun', isTurning: true },
  ladybug: { frames: [['(:)'], ['(:)\'']], hold: 3, ink: 'claw' },
  firefly: { frames: [['*'], ['+'], ['.'], [' ']], hold: 3, ink: 'sun' },
  fish: { frames: [['><>'], ['>-<>']], hold: 2, ink: 'fish', isTurning: true },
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
      [' /^-----^\\', ' V  o o  V', '  |  Y  |', '   \\ U /'],
      [' /^-----^\\', ' V  O O  V', '  |  Y  |', '   \\_O_/'],
    ],
    hold: 3, ink: 'dog', isSolid: true,
  },
  kitten: { frames: [['/\\_/\\', '(o.o)~'], ['/\\_/\\', '(^.^)-']], hold: 4, ink: 'bug', isSolid: true, isTurning: true },
  ghost: { frames: [[' .--.', '( oo )', '|    |', '\'^^^^\''], [' .--.', '( oo )', '|    |', '^\'\'\'\'^']], hold: 4, ink: 'ghost' },
  laser: { frames: [['●'], ['•']], hold: 2, ink: 'laser' },
  box: { frames: [['  _______', ' |       |', ' |_______|']], hold: 1, ink: 'wood', isSolid: true },
  shelf: { frames: [['=============']], hold: 1, ink: 'wood' },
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
  paper: { frames: [['=']], hold: 1, ink: 'paper', isSolid: true },
  roll: { frames: [['(@)'], ['(O)']], hold: 1, ink: 'paper', isSolid: true },
  spam: { frames: [['j']], hold: 1, ink: 'spam', isSolid: true },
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
  scrap: { frames: [['#']], hold: 1, ink: 'scrap' },
  leaf: { frames: [['~'], ['%'], ['-'], ['%']], hold: 4, ink: 'green' },
} as const satisfies Record<string, Art>

export type Kind = keyof typeof CAST
export const art = (kind: Kind): Art => CAST[kind]
export const wide = (kind: Kind): number =>
  Math.max(...art(kind).frames[0]!.map(line => [...line].length))
export const tall = (kind: Kind): number => art(kind).frames[0]!.length
