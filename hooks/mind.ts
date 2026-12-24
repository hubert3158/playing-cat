import { tall, wide } from './cast'
import type { Kind } from './cast'
import { cat } from './look'
import { clamp } from './script'
import type { Facts, Script, Spot } from './script'

type Scene = (s: Script, ball: Spot, word: string) => void

const many = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`
/** Where a card of these lines stands beside the cat, whole. */
function beside(s: Script, lines: readonly string[], up = 0): { at: Spot; face: 'left' | 'right' } {
  const width = Math.max(...lines.map(line => [...line].length)) + 2
  const face = s.at.x + cat.columns + width < s.room.columns || s.at.x < width ? 'right' : 'left'
  return {
    face,
    at: {
      x: clamp(face === 'right' ? s.at.x + cat.columns : s.at.x - width - 1, 0, s.room.columns - width),
      y: clamp(s.floor - lines.length + 1 - up, 0, s.room.rows - lines.length),
    },
  }
}
const middle = (s: Script): Spot => ({ x: Math.round(s.edge.x / 2), y: s.edge.y })

/** After it has been a menace. A real cat feels no guilt; this one has heard of it. */
export const CONSCIENCE = {
  timeout: s => {
    s.act('stare', 12).talk(['wait. was that bad?', '...i went too far', 'that was a lot. even for me.'], 'sorry')
    s.talk(['i\'m putting myself in timeout', 'timeout. i know the way.'], 'sorry')
    const isLeft = s.isOnLeft
    const corner = { x: isLeft ? 0 : s.edge.x, y: s.edge.y }
    s.slide('walk', corner, 1.2)
    const face = isLeft ? 'left' : 'right'
    const at = { x: isLeft ? cat.columns : Math.max(0, s.edge.x - 15), y: Math.max(0, s.floor - 2) }
    const clock = (left: string): Script => s.card('sign', 'sign', ['TIMEOUT', left.padStart(7)], at)
    clock('0:30').act('away', 12, face)
    clock('0:29').say('...', 11).act('away', 12, face)
    clock('0:28').talk(['are they looking?', 'how long was that? an hour?', 'i have changed as a cat'], 'cheat', face)
    clock('0:27').act('away', 16, face)
    clock('0:26').talk(['this wall gets me', 'i\'d do well in prison', 'tell my box i love it'], 'away', face)
    // It moves the clock on itself.
    s.act('cheat', 8, face)
    clock('0:14').act('bat', 4, isLeft ? 'right' : 'left')
    clock('0:03').act('bat', 4, isLeft ? 'right' : 'left')
    clock('0:00').talk(['oh look. time served.', 'wow. thirty seconds already.'], 'smug', face)
    s.gone('sign').talk(['i\'m a new cat', 'rehabilitated. mostly.', 'zero regrets. i mean many.'], 'happy').dash(s.spot())
  },
  sorry: s => {
    const notes = [
      ['sorry about the mess.', 'it was the dog.', '      - cat'],
      ['i am sorry you', 'saw that.', '      - cat'],
      ['IOU: 1 (one)', 'working line', '      - cat'],
      ['dear human,', 'mistakes were made.', 'by paws. unknown.', '      - cat'],
      ['sorry i did it', '(sorry i got caught)', '      - cat'],
    ] as const
    s.talk(['i wrote you something', 'my lawyer said to write this'], 'sorry')
    s.act('type', 26)
    const lines = s.pick(notes)
    const { at, face } = beside(s, lines)
    s.card('note', 'note', lines, at).act('look', 40, face)
    s.talk(['do you accept', 'i drew a heart. it fell off.', 'please read it out loud'], 'sorry', face).act('blink', 20, face)
  },
  cleanup: s => {
    s.talk(['ok. i\'ll clean up.', 'nobody panic. i have a broom.'], 'sorry')
    const y = s.edge.y
    const isLeft = s.isOnLeft
    const from = { x: isLeft ? 0 : s.edge.x, y }
    s.dash(from)
    const crumbs = 7
    for (let i = 0; i < crumbs; i++) {
      s.put(`crumb${i}`, 'crumb', { x: s.int(cat.columns, Math.max(cat.columns, s.room.columns - cat.columns)), y: s.room.rows - 1 })
    }
    const to = { x: isLeft ? s.edge.x : 0, y }
    const pile = clamp(isLeft ? to.x - 4 : cat.columns + 4, 0, s.room.columns - 1)
    const ticks = Math.max(1, Math.ceil(Math.abs(to.x - from.x) / 1.6))
    for (let i = 0; i < crumbs; i++) s.move(`crumb${i}`, { x: pile + i - 3, y: s.room.rows - 1 }, ticks)
    s.cue({ do: 'put', id: 'broom', kind: 'broom', at: from }).cue({ do: 'hold', id: 'broom' }).say('sweep sweep', 30).slide('walk', to, 1.6)
    s.gone('broom').talk(['spotless. now...', 'so clean. so tempting.'], 'smug')
    for (let i = 0; i < crumbs; i++) s.move(`crumb${i}`, { x: s.int(0, s.room.columns - 1), y: s.int(0, s.room.rows - 1) }, 10, 'arc')
    s.act('bat', 10, isLeft ? 'left' : 'right').talk(['...muscle memory', 'i can explain', 'and that\'s why we can\'t'], 'stare')
  },
  trial: s => {
    s.slide('walk', middle(s), 1.6)
    s.wear('wig').talk('order! ORDER!', 'stare', 'left').say('BANG BANG').act('bat', 10, 'left')
    s.talk('how does the cat plead?', 'stare', 'left')
    s.wear().talk(['not guilty, your honour', 'guilty of being adorable', 'define "destroyed"'], 'sorry', 'right')
    s.wear('wig').talk(['objection. i saw you.', 'you are under oath, cat'], 'smug', 'left')
    s.wear().talk(['you ARE me', 'whose side are you on'], 'shock', 'right')
    s.wear('wig').talk('...good point. case dismissed!', 'stare', 'left').say('BANG').act('bat', 6, 'left')
    s.wear().talk('justice is beautiful', 'happy')
  },
  angel: s => {
    s.slide('walk', { x: Math.round(s.edge.x / 2), y: s.edge.y }, 1.6)
    const y = Math.max(1, s.at.y - 2)
    const [left, right] = [Math.max(0, s.at.x - 8), Math.min(s.room.columns - 9, s.at.x + cat.columns)]
    const says = (id: string, text: string, isLeft: boolean): Script => {
      const width = text.length + 2
      return s.card(id, 'sign', [text], { x: clamp(isLeft ? left - 2 : right - 2, 0, s.room.columns - width), y: Math.max(0, y - 1) })
    }
    s.put('good', 'angel', { x: left, y }).act('look', 12, 'left')
    says('line', s.pick(['say sorry', 'be nice', 'use your words']), true).act('look', 26, 'left')
    s.gone('line').put('bad', 'devil', { x: right, y }).act('look', 12, 'right')
    says('line', s.pick(['do it again', 'there\'s a cup over there', 'they love it']), false).act('look', 28, 'right')
    s.gone('line').act('think', 28)
    s.talk(['i\'ve decided', 'you both make good points'], 'smug')
    if (s.random() < 0.5) {
      s.gone('bad').talk('sorry, human', 'sorry', 'left')
      says('line', 'proud of you', true).act('happy', 24, 'left').gone('line', 'good')
    } else {
      s.say('*boop*').act('bat', 8, 'left').move('good', { x: -12, y: 0 }, 10, 'arc').act('look', 10, 'left')
      says('line', 'attaboy', false).act('smug', 24, 'right').gone('line', 'bad', 'good')
    }
  },
  innocent: s => {
    s.wear('halo').talk(['what mess?', 'i was here the whole time', 'i just got here'], 'stare')
    s.say('♪ ~ ♫', 30).slide('walk', { x: s.isOnLeft ? Math.round(s.edge.x * 0.7) : Math.round(s.edge.x * 0.3), y: s.at.y }, 1.1)
    s.act('blink', 18).wear().mark('halo', 'crumb', '=====', { x: s.at.x + 9, y: Math.max(0, s.at.y - 1) })
    s.move('halo', { x: s.at.x + 4, y: s.room.rows - 1 }, 14, 'arc').act('look', 16)
    s.talk(['that\'s not mine', 'it\'s a rental'], 'stare').dash(s.spot())
  },
  therapy: s => {
    s.slide('walk', middle(s), 1.6)
    s.say('it started when i was a kitten', 38).act('belly', 40)
    s.say(s.pick(['the red dot was never real', 'she closed the door. i was IN.', 'they named a dog first']), 38).act('belly', 40)
    s.say(s.pick(['and how does that make me feel', 'so when i break things...']), 34).act('belly', 36)
    s.talk(['hungry. it makes me hungry.', 'that\'ll be 200 treats', 'wow. we got somewhere today.'], 'blink')
  },
  jar: s => {
    const total = s.facts.crimes
    const kind = 'jar'
    const x = s.middle(kind)
    const { to, face } = s.beside(x, kind)
    s.put('jar', kind, s.on(kind, x)).dash(to)
    s.talk('one coin per crime', 'sorry', face)
    for (let i = 0; i < 3; i++) {
      s.put('coin', 'laser', { x: x + 3, y: Math.max(0, s.floor - 9) }).move('coin', { x: x + 3, y: s.floor - 4 }, 8, 'fall').say('clink', 8).act('bat', 9, face)
    }
    s.gone('coin').talk(total > 3 ? `${many(total, 'crime')}. i can buy a boat.` : 'at this rate: a boat', 'think', face)
    s.talk(['crime literally pays', 'so it\'s an investment'], 'smug', face)
  },
  lines: s => {
    const [promise, truth] = s.pick([
      ['i will not claw the code', 'i will claw the code'],
      ['i will not eat the words', 'the words were delicious'],
      ['i will respect the prompt', 'what is a prompt'],
    ] as const)
    s.slide('walk', { x: 0, y: s.edge.y }, 2)
    const at = { x: Math.min(cat.columns, Math.max(0, s.room.columns - promise.length - 2)), y: Math.max(0, s.floor - 6) }
    const written: string[] = []
    s.talk('teacher said write it 100 times', 'sorry', 'right')
    for (let i = 0; i < 4; i++) {
      written.push(`${i + 1}. ${promise}`)
      s.card('board', 'slate', written, at).act('bat', 11, 'right')
    }
    s.act('cheat', 14, 'left')
    written.push(`5. ${truth}`)
    s.card('board', 'slate', written, at).act('bat', 12, 'right').talk(['basically 100', 'typo. leaving it.'], 'smug', 'right').act('look', 14, 'right')
  },
  excuses: s => {
    s.talk('in my defence:', 'sorry')
    s.talk([
      'your honour, i am 9 pixels tall', 'the text was looking at me', 'nobody labelled it "important"',
      'it was a load test', 'i was refactoring', 'technically, gravity did it',
    ], 'think')
    s.talk(['also i\'d do it again', 'i rest my case. and myself.', 'any questions? no? great.'], 'smug').act('loaf', 26)
  },
  report: s => {
    const lines = ['INCIDENT REPORT', 'suspect:   a cat (?)', 'witness:   me', 'motive:    vibes', 'verdict:   too cute']
    s.wear('glasses').talk('filing this properly', 'type')
    const { at, face } = beside(s, lines, 1)
    for (let i = 1; i <= lines.length; i++) s.card('form', 'note', [...lines.slice(0, i), ...lines.slice(i).map(() => '')].map(line => line.padEnd(21)), at).act('type', 11, face)
    s.talk(['blameless post-mortem', 'action items: none', 'root cause: cat'], 'smug', face).act('look', 14, face).wear()
  },
  changed: s => {
    s.wear('halo').talk(['i\'ve changed', 'that was the old me'], 'happy').act('blink', 18)
    const kind = 'cup'
    const { to, face } = s.beside(s.middle(kind), kind)
    const at = s.on(kind, face === 'right' ? to.x + cat.columns : to.x - wide(kind))
    s.put('cup', kind, at).act('look', 10, face).slide('walk', to, 1.2).act('stare', 22, face)
    s.talk(['be strong', 'don\'t. don\'t. don\'t.'], 'stare', face)
    s.wear().say('*tap*').act('bat', 5, face)
    s.put('cup', 'crash', { x: at.x + (face === 'right' ? 3 : -2), y: s.floor }).talk(['four seconds. new record.', 'personal growth is a journey'], 'smug', face)
  },
  bribe: s => {
    s.dash(s.far(s.edge.y))
    s.put('gift', 'mouse', s.on('mouse', s.at.x)).cue({ do: 'hold', id: 'gift' }).say('mrrf mrrf', 24)
    const isLeft = middle(s).x < s.at.x
    s.slide('walk', middle(s), 1.3)
    s.cue({ do: 'drop', id: 'gift' }).move('gift', { x: isLeft ? s.at.x - wide('mouse') : s.at.x + cat.columns, y: s.floor - 2 }, 4, 'fall').talk(['for you. we\'re even now.', 'please accept this mouse'], 'sorry')
    s.act('blink', 12).say('squeak?').act('shock', 8).move('gift', { x: s.room.columns + 2, y: s.floor - 2 }, 16).act('look', 16, 'right')
    s.talk(['it was a rental', 'the thought counts'], 'stare')
  },
} as const satisfies Record<string, Scene>

/** Things it says about the clock and the turn, those that hold. */
function remarks({ hour, day, minutes, crimes, throws, pets }: Facts): string[] {
  return [
    ...(hour < 5 ? ['it\'s late. i\'m nocturnal. you?', 'nothing good merges at this hour'] : []),
    ...(hour >= 5 && hour < 9 ? ['up early. suspicious.', 'breakfast first. mine.'] : []),
    ...(hour >= 12 && hour < 14 ? ['lunch? i\'ll guard the keyboard'] : []),
    ...(hour >= 18 ? ['go home. leave me the laptop.', 'the sun left. take the hint.'] : []),
    ...(day === 5 ? ['it\'s friday. don\'t deploy.'] : []),
    ...(day === 1 ? ['monday. i hate it too.'] : []),
    ...(day === 0 || day === 6 ? ['it\'s the weekend. blink twice.'] : []),
    ...(minutes >= 2 ? [`${many(minutes, 'minute')}. i napped faster.`, 'should i push it? i can push it'] : []),
    ...(minutes >= 8 ? ['is Claude ok in there'] : []),
    ...(crimes >= 20 ? [`${crimes} crimes. zero convictions.`] : []),
    ...(throws >= 10 ? [`${throws} throws. who's training who?`] : []),
    ...(pets >= 10 ? [`petted ${pets} times. keep going.`] : []),
  ]
}

/** It knows what it is, more or less. */
export const WITS = {
  awake: s => {
    s.act('sit', 10).talk(['wait.', 'hang on.'], 'stare')
    s.talk(['am i in a terminal?', 'why is everything rectangles'], 'look').slide('walk', s.far(), 1.6)
    s.say('*bonk*').act('bunt', 14, s.isOnLeft ? 'left' : 'right')
    s.talk(['i\'m made of ▀ and ▄', 'i can see the escape codes', 'the edge of the world. 1 column.'], 'shock')
    s.act('stare', 20).talk(['...anyway', '...is there tuna in here', 'cool. nap?'], 'groom')
  },
  mirror: s => {
    s.slide('walk', { x: clamp(Math.round(s.edge.x / 2) - 14, 0, s.edge.x), y: s.edge.y }, 1.6)
    const x = Math.min(s.edge.x, s.at.x + cat.columns + 2)
    s.put('twin', 'twin', { x, y: s.at.y }).mark('glass', 'cup', Array(8).fill('|').join('\n'), { x: x - 2, y: s.at.y })
    s.act('look', 16, 'right').talk('who is THAT', 'shock', 'right').say('hisss').act('hiss', 18, 'right')
    s.act('wave', 14, 'right').talk(['oh. it\'s me.', 'he copies me. rude.'], 'look', 'right')
    s.talk(['i\'m gorgeous', 'call me.', 'finally, someone on my level'], 'happy', 'right')
  },
  nothing: s => {
    s.slide('walk', s.spot(), 1.2).act('stare', 30)
    s.talk(['don\'t turn around', 'do you see it too', 'it\'s behind the scrollbar'], 'stare').act('stare', 24)
    s.talk(['it says hi', 'it\'s gone now. probably.', 'just kidding. or am i.'], 'smug')
  },
  review: s => {
    s.wear('glasses').slide('walk', s.spot(), 1.3).say('hmm', 14).act('look', 16).say('hmmmm', 14).act('think', 28)
    s.talk(['did you test this?', 'i have one (1) nit: more fish', 'bold choice. bold.', 'who wrote this? git blame dog'], 'look')
    const lines = ['+------------------+', '|  LGTM   - a cat  |', '+------------------+']
    s.leap({ x: s.at.x, y: s.at.y }, 3, 'happy').card('stamp', 'stamp', lines, {
      x: clamp(s.at.x, 0, s.room.columns - 22), y: clamp(s.at.y - 5, 0, s.room.rows - 3),
    })
    s.say('*STAMP*', 10).act('bat', 10).talk(['didn\'t read it', 'ship it', 'approved. pay me.'], 'smug').wear()
  },
  duck: s => {
    const kind: Kind = 'duck'
    const x = s.middle(kind)
    const { to, face } = s.beside(x, kind)
    const quack = (text: string): Script => s.card('says', 'sign', [text], {
      x: clamp(x, 0, s.room.columns - text.length - 2), y: Math.max(0, s.floor - tall(kind)),
    })
    s.put('duck', kind, s.on(kind, x), face === 'right').dash(to).act('look', 12, face)
    s.talk('explain the bug to me', 'think', face)
    quack('quack.').act('look', 20, face).gone('says').talk(['go on.', 'and then what'], 'think', face)
    quack('quack quack.').act('look', 22, face).gone('says')
    s.talk(['he\'s right, you know', 'he says it\'s DNS', 'he wants a raise'], 'stare', face).act('happy', 14, face)
  },
  standup: s => {
    s.slide('walk', middle(s), 1.5).talk('ok team. standup.', 'stare')
    s.talk('yesterday: nap', 'sit').talk(['today: also nap', 'today: crimes, then nap'], 'sit')
    s.talk(['blockers: the vacuum', 'blockers: monday', 'blockers: closed doors'], 'sorry').talk('great meeting', 'happy')
  },
  clock: s => {
    s.act('look', 12)
    s.talk(remarks(s.facts).length > 0 ? s.pick(remarks(s.facts)) : s.pick(['is it dinner', 'time is a flat box']), 'stare')
    s.act('yawn', 20).act('loaf', 24)
  },
  plan: s => {
    const lines = s.pick([
      ['THE PLAN', '1. nap', '2. take over the world', '3. nap'],
      ['TODO', '[x] be adorable', '[ ] pay rent', '[x] ignore rent'],
      ['ROADMAP', 'Q1  nap', 'Q2  bigger nap', 'Q3  tuna'],
    ] as const)
    s.slide('walk', { x: 0, y: s.edge.y }, 2).talk('gather round', 'wave', 'right')
    const at = { x: Math.min(cat.columns, Math.max(0, s.room.columns - 26)), y: Math.max(0, s.floor - 5) }
    for (let i = 1; i <= lines.length; i++) s.card('board', 'slate', lines.slice(0, i), at).act('bat', 13, 'right')
    s.talk(['any questions', 'this stays between us', 'phase 2 needs thumbs'], 'smug', 'right').act('look', 16, 'right')
  },
  onbreak: s => {
    const lines = ['ON BREAK', 'back: eventually']
    s.slide('walk', s.spot(), 1.2)
    const { at, face } = beside(s, lines)
    s.card('sign', 'sign', lines, at).talk(['union rules', 'i work 4 minutes a day'], 'smug', face).act('loaf', 50, face)
  },
  fact: s => {
    s.wear('glasses').talk('cat fact:', 'wave')
    s.talk([
      'we sleep 16 hours. it\'s called focus', 'a group of cats is a deadlock', 'we always land on your keyboard',
      'we hear you. we just don\'t care', 'purring is a background process', 'boxes are strongly typed',
      'we knock things off to test gravity', 'one of nine lives is on standby',
    ], 'stare')
    s.talk(['you\'re welcome', 'source: me'], 'smug').wear()
  },
  glitch: s => {
    const y = s.edge.y
    for (let i = 0; i < 2; i++) {
      s.leap({ x: 0, y }, 0, 'wiggle').slide('walk', { x: Math.round(s.edge.x / 2), y }, 1.7).say('mrow').act('look', 10, 'right')
    }
    s.talk(['déjà vu', 'they changed something'], 'shock').act('stare', 14).talk('probably the cache', 'groom')
  },
  promoted: s => {
    s.wear('hat').slide('walk', middle(s), 1.4).talk(['i\'m the engineer now', 'they promoted me. it was me.'], 'happy')
    s.act('type', 30).talk(['fixed it. what was "prod"?', 'it compiles. i sat on it.', 'who needs tests. i have nine lives'], 'type')
    s.act('stare', 14).wear().talk(['i quit', 'back to cat'], 'groom')
  },
  party: s => {
    s.wear('cone').say('♪ ♫ ♪', 30).act('dance', 34)
    s.talk(['it\'s my birthday. again.', 'happy third birthday this week'], 'happy').act('dance', 20).wear()
  },
  loading: s => {
    const at = { x: clamp(s.at.x, 0, s.room.columns - 28), y: Math.max(0, s.at.y - 2) }
    for (const [i, says] of ['charm', 'claws', 'attitude', 'more attitude', 'remorse'].entries()) {
      const bar = `${'█'.repeat(i * 2 + 1)}${'░'.repeat(9 - i * 2)}`
      s.card('bar', 'sign', [`${bar} ${says}`.padEnd(26)], at).act(i === 4 ? 'stare' : 'spin', 14)
    }
    s.card('bar', 'sign', ['remorse: not found'.padEnd(26)], at).act('smug', 26).gone('bar').act('happy', 12)
  },
  greet: s => {
    const { visits, hoursAway, crimes } = s.facts
    const days = Math.floor(hoursAway / 24)
    s.slide('walk', middle(s), 1.6)
    if (visits <= 1) s.talk('hi. i live here now.', 'wave').talk('that was all. carry on.', 'smug')
    else if (days >= 2) s.talk(`${days} days. i counted.`, 'stare').talk('i\'m not mad. i\'m a cat.', 'groom').act('bunt', 20)
    else {
      s.talk(['oh. you\'re back.', 'took you long enough', 'i kept your seat warm'], 'wave')
      if (crimes > 0) s.talk([`record so far: ${many(crimes, 'crime')}`, 'don\'t check the other window'], 'smug')
    }
  },
  /** From its pane at the side: may it come out? Nicely, and never twice the same way in a row. */
  beg: s => {
    if (!s.isPenned) {
      s.talk('i\'m already out!', 'happy').talk(['so... snack?', 'what else can i ask for'], 'think')
      return
    }
    const please = '/cat roam'
    s.slide('walk', { x: Math.round(s.edge.x / 2), y: s.edge.y }, 1.4)
    const ways: (() => void)[] = [
      () => {
        s.say('psst', 14).act('reach', 16).talk(['it looks so big out there', 'i can see the whole screen'], 'look')
        s.talk(`${please} ? pretty please?`, 'sorry').act('blink', 24)
      },
      () => {
        s.talk('i made a sign', 'happy')
        const lines = ['pls type', please, '    <3']
        const { at, face } = beside(s, lines)
        s.card('sign', 'sign', lines, at).act('look', 30, face).act('blink', 30, face)
      },
      () => {
        s.talk('i\'d be SO good out there', 'sorry').say('(mostly)', 18).act('smug', 20)
        s.talk(`just type ${please}`, 'blink')
      },
      () => {
        s.slide('walk', { x: 0, y: s.edge.y }, 1.2).act('scratch', 20, 'left')
        s.talk(['the door is stuck', 'who put a wall here'], 'look').talk(`i think the key is ${please}`, 'think').act('sit', 16)
      },
      () => {
        s.wear('halo').talk('one tiny lap?', 'sit').talk(`${please} . no pressure.`, 'blink').wear().act('loaf', 30)
      },
      () => {
        const lines = ['ROAMING PERMIT', 'name:  cat', 'for:   zoomies', `sign:  ${please}`]
        s.talk('one small form', 'type')
        const { at, face } = beside(s, lines)
        s.card('form', 'note', lines, at).act('look', 34, face).talk('sign here, human', 'sorry', face)
      },
    ]
    s.pick(ways)()
    s.talk(['whenever you\'re ready', 'i\'ll wait. i\'m patient.', 'ok. love you anyway.'], 'happy')
  },
  /** Let out. */
  freed: s => {
    s.talk(['FREEDOM!', 'you said YES!', 'best. human. ever.'], 'happy').act('wiggle', 8)
    s.dash(s.far()).dash(s.far(s.int(0, s.edge.y))).dash(s.far(s.edge.y))
    s.talk(['i owe you one mouse', 'you won\'t regret this. much.', 'so much room!'], 'smug')
  },
  /** Told to behave, and to misbehave. */
  scolded: s => void s.talk(['fine. FINE.', 'you\'re no fun', 'ok. i\'ll be good.'], 'sorry').wear('halo').act('blink', 24).talk('(for now)', 'smug').wear(),
  unleashed: s => void s.wear('horns').talk(['hehehe', 'oh, we are SO back'], 'smug').act('dance', 24).wear(),
} as const satisfies Record<string, Scene>

