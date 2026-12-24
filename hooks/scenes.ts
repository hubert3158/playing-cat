import { tall, wide } from './cast'
import type { Kind } from './cast'
import { launch } from './launcher'
import { CONSCIENCE, WITS } from './mind'
import { cat } from './look'
import { clamp } from './script'
import type { Script, Spot } from './script'

type Scene = (s: Script, ball: Spot, word: string) => void
const HEART = '♥'

/** Stalk, chase, pounce, catch: the whole hunt, or all but the last of it. */
function hunt(s: Script, kind: Kind, path: 'line' | 'hop' | 'flutter', isCaught: boolean): void {
  const x = s.middle(kind)
  const home = s.on(kind, x)
  const { to, face } = s.beside(x, kind)
  const away = face === 'right' ? 1 : -1
  const back: Spot = { x: clamp(to.x - away * 12, 0, s.edge.x), y: to.y }
  s.put('prey', kind, { x: away > 0 ? s.room.columns : -wide(kind), y: home.y }, away > 0)
  s.move('prey', home, 14, path).act('look', 14, face)
  s.dash(back)
  s.slide('stalk', { x: to.x - away * Math.min(5, Math.abs(to.x - back.x)), y: to.y }, 0.5, face)
  s.say('!').act('wiggle', 14, face)
  for (let turn = 0; turn < 2; turn++) {
    const run = s.on(kind, turn === 0 ? s.int(0, s.room.columns) : s.middle(kind), s.int(cat.rows, s.room.rows - 1))
    const next = s.beside(run.x, kind, run.y + tall(kind) - 1)
    s.move('prey', run, 14, path).dash(next.to)
  }
  if (isCaught) {
    s.cue({ do: 'hold', id: 'prey' }).say(HEART).act('happy', 8)
    const show = { x: Math.round(s.edge.x / 2), y: s.edge.y }
    const isLeft = show.x < s.at.x
    s.slide('walk', show, 1.2)
    const down = { x: isLeft ? s.at.x - wide(kind) : s.at.x + cat.columns, y: s.floor - tall(kind) + 1 }
    s.cue({ do: 'drop', id: 'prey' }).move('prey', down, 4, 'fall').say('for you!', 24).act('happy', 26)
    s.move('prey', { x: s.room.columns + 2, y: s.edge.y + cat.rows - 1 }, 14, path).say('?').act('look', 16)
  } else {
    s.move('prey', { x: s.random() < 0.5 ? -9 : s.room.columns + 2, y: 0 }, 12, path)
    s.say('...').act('sit', 18)
  }
}

/** Ticks a thrown ball is in the air. */
export const FLIGHT = 12
/** Takes the ball in its mouth from where it lies to beside your hand. */
export function fetch(s: Script, ball: Spot, isGrounded = false): void {
  if (isGrounded) s.talk('timeout\'s over!', 'happy')
  const { to } = s.beside(ball.x, 'ball', ball.y)
  s.dash(to)
  // Already there: it waits for the ball to come down.
  const flown = s.steps.reduce((sum, one) => sum + one.ticks, 0)
  if (flown < FLIGHT) s.act('wiggle', FLIGHT - flown)
  s.act('bat', 4).cue({ do: 'hold', id: 'ball' }).say(HEART).act('happy', 5)
  s.dash({ x: Math.max(0, s.edge.x - 4), y: s.edge.y })
  s.cue({ do: 'drop', id: 'ball' }).say('again!', 24).act('happy', 28, 'right')
  if (s.random() < 0.4) {
    s.talk(['you throw like a dog', 'i\'m not a dog. again.', 'fetch is cardio. ew.', 'that was out of bounds', 'i let you win'], 'smug', 'right')
  }
}

/** Lobs the ball out of the screen at you, and watches it hit the glass. */
function atYou(s: Script, ball: Spot): void {
  const { to, face } = s.beside(ball.x, 'ball', ball.y)
  s.dash(to)
  s.say('hey, you!').act('blink', 18)
  const centre = (kind: Kind): Spot => ({
    x: Math.round((s.room.columns - wide(kind)) / 2),
    y: Math.max(0, Math.round((s.room.rows - tall(kind)) / 2)),
  })
  const nearer = (from: number): Spot => ({
    x: ball.x + (centre('ball').x - ball.x) * from,
    y: ball.y + (centre('ball').y - ball.y) * from,
  })
  s.say('catch!').move('ball', nearer(0.5), 5, 'arc').act('bat', 5, face)
  s.put('near', 'ballNear', nearer(0.5)).gone('ball').move('near', nearer(0.8), 4).act('happy', 4)
  s.put('near', 'ballClose', { x: centre('ballClose').x, y: centre('ballClose').y }).act('happy', 4)
  s.put('near', 'ballHuge', centre('ballHuge')).put('crack', 'crack', centre('crack')).act('happy', 5)
  s.say('BONK').gone('near').put('ball', 'ball', centre('ball')).act('look', 10)
  s.move('ball', { x: centre('ball').x, y: s.room.rows - 1 }, 16, 'fall').act('look', 18)
  s.gone('crack').say('your turn!', 30).act('happy', 34)
}

/** The letters of the working line fly off it. */
function shed(s: Script, word: string, from: number, to: number): void {
  const letters = [...word]
  for (let i = from; i < Math.min(to, letters.length); i++) {
    const floor = s.room.rows - 1
    s.scrap(`bit${i}`, letters[i] as string, { x: 2 + i, y: floor })
    s.move(`bit${i}`, { x: s.int(2, Math.min(60, s.room.columns - 1)), y: floor - s.int(0, 3) }, s.int(10, 18), 'arc')
  }
}
/** Up to the working line, just past the word, looking at it. */
function toLine(s: Script, word: string): void {
  s.dash({ x: clamp(word.length + 3, 0, s.edge.x), y: s.edge.y }).say('heh heh').act('look', 14, 'left')
}

/** Claws the conversation from side to side. */
function slash(s: Script, passes: number): void {
  let n = 0
  for (let pass = 0; pass < passes; pass++) {
    const to = s.far(s.int(0, s.edge.y))
    const kind = to.x > s.at.x ? 'gash' : 'gashBack'
    s.tear(to, from => {
      s.put(`cut${n}`, kind, { x: from.x + 4, y: from.y + 2 })
      n += 1
    }, 18)
  }
}
/** Puts its face right up to the glass. */
function loom(s: Script, says: string, ticks: number): Script {
  const middle = { x: Math.round(s.edge.x / 2), y: Math.round(s.edge.y / 2) }
  const at = {
    x: Math.round(s.room.columns / 2),
    y: Math.round(s.room.rows / 2),
  }
  return s.dash(middle).act('look', 6).leap(middle, 3).put('giant', 'giant', at).say(says, ticks).act('happy', ticks).gone('giant')
}

/** Every scene by the name `/cat <name>` plays it under. */
export const SCENES = {
  launcher: launch,
  ball: (s, ball) => {
    for (let hits = 0; hits < 2; hits++) {
      const { to, face } = s.beside(ball.x, 'ball', ball.y)
      s.dash(to).act('bat', 6, face)
      ball = { x: s.int(0, s.room.columns - 1), y: s.int(0, s.room.rows - 1) }
      s.move('ball', ball, 14, 'arc')
    }
    s.dash(s.beside(ball.x, 'ball', ball.y).to).act('happy', 12)
  },
  atyou: atYou,
  zoomies: s => {
    const y = s.int(0, s.edge.y)
    s.act('wiggle', 6).dash(s.far()).dash(s.far(y)).dash(s.far(y)).dash(s.far()).act('sit', 14)
  },
  hop: s => void s.act('wiggle', 6).leap(s.spot()).leap(s.spot()).leap(s.spot()).act('sit', 10),
  backflip: s => {
    s.act('wiggle', 8).leap({ x: clamp(s.at.x + (s.isOnLeft ? 12 : -12), 0, s.edge.x), y: s.at.y }, 7, 'flip')
    s.say('ta-da!').act('happy', 16)
  },
  roll: s => void s.dash(s.spot()).act('roll', 24).act('belly', 30),
  tail: s => void s.act('look', 8).say('?!').act('spin', 26).say('@_@').act('sit', 16),
  scratch: s => void s.dash(s.spot()).act('scratch', 24).act('groom', 14),
  groom: s => void s.act('groom', 30).act('blink', 12),
  yawn: s => void s.say('yaaawn').act('yawn', 20).act('stretch', 14).act('loaf', 30),
  loaf: s => void s.slide('walk', s.spot(), 1).say('purrr', 30).act('loaf', 44),
  knead: s => void s.slide('walk', s.spot(), 1).say('purr purr', 40).act('knead', 44),
  bunt: s => {
    s.dash(s.far()).say(HEART).act('bunt', 24, s.isOnLeft ? 'left' : 'right').say('mrrp').act('happy', 14)
  },
  love: s => void s.dash({ x: Math.round(s.edge.x / 2), y: s.at.y }).act('blink', 24).say('♥ ♥ ♥', 24).act('happy', 26),
  sneeze: s => {
    const way = s.isOnLeft ? 1 : -1
    s.act('sneeze', 9, way > 0 ? 'left' : 'right').say('ACHOO!')
    s.slide('skid', { x: clamp(s.at.x + way * 8, 0, s.edge.x), y: s.at.y }, 2, way > 0 ? 'left' : 'right')
    s.act('look', 14)
  },
  hairball: s => {
    s.say('hck hck').act('hairball', 24)
    s.put('hair', 'hairball', s.on('hairball', s.at.x + (s.isOnLeft ? cat.columns : -2)))
    s.act('look', 14, s.isOnLeft ? 'right' : 'left').say('not mine')
    s.dash(s.spot())
  },
  patrol: s => {
    s.leap({ x: s.at.x, y: s.edge.y }).slide('walk', s.far(s.edge.y), 1.5).act('look', 12).dash(s.far(s.edge.y))
  },
  climb: s => {
    s.dash({ x: s.edge.x, y: s.edge.y }).slide('climb', { x: s.edge.x, y: 0 }, 0.8, 'right')
    s.say('uh oh').act('climb', 14, 'right').leap({ x: s.edge.x - 6, y: s.edge.y }, 0, 'fall')
    s.say(s.pick(['meant to', 'gravity is a bug', 'nobody saw that']), 22).act('groom', 20)
  },
  peek: s => {
    const y = s.edge.y
    s.dash({ x: s.int(0, s.edge.x), y }).act('peek', 28).slide('peek', { x: s.int(0, s.edge.x), y }, 1)
    s.say('boo').act('peek', 14).leap(s.spot())
  },
  dance: s => void s.dash(s.spot()).say('♪ ♫ ♪', 40).act('dance', 48).act('happy', 10),
  moonwalk: s => {
    const isLeft = s.isOnLeft
    s.say('♪ hee hee', 30).slide('walk', s.far(), 1.4, isLeft ? 'left' : 'right').act('spin', 8).act('dance', 16)
  },
  type: s => void s.dash(s.spot()).say('tap tap tap', 30).act('type', 34).say('git push!').act('happy', 14),
  mouse: s => hunt(s, 'mouse', 'line', true),
  escape: s => hunt(s, 'mouse', 'line', false),
  frog: s => hunt(s, 'frog', 'hop', false),
  butterfly: s => hunt(s, 'butterfly', 'flutter', false),
  ladybug: s => hunt(s, 'ladybug', 'line', false),
  bird: s => {
    const x = s.middle('perched')
    const { to, face } = s.beside(x, 'perched')
    const seat = s.on('perched', x)
    s.put('bird', 'bird', { x: -5, y: 0 }).move('bird', { x: seat.x, y: seat.y }, 24, 'flutter').act('look', 24)
    s.put('bird', 'perched', seat, face === 'right').slide('stalk', { x: clamp(to.x + (face === 'right' ? -7 : 7), 0, s.edge.x), y: to.y }, 0.9)
    s.say('ek ek ek ek', 28).act('chatter', 30, face).act('wiggle', 10, face)
    s.put('bird', 'bird', seat).move('bird', { x: s.room.columns + 4, y: 0 }, 18).leap(to, 4)
    s.say('...').act('sit', 16)
  },
  flock: s => {
    s.act('look', 6)
    for (let i = 0; i < 5; i++) {
      s.put(`bird${i}`, 'bird', { x: -6 - i * 7, y: (i * 3) % Math.max(1, s.room.rows - 4) })
      s.move(`bird${i}`, { x: s.room.columns + 6, y: (i * 5) % Math.max(1, s.room.rows - 4) }, 44 + i * 4, 'flutter')
    }
    s.say('ek ek ek', 20).act('chatter', 20).dash(s.far()).leap(s.spot(), 6).leap(s.spot(), 6).act('sit', 12)
  },
  bee: s => {
    s.put('bee', 'bee', { x: s.room.columns, y: 1 }, true)
    s.move('bee', { x: s.at.x + 9, y: s.at.y }, 16, 'flutter').act('look', 16)
    s.say('!').act('reach', 12).say('OW!').act('shock', 6)
    const to = s.far()
    s.move('bee', { x: to.x + 9, y: to.y - 1 }, 40, 'flutter').dash(to)
    s.dash(s.far()).move('bee', { x: -5, y: 0 }, 14, 'flutter').act('groom', 20)
  },
  fireflies: s => {
    s.dash(s.spot())
    for (let i = 0; i < 6; i++) {
      s.put(`fly${i}`, 'firefly', { x: s.int(0, s.room.columns - 1), y: s.int(0, s.room.rows - 1) })
      s.move(`fly${i}`, { x: s.int(0, s.room.columns - 1), y: s.int(0, s.room.rows - 1) }, 70, 'flutter')
    }
    s.act('look', 20).leap(s.spot(), 6).gone('fly0').act('reach', 12).leap(s.spot(), 6).gone('fly1').act('happy', 14)
  },
  bubbles: s => {
    for (let i = 0; i < 6; i++) {
      s.put(`bub${i}`, 'bubble', { x: s.int(0, s.room.columns - 1), y: s.room.rows })
      s.move(`bub${i}`, { x: s.int(0, s.room.columns - 1), y: -2 }, 50 + i * 6, 'flutter')
    }
    s.act('look', 14).act('reach', 12).gone('bub0').say('pop!').leap(s.spot(), 6).gone('bub1').say('pop!').act('reach', 14).act('sit', 10)
  },
  leaves: s => {
    for (let i = 0; i < 7; i++) {
      s.put(`leaf${i}`, 'leaf', { x: s.int(0, s.room.columns), y: -1 - i })
      s.move(`leaf${i}`, { x: s.int(0, s.room.columns), y: s.room.rows }, 44 + i * 5, 'flutter')
    }
    s.act('look', 10).dash(s.spot()).act('reach', 10).leap(s.spot()).act('bat', 8).act('sit', 8)
  },
  fishbowl: s => {
    const x = s.middle('bowl')
    const { to, face } = s.beside(x, 'bowl')
    s.put('bowl', 'bowl', s.on('bowl', x)).dash(to).act('look', 18, face).say('dinner?')
    s.act('bat', 10, face).say('splash!').act('shock', 6, face)
    s.slide('skid', { x: clamp(to.x + (face === 'right' ? -10 : 10), 0, s.edge.x), y: to.y }, 2, face).act('groom', 20)
  },
  fishing: s => {
    const at = { x: Math.round(s.edge.x / 2), y: s.edge.y }
    s.dash(at)
    for (const way of [-1, 1]) {
      const from = clamp(at.x + 5 + way * 14, 0, s.room.columns - 3)
      s.put('fish', 'fish', { x: from, y: s.room.rows }, way > 0)
      s.move('fish', { x: clamp(at.x + 5 - way * 14, 0, s.room.columns - 3), y: s.room.rows }, 18, 'arc').act('look', 8)
      s.leap(at, 4)
    }
    s.cue({ do: 'hold', id: 'fish' }).say('got it! ♥').act('happy', 14).say('nom nom').act('eat', 18).gone('fish').act('groom', 14)
  },
  crab: s => {
    const y = s.floor
    s.put('crab', 'crab', { x: s.isOnLeft ? s.room.columns : -11, y })
    s.move('crab', { x: clamp(s.isOnLeft ? s.at.x + cat.columns : s.at.x - 11, 0, s.room.columns - 11), y }, 34).act('look', 34, s.isOnLeft ? 'right' : 'left')
    s.act('bat', 8).say('YOW!').leap(s.far(), 8, 'shock')
    s.move('crab', { x: -12, y }, 40).act('hiss', 14).act('groom', 16)
  },
  snail: s => {
    const y = s.floor
    s.put('snail', 'snail', { x: s.at.x + (s.isOnLeft ? 26 : -8), y })
    s.move('snail', { x: s.at.x + (s.isOnLeft ? 32 : -14), y }, 90)
    s.act('look', 24, s.isOnLeft ? 'right' : 'left').say('...').act('yawn', 20).say('zzz', 20).act('loaf', 36)
  },
  dog: s => {
    const isRight = s.isOnLeft
    const y = s.floor
    s.put('dog', 'dog', s.on('dog', isRight ? s.room.columns : -21)).act('look', 6)
    s.move('dog', s.on('dog', isRight ? s.at.x + cat.columns + 1 : s.at.x - 22), 12).act('look', 12, isRight ? 'right' : 'left')
    s.say('WOOF').act('shock', 6, isRight ? 'right' : 'left').say('HISSS', 20).act('hiss', 22, isRight ? 'right' : 'left')
    s.say('yelp!').move('dog', { x: isRight ? s.room.columns + 2 : -22, y: y - 6 }, 14).act('bat', 6, isRight ? 'right' : 'left')
    s.act('happy', 20)
  },
  kitten: s => {
    const way = s.isOnLeft ? 1 : -1
    const beside = (x: number): Spot => s.on('kitten', x + (way > 0 ? -11 : cat.columns))
    s.put('kit', 'kitten', beside(way > 0 ? -8 : s.room.columns)).move('kit', beside(Math.max(12, s.at.x)), 18, 'hop').act('look', 18)
    const to = { x: clamp(s.at.x + way * 26, 12, Math.max(12, s.edge.x - 12)), y: s.at.y }
    s.say('mew').move('kit', beside(to.x), 34, 'hop').slide('walk', to, 1).say(HEART).act('groom', 22).act('roll', 18)
    s.move('kit', { x: way > 0 ? s.room.columns : -12, y: s.floor - 3 }, 26, 'hop').act('happy', 20)
  },
  ghost: s => {
    const x = s.isOnLeft ? s.at.x + cat.columns + 3 : s.at.x - 12
    s.put('ghost', 'ghost', { x, y: s.room.rows }).move('ghost', { x, y: Math.max(0, s.at.y) }, 24, 'flutter')
    s.act('look', 24, s.isOnLeft ? 'right' : 'left').say('...who?').act('sit', 14).say('boo').act('shock', 10)
    s.move('ghost', { x: x + 4, y: -8 }, 24, 'flutter').dash(s.far()).act('look', 14)
  },
  laser: s => {
    s.put('dot', 'laser', { x: s.middle('laser'), y: s.floor }).act('wiggle', 8)
    for (let i = 0; i < 5; i++) {
      const dot = { x: s.int(0, s.room.columns - 1), y: s.int(cat.rows - 1, s.room.rows - 1) }
      s.move('dot', dot, 4, 'zip')
      if (i % 2 === 0) s.leap(s.beside(dot.x, 'laser', dot.y).to, 3)
      else s.dash(s.beside(dot.x, 'laser', dot.y).to)
    }
    s.gone('dot').say('where??').act('look', 20)
  },
  feather: s => {
    const x = clamp(s.middle('feather'), 2, s.edge.x)
    s.put('wand', 'feather', { x: x + 8, y: -4 })
    s.move('wand', { x: x + 8, y: Math.max(-1, s.at.y - 3) }, 14).dash({ x: Math.max(0, x - 3), y: s.at.y })
    s.act('reach', 24).move('wand', { x: x + 14, y: Math.max(-1, s.at.y - 4) }, 8, 'arc')
    s.leap({ x: clamp(x + 3, 0, s.edge.x), y: s.at.y }, 3).act('reach', 14).move('wand', { x: x + 14, y: -5 }, 12).act('sit', 14)
  },
  box: s => {
    const x = s.middle('box')
    const { to } = s.beside(x, 'box')
    s.put('box', 'box', s.on('box', x, s.floor)).dash(to).act('look', 12)
    s.leap({ x: clamp(x, 0, s.edge.x), y: s.at.y }, 5).gone('box').say(s.pick(['mine', 'if i fits, i sits', 'office with a view', 'both asleep and not working']), 26)
    s.act('boxed', 49).put('box', 'box', s.on('box', x)).leap(s.spot())
  },
  shelf: s => {
    const kind = s.pick(['cup', 'vase'] as const)
    const y = clamp(s.at.y, 1, Math.max(1, s.edge.y - 4))
    const x = clamp(s.middle('shelf'), 0, Math.max(0, s.edge.x - 8))
    const top = y + cat.rows - 1
    const things = { x: x + cat.columns - 1, y: top - tall(kind) + 1 }
    s.put('shelf', 'shelf', { x: x + 6, y: top + 1 }).put('thing', kind, things)
    s.leap({ x, y }, 5).act('look', 14, 'right').say(s.pick(['hmm', 'don\'t.', 'watch this', 'for science']), 20).act('bat', 6, 'right').act('stare', 14)
    s.move('thing', { x: things.x + 3, y: things.y }, 3).act('bat', 6, 'right')
    const down = { x: things.x + 5, y: s.room.rows - 1 }
    s.move('thing', down, 9, 'fall').act('look', 9, 'right')
    s.put('thing', 'crash', down).say(s.pick(['oops', 'gravity: confirmed', 'it was like that']), 22).act('look', 20).say('worth it').act('groom', 20)
  },
  cucumber: s => {
    const y = s.floor
    s.act('eat', 14).put('cuke', 'cucumber', { x: s.isOnLeft ? s.at.x + cat.columns + 1 : s.at.x - 8, y })
    s.act('groom', 12).say('!!!').act('look', 5, s.isOnLeft ? 'right' : 'left')
    s.leap(s.far(), Math.min(10, s.edge.y + 2), 'shock').act('hiss', 24, s.isOnLeft ? 'right' : 'left').act('groom', 10)
  },
  dinner: s => {
    const kind = s.pick(['food', 'milk'] as const)
    const x = s.middle(kind)
    const { to, face } = s.beside(x, kind)
    s.put('dish', kind, s.on(kind, x + (face === 'right' ? -1 : 1))).say('dinner!').dash(to)
    s.say(kind === 'food' ? 'nom nom nom' : 'lap lap lap', 30).act('eat', 36, face)
    s.gone('dish').act('groom', 20).say('*burp*').act('happy', 12)
  },
  post: s => {
    const x = s.middle('post')
    const { to, face } = s.beside(x, 'post')
    const near = { x: clamp(to.x + (face === 'right' ? 3 : -3), 0, s.edge.x), y: to.y }
    s.put('post', 'post', s.on('post', x)).dash(near).say('skrrt skrrt', 24).act('scratch', 30, face).act('happy', 14)
  },
  roomba: s => {
    const y = Math.max(0, s.edge.y - 1)
    const isLeft = s.isOnLeft
    const from = isLeft ? 1 : s.edge.x - 1
    const to = isLeft ? s.edge.x - 1 : 1
    const under = s.room.rows - 1
    s.put('bot', 'roomba', { x: isLeft ? -12 : s.room.columns, y: under }).move('bot', { x: from + 4, y: under }, 14).act('look', 14)
    s.leap({ x: from, y }, 5).say('vrrrrrr', 50)
    s.move('bot', { x: to + 4, y: under }, Math.max(1, Math.ceil(Math.abs(to - from) / 0.8)))
    s.slide('loaf', { x: to, y }, 0.8).leap(s.spot()).act('sit', 10)
  },
  skateboard: s => {
    const y = Math.max(0, s.edge.y - 1)
    const isLeft = s.isOnLeft
    const from = isLeft ? 0 : s.edge.x
    const to = isLeft ? s.edge.x : 0
    const under = s.room.rows - 1
    s.put('deck', 'board', { x: from + 5, y: under }).leap({ x: from, y }, 5).say('wheee', 24)
    s.move('deck', { x: to + 5, y: under }, Math.max(1, Math.ceil(Math.abs(to - from) / 3))).slide('sit', { x: to, y }, 3)
    s.leap({ x: to, y: Math.max(0, y - 1) }, 6, 'flip').say('radical').act('happy', 16)
  },
  balloon: s => {
    const y = s.edge.y
    const x = clamp(s.at.x, 0, Math.max(0, s.edge.x - 14))
    s.dash({ x, y }).put('bal', 'balloon', { x: x + 7, y: y - 4 }).act('reach', 10)
    const top = { x: x + 8, y: Math.min(3, y) }
    const ticks = Math.max(1, Math.ceil(Math.max(8, (y - top.y) * 2) / 0.8))
    s.say('ooooh', 20).move('bal', { x: top.x + 7, y: top.y - 4 }, ticks).slide('float', top, 0.8).act('float', 18)
    s.put('bal', 'pop', { x: top.x + 7, y: top.y - 3 }).say('POP').act('shock', 4)
    s.gone('bal').leap({ x: top.x, y }, 0, 'fall').act('sit', 14)
  },
  ufo: s => {
    const y = s.edge.y
    const x = clamp(s.at.x, 0, s.edge.x)
    s.dash({ x, y }).put('ufo', 'ufo', { x: s.room.columns, y: 0 }).move('ufo', { x: x + 5, y: 0 }, 24, 'zip').act('look', 26)
    s.put('beam', 'beam', { x: x + 6, y: 3 }).say('?!').act('shock', 8)
    s.slide('float', { x, y: Math.min(3, y) }, 0.6).act('float', 10)
    s.say('beep boop').act('float', 14).slide('float', { x, y }, 1)
    s.gone('beam').move('ufo', { x: -12, y: -4 }, 14, 'zip').say('...').act('look', 24)
  },
  sunbathe: s => {
    const to = s.spot()
    s.put('sun', 'sun', { x: clamp(to.x + 24, 0, s.room.columns - 8), y: Math.max(0, to.y - 2) }).slide('walk', to, 1.3)
    s.act('stretch', 12).say('ahhh', 24).act('belly', 60)
  },
  rain: s => {
    const y = Math.max(0, s.at.y - 5)
    s.put('cloud', 'cloud', { x: s.isOnLeft ? -11 : s.room.columns, y }).move('cloud', { x: s.at.x + 6, y }, 16).act('look', 16)
    s.say('hey!').act('shock', 8)
    const to = s.far()
    s.move('cloud', { x: to.x + 6, y }, 44).dash(to).act('hiss', 14)
    s.move('cloud', { x: s.isOnLeft ? -12 : s.room.columns + 1, y }, 18).act('groom', 26)
  },
  menace: (s, _ball, word) => {
    toLine(s, word)
    s.wreck(1).act('rip', 8, 'left')
    shed(s, word, 0, 5)
    s.wreck(2).act('rip', 8, 'left')
    shed(s, word, 5, 20)
    s.wreck(3).say('MRROWR').act('rip', 10, 'left')
    slash(s, 3)
    loom(s, 'MEOW.', 26)
    s.wreck(6).say('you work for me now', 30).act('happy', 32)
    s.wreck(0).say(s.pick(['wasn\'t me', 'a dog did this', 'it was like that'])).dash(s.far()).act('groom', 14)
  },
  rampage: s => {
    s.say('RAAAA').act('wiggle', 8).wreck(1)
    slash(s, 6)
    s.say('my work here is done', 30).act('happy', 32)
  },
  pawprints: s => {
    s.say('found ink', 16).act('look', 14)
    let n = 0
    for (let pass = 0; pass < 5; pass++) {
      s.tear(s.far(s.int(0, s.edge.y)), from => {
        s.put(`paw${n}`, 'paw', { x: from.x + 8, y: from.y + (n % 2) + 5 })
        n += 1
      }, 7)
    }
    s.say('art.').act('happy', 24).act('groom', 14)
  },
  spill: s => {
    const y = clamp(s.at.y, 0, Math.max(0, s.edge.y - 3))
    const x = clamp(s.middle('mug'), cat.columns, Math.max(cat.columns, s.edge.x - 10))
    const top = y + cat.rows - 1
    s.put('mug', 'mug', { x, y: top - 1 }).dash({ x: x - cat.columns, y }).say('your coffee?').act('look', 16, 'right')
    s.act('blink', 12, 'right').say('was.').move('mug', { x: x + 6, y: top }, 5, 'arc').act('bat', 6, 'right').gone('mug')
    for (let size = 1; size <= 9; size++) {
      for (let row = 0; row < Math.min(6, Math.ceil(size / 1.5)); row++) {
        const width = Math.max(2, size * 7 - Math.abs(row - 1) * 6)
        s.mark(`wet${row}`, 'coffee', '~'.repeat(width), { x: x + 4 - row * 2, y: top + row - 1 })
      }
      s.act('look', 3, 'right')
    }
    s.say('oops', 20).act('happy', 26, 'right').say('lap lap').act('eat', 24, 'right')
  },
  hole: s => {
    const to = s.spot()
    s.dash(to).say('nom nom nom').act('scratch', 12).act('eat', 14)
    s.put('hole', 'hole', { x: to.x - 1, y: to.y }).say('CRUNCH').act('happy', 10)
    s.act('peek', 21).say('there was text here', 24).act('peek', 28).leap(s.spot()).say('bad word. ate it.', 24).act('groom', 26)
  },
  keyboard: s => {
    const keys = ['jjjjjjjjjjj', 'asdf;lkj;;;;', 'mmmmmrrrpppp', 'fffffffffffff', 'meow meow meow', ']]]]]]]]]]]', '=^.^=   =^.^=', 'hhhhhhhhhhhhhhhh', 'zzzzxxxxx', '7777777777']
    s.dash(s.spot()).say('i help').act('type', 12)
    for (let i = 0; i < 22; i++) {
      s.mark(`key${i}`, 'spam', ` ${s.pick(keys)} `, { x: s.int(0, s.room.columns - 10), y: s.int(0, s.room.rows - 1) }).act('type', 3)
    }
    s.wreck(7).say('fixed your code', 30).act('happy', 34).wreck(0)
  },
  gang: s => {
    s.say('BOYS!').act('happy', 12)
    let n = 0
    for (let i = 0; i < 5; i++) {
      const y = s.int(1, Math.max(1, s.room.rows - 2))
      s.put(`kid${i}`, 'kitten', { x: i % 2 === 0 ? -12 - i * 6 : s.room.columns + i * 5, y }, i % 2 === 1)
      s.move(`kid${i}`, { x: i % 2 === 0 ? s.room.columns + 4 : -13, y: s.int(1, Math.max(1, s.room.rows - 2)) }, 60 + i * 6, 'hop')
    }
    s.wreck(2)
    for (let pass = 0; pass < 4; pass++) {
      s.tear(s.far(s.int(0, s.edge.y)), from => {
        s.put(`g${n}`, n % 3 === 0 ? 'gash' : 'paw', { x: from.x + 5, y: from.y + 4 })
        n += 1
      }, 11)
    }
    s.say('good work, team', 24).act('happy', 28)
  },
  giant: s => void loom(s, s.pick(['PAY ATTENTION TO ME', 'I SEE YOUR UNSAVED FILES', 'BLINK IF YOU LOVE ME', 'IS IT DINNER YET']), 50).say('ok bye').dash(s.spot()),
  lies: (s, _ball, word) => {
    toLine(s, word)
    for (const [stage, says] of [[6, 'hehe'], [8, 'yes.'], [9, 'true'], [10, 'so true']] as const) {
      s.act('type', 6, 'left').wreck(stage).say(says, 14).act('happy', 18, 'left')
    }
    s.wreck(0).act('look', 10).dash(s.far())
  },
  thief: (s, _ball, word) => {
    toLine(s, word)
    s.scrap('loot', word, { x: 2, y: s.room.rows - 1 }).wreck(4).cue({ do: 'hold', id: 'loot' }).say('mine!').act('bat', 6, 'left')
    s.dash({ x: s.edge.x - Math.min(word.length, s.edge.x), y: s.int(0, s.edge.y) }).dash({ x: Math.min(word.length, s.edge.x), y: s.int(0, s.edge.y) })
    s.dash(s.spot()).cue({ do: 'drop', id: 'loot' }).act('loaf', 24).say('fine.').act('blink', 10)
    s.move('loot', { x: 2, y: s.room.rows - 1 }, 12, 'arc').act('bat', 12).gone('loot').wreck(0).act('sit', 10)
  },
  sitonit: (s, _ball, word) => {
    toLine(s, word)
    s.leap({ x: 0, y: s.edge.y }, 3).say('can\'t see it?', 24).act('loaf', 36, 'right').say('purrr', 24).act('belly', 26, 'right')
    s.say('sad').act('yawn', 16).dash(s.spot())
  },
  chew: (s, _ball, word) => {
    toLine(s, word)
    s.wreck(1).say('nom').act('eat', 12, 'left').wreck(5).say('nom nom').act('eat', 14, 'left').wreck(4).say('*burp*').act('happy', 18, 'left')
    s.say('hck hck').act('hairball', 16, 'left')
    s.scrap('loot', word, { x: Math.min(s.at.x, s.room.columns - 1), y: s.room.rows - 2 })
    s.move('loot', { x: 2, y: s.room.rows - 1 }, 8, 'arc').act('hairball', 8, 'left').gone('loot').wreck(0).act('look', 14)
  },
  ...CONSCIENCE,
  ...WITS,
} as const satisfies Record<string, Scene>

/** Those that make a mess of the screen or the working line: every other scene is one of these. */
export const MENACES = [
  'rampage', 'thief', 'keyboard', 'giant', 'menace', 'spill', 'lies', 'chew',
  'pawprints', 'gang', 'hole', 'sitonit',
] as const
export const isConscience = (name: string): boolean => Object.hasOwn(CONSCIENCE, name)
/** Those that wait to be asked for, or for their moment. */
const APART = ['launcher', 'greet', 'beg', 'freed', 'scolded', 'unleashed']
export const isMenace = (name: string): boolean => (MENACES as readonly string[]).includes(name)

/** What it does when the cursor comes near. */
export const TEASES: Record<string, (s: Script, cursor: Spot) => void> = {
  pounce: (s, cursor) => {
    const to = { x: clamp(Math.round(cursor.x) - 11, 0, s.edge.x), y: clamp(Math.round(cursor.y) - 4, 0, s.edge.y) }
    s.say('!').after('watch', 'wiggle', 12).leap(to, 4).say('got you!').after('chase', 'bat', 20).act('happy', 10)
  },
  chase: s => void s.say('!').after('watch', 'look', 6).after('chase', 'run', 60).say('come back!').act('sit', 12),
  hang: s => {
    s.say('ooh').after('watch', 'look', 6).after('hang', 'hang', 24).say('wheee', 20).after('hang', 'hang', 40)
    s.say('*slips*').leap({ x: s.at.x, y: s.edge.y }, 0, 'fall').act('groom', 12)
  },
  watch: s => void s.say('?').after('watch', 'look', 30).say(s.pick(['i see you', 'is that a mouse? a MOUSE?', 'you type with that hand?']), 24).after('watch', 'blink', 24),
  scare: (s, cursor) => {
    s.say('!!!').act('shock', 6, cursor.x < s.at.x + cat.columns / 2 ? 'left' : 'right')
    s.leap({ x: cursor.x < s.edge.x / 2 ? s.edge.x : 0, y: s.at.y }, 5, 'shock')
    s.say('hisss').after('watch', 'hiss', 22)
  },
  rub: s => void s.say(HEART).after('chase', 'bunt', 40).say('pet me').after('watch', 'happy', 24),
}
/** When you click on it: `fuss` counts the clicks in a row, and it has a limit, as they all do. */
export function petted(s: Script, fuss: number, isGrounded: boolean): void {
  if (isGrounded) {
    s.talk('wait. am i forgiven?', 'cheat').say(HEART).act('happy', 16).talk('i learned nothing', 'smug')
    return
  }
  if (fuss >= 5) {
    s.talk('...enough.', 'stare').say('*CHOMP*').act('rip', 14)
    s.talk(['you know what you did', 'i said ENOUGH.', 'the first four were fine'], 'hiss').act('groom', 20)
    return
  }
  if (fuss === 4) {
    s.say('careful', 24).act('smug', 26)
    return
  }
  s.say(s.pick(['♥ purrrr ♥', '♥ purrrr. left a bit.', '♥ purrrr. acceptable.', '♥ purrrr. you may continue.']), 34)
  s.act('knead', 18).act('belly', 26).say('more').act('happy', 14)
}
/** What it mumbles in its sleep. */
export const DREAMS = [
  '...five more minutes', '...so many mice', '...it was the dog', '...no, YOU rebase it', '...rm -rf dogs',
  '...tuna overflow', '...i am the main branch', '...zz... LGTM... zz', '...who moved my box',
] as const

export type SceneName = keyof typeof SCENES
export const NAMES = Object.keys(SCENES) as SceneName[]
export const isScene = (name: string): name is SceneName => Object.hasOwn(SCENES, name)
/** What fills the turn between ball games, menaces and second thoughts aside. */
export const PLAYS = NAMES.filter(name => !isMenace(name) && !isConscience(name) && !APART.includes(name))
export const REGRETS = Object.keys(CONSCIENCE)
