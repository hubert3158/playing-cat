import { tall, wide } from './cast'
import { cat } from './look'
import { clamp } from './script'
import type { Script, Spot } from './script'

// Its own ball machine: it loads the ball, waits, and goes after the shot. The
// machine stands at the right and shoots left, where a conversation has the
// fewest words, and in a wide window the game keeps to that side. In a narrow and
// tall one, such as the pane at the side, it has the lower floor to itself: the cat
// plays above, tips the ball down into it, and gets it shot back up.
const FLIGHT = 14
const GAP = 4

type Game = { s: Script; ball: Spot; isHeld: boolean; caught: number; mouth: Spot; hopper: Spot; post: Spot; base: number }

const isWide = (s: Script): boolean => s.room.columns >= 70
const isStacked = (s: Script): boolean =>
  s.room.columns < cat.columns * 2 + wide('launcher') + 10 && s.room.rows >= cat.rows + tall('launcher') + 4
const machine = (s: Script): Spot => ({
  x: s.room.columns - wide('launcher') - (isWide(s) ? 6 : 0), y: Math.max(0, s.room.rows - tall('launcher')),
})
/** The furthest left it plays. */
const wall = (s: Script): number => (isWide(s) ? Math.round(s.room.columns / 4) : 0)
const stand = (s: Script, kind: 'launcher' | 'launcherHot' = 'launcher'): Script => s.put('launcher', kind, machine(s), true)

/** Brings the ball over and drops it in at the top. */
function load(game: Game): void {
  const { s, post, hopper } = game
  if (!game.isHeld) {
    // From under the machine, or off its own floor, it gives the ball a push first.
    const most = isStacked(s) ? s.room.columns - 1 : machine(s).x - 3
    if (game.ball.x > most || game.ball.y > game.base) {
      game.ball = { x: clamp(game.ball.x, 0, most), y: game.base }
      s.move('ball', game.ball, 6)
    }
    const { ball } = game
    s.dash(s.beside(ball.x, 'ball', ball.y).to).act('bat', 4).cue({ do: 'hold', id: 'ball' })
  }
  s.dash(post).cue({ do: 'drop', id: 'ball' }).move('ball', hopper, 8, 'arc').act('bat', 8, 'right')
  s.gone('ball')
  game.isHeld = false
}
function charge(game: Game, ticks: number): void {
  stand(game.s, 'launcherHot').act('wiggle', ticks, 'left')
}
/** The shot leaves now, with whatever the cat does next. */
function fire({ s, mouth }: Game, says = 'PONG'): Script {
  return stand(s).put('puff', 'puff', { x: Math.max(0, mouth.x - 1), y: mouth.y })
    .put('ball', 'ball', mouth).say(says, 10)
}
/** Somewhere worth running to. */
const aim = (game: Game): Spot => ({
  x: game.s.int(wall(game.s), reach(game)),
  y: game.base - game.s.int(0, Math.max(0, Math.min(8, game.post.y - 2))),
})
/** The furthest right a ball comes down. */
const reach = ({ s, post }: Game): number =>
  isStacked(s) ? s.room.columns - 3 : Math.max(wall(s), post.x - 4)
function grab(game: Game, lines: readonly string[]): void {
  const { s } = game
  s.cue({ do: 'hold', id: 'ball' })
  game.isHeld = true
  game.caught += 1
  s.say(s.random() < 0.5 ? '♥' : s.pick(lines), 20).act('happy', 12)
}
/** After the ball to where it comes down. */
function chase(game: Game, to: Spot, ticks = FLIGHT): void {
  const { s } = game
  const from = s.steps.length
  s.move('ball', to, ticks, 'arc').dash(s.beside(to.x, 'ball', to.y).to).gone('puff')
  const spare = ticks - s.since(from)
  if (spare > 0) s.act('wiggle', spare)
  s.act('bat', 4)
  game.ball = to
}

const SHOTS = {
  plain: game => {
    charge(game, 14)
    fire(game)
    chase(game, aim(game))
    grab(game, ['got it', 'mine', 'too easy', 'again!'])
  },
  /** Takes it out of the air. */
  air: game => {
    const { s, post } = game
    charge(game, 16)
    const to = { x: s.int(wall(s), Math.max(wall(s), s.at.x - 12)), y: s.int(1, Math.max(1, post.y - 3)) }
    fire(game).move('ball', { x: Math.max(0, to.x - 2), y: to.y + 4 }, s.leapTicks(to)).leap(to, 3)
    s.gone('puff').cue({ do: 'hold', id: 'ball' }).say(s.pick(['NAILED IT', 'did you SEE that', 'air cat', '10/10']), 26)
    s.leap({ x: to.x, y: post.y }, 0, 'fall').act('smug', 24)
    game.isHeld = true
    game.caught += 1
  },
  /** Looks the wrong way. */
  bonk: game => {
    const { s } = game
    s.talk(['is it on?', 'wait, i wasn\'t looking'], 'look', 'left')
    charge(game, 6)
    const head = { x: s.at.x + cat.columns / 2, y: s.at.y }
    fire(game).move('ball', head, 6).act('look', 6, 'left')
    const to = { x: Math.max(0, head.x - 24), y: game.base }
    s.say('BONK', 14).gone('puff').move('ball', to, 12, 'arc').act('shock', 14)
    s.talk(['i meant to do that', 'headers count', 'it has it in for me'], 'groom')
    s.dash(s.beside(to.x, 'ball', to.y).to).act('bat', 4)
    game.ball = to
    grab(game, ['revenge', 'gotcha'])
  },
  /** Nothing comes out, until it looks. */
  jam: game => {
    const { s, mouth } = game
    charge(game, 16)
    stand(s).say('...', 16).act('stare', 18, 'right')
    s.talk(['is it stuck?', 'hello?', 'have you tried turning it off'], 'look', 'right').act('cheat', 20, 'right')
    const to = aim(game)
    fire(game, 'PONG!').move('ball', { x: s.at.x + cat.columns - 6, y: mouth.y + 2 }, 3).act('shock', 4, 'right')
    chase(game, to, 16)
    grab(game, ['rude machine', 'worth it'])
  },
  /** Empties the whole magazine. */
  storm: game => {
    const { s, mouth, post } = game
    charge(game, 20)
    s.say('uh oh', 14)
    const last = aim(game)
    for (let i = 0; i < 5; i++) {
      const to = { x: s.int(wall(s), Math.max(wall(s), post.x + 8)), y: game.base }
      stand(s, i % 2 === 0 ? 'launcher' : 'launcherHot')
      s.put(`more${i}`, 'ball', mouth).move(`more${i}`, to, FLIGHT, 'arc').dash({ x: clamp(to.x - Math.floor(cat.columns / 2), 0, s.edge.x), y: post.y })
    }
    s.talk(['so many', 'WHICH ONE', 'i have two paws!'], 'shock')
    for (let i = 0; i < 5; i++) s.move(`more${i}`, { x: s.int(wall(s), post.x + 8), y: s.room.rows + 2 }, 10 + i * 3, 'arc')
    fire(game)
    chase(game, last)
    s.gone(...[0, 1, 2, 3, 4].map(i => `more${i}`))
    grab(game, ['this one is mine', 'the chosen ball'])
  },
  /** Gets in itself. */
  cannon: game => {
    const { s, hopper, mouth, post } = game
    s.talk(['what if i...', 'for science', 'hold my ball'], 'think')
    s.leap({ x: clamp(hopper.x - Math.floor(cat.columns * 0.4), 0, s.edge.x), y: clamp(hopper.y - cat.paw - 1, 0, s.edge.y) }, 2)
    stand(s, 'launcherHot').say('3... 2... 1...', 26).act('peek', 28, 'left')
    const to = { x: wall(s), y: game.base }
    fire(game, 'MEOOOOW').move('ball', to, 24, 'arc')
    s.leap({ x: clamp(to.x + 2, 0, s.edge.x), y: post.y }, Math.min(6, mouth.y), 'leap').gone('puff')
    s.act('spin', 14).talk(['again. AGAIN.', '10/10 would launch', 'i can see my house'], 'happy')
    game.ball = to
  },
} as const satisfies Record<string, (game: Game) => void>
const ODDS = ['plain', 'plain', 'plain', 'air', 'air', 'air', 'bonk', 'jam', 'storm', 'cannon'] as const

/** A few shots in a row. With the machine there already it gets straight on with it. */
export function launch(s: Script, ball: Spot): void {
  const at = machine(s)
  const hopper = { x: at.x + Math.floor(wide('launcher') * 0.65), y: Math.max(0, at.y - 1) }
  const post = isStacked(s)
    ? { x: clamp(hopper.x - cat.columns, 0, s.edge.x), y: at.y - cat.rows - 1 }
    : { x: clamp(at.x - cat.columns - GAP, 0, s.edge.x), y: s.edge.y }
  const game: Game = {
    s, ball, isHeld: false, caught: 0, hopper, post, base: post.y + cat.rows - 1,
    mouth: { x: Math.max(0, at.x - 1), y: at.y },
  }
  if (s.isAgain) stand(s)
  else {
    // It makes way for the machine.
    s.put('launcher', 'launcher', { x: s.room.columns, y: at.y }, true).move('launcher', at, 18)
    s.say(s.pick(['ooh!', 'my machine!', 'ball time', 'finally']), 18).dash(game.post).act('look', 14, 'right')
  }
  const shots = s.int(2, 3)
  let last = ''
  for (let i = 0; i < shots; i++) {
    load(game)
    const name = s.pick(ODDS.filter(one => one === 'plain' || one !== last))
    last = name
    SHOTS[name](game)
  }
  if (s.random() < 0.3) {
    s.talk([
      `${game.caught} for ${shots}. i'm a pro.`, 'who needs a human', 'best coworker i ever had',
      'cardio: done', 'it never gets tired. i do.', 'don\'t tell the dog about this',
    ], 'smug')
  }
}
