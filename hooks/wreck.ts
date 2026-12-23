const LIES = [
  'Working for the cat', 'jjjjjjjjjj;;;;', 'Not doing anything', 'Knocking cups over', 'Napping',
]

/** What the cat leaves of the working line's word at each stage of damage. */
export function wrecked(word: string, stage: number): string {
  const letters = [...word]
  if (stage === 1) return letters.map((letter, i) => (i % 3 === 1 ? '/' : letter)).join('')
  if (stage === 2) {
    return letters.map((letter, i) => (i < 5 ? ' ' : i % 2 === 0 ? '\\' : letter)).join('')
  }
  if (stage === 3) return '=^.^= was here'
  if (stage === 4) return ' '.repeat(letters.length)
  if (stage === 5) return letters.map((letter, i) => (i < letters.length / 2 ? letter : ' ')).join('')
  return LIES[stage - 6] ?? word
}

/** Claw marks over the rows above the prompt: more of them the worse it gets. */
export function scars(stage: number, columns: number): { left: number; text: string }[] {
  if (stage === 0) return []
  if (stage === 3 || stage > 5) {
    // Up to the end of the row, where a clock may stand.
    const width = Math.max(0, columns - 18)
    const text = ' /\\_/\\  THE CAT IS IN CHARGE NOW  '
    return width < text.length ? [] : [{ left: 0, text: text.repeat(Math.ceil(width / text.length)).slice(0, width) }]
  }
  const marks = [0.12, 0.3, 0.46, 0.62, 0.78].slice(0, stage === 1 ? 2 : 5)
  const texts = ['///', '\\\\\\\\', '//////', '\\\\\\', '////']
  return marks.map((at, i) => ({ left: Math.floor(at * columns), text: texts[i] ?? '///' }))
    .filter(mark => mark.left + mark.text.length <= columns)
}
