import type { Ink } from './cast'

export const COLOR: Record<Ink, string> = {
  cat: '#ffb870',
  ball: '#ff7ab8',
  zzz: '#8fb8e8',
  dust: '#a89a8a',
  claw: '#ff6b5e',
  say: '#1c1c1c',
  mouse: '#c9c9d4',
  bird: '#6fc3ff',
  wing: '#d79bff',
  fish: '#ff9d4d',
  bug: '#c8e06a',
  laser: '#ff2d2d',
  wood: '#c89664',
  glass: '#9fe3f0',
  green: '#6fd07a',
  metal: '#b8c4d0',
  ghost: '#e8e8ff',
  dog: '#d2a679',
  sun: '#ffd84d',
  crab: '#ff7043',
  scrap: '#d97757',
  ink: '#8f7bff',
  coffee: '#c98a4b',
  spam: '#7dff8a',
}
export const FILL: Partial<Record<Ink, string>> = { cat: '#3b2614', say: '#ffe9b8', coffee: '#4a2a12', spam: '#0d2010' }
