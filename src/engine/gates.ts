// Absurd conditions ("gates") a door must satisfy before it may be opened.
// Pure logic only: the UI feeds events in, and gets new gate states out.

import { BUTTONS } from './buttons'
import { type Rng, int, pick, shuffle } from './rng'
import { SHAPES, type Shape } from './shapes'

export type GateSpec =
  | { kind: 'reload'; times: number }
  | { kind: 'idle'; seconds: number }
  | { kind: 'clicks'; count: number }
  | { kind: 'phrase'; phrase: string; backwards: boolean }
  | { kind: 'tab-away' }
  | { kind: 'dark-mode' }
  /** Make the browser window narrower than `width` pixels. */
  | { kind: 'resize'; width: number }
  /** Click the door while the clock's seconds end in `digit`. */
  | { kind: 'exact-second'; digit: number }
  | { kind: 'shift-click' }
  | { kind: 'right-click' }
  | { kind: 'scroll-bottom' }
  /** Hover over the door for `seconds` without clicking. */
  | { kind: 'hover'; seconds: number }
  /** Pick the right answer to a question from a few choices. */
  | { kind: 'answer'; question: string; answer: string; choices: string[] }
  | { kind: 'key'; key: string }
  /** Draw this shape with the mouse (or a finger) in the door's drawing pad. */
  | { kind: 'draw'; shape: Shape }
  /** Find the manufacturer's imprint: a tiny, almost invisible spot at (x, y), in percent of the page. */
  | { kind: 'imprint'; x: number; y: number }
  /** Win a small game in the door's panel. */
  | { kind: 'minigame'; game: MiniGame }
  /** Press the page button with this label. */
  | { kind: 'button'; label: string }

export type MiniGame = 'tictactoe' | 'runaway'

export const MINIGAME_TITLES: Record<MiniGame, string> = {
  tictactoe: 'tic-tac-toe',
  runaway: 'catch the runaway button',
}

export type GateEvent =
  /** Total reloads of the current board so far. */
  | { type: 'reload'; total: number }
  /** Time passes. `idleMs` is the time since the last mouse or key input. */
  | { type: 'tick'; now: number; idleMs: number; hoverMs?: number }
  /** The player clicked this door's tile. */
  | { type: 'click'; now: number; shift?: boolean }
  /** The player typed into this door's text box. */
  | { type: 'text'; text: string }
  | { type: 'visibility'; hidden: boolean }
  | { type: 'theme'; dark: boolean }
  | { type: 'resize'; width: number }
  | { type: 'context-menu' }
  | { type: 'scroll'; atBottom: boolean }
  | { type: 'key'; key: string }
  | { type: 'choice'; value: string }
  | { type: 'imprint' }
  /** The shape the player just drew, as recognised, or 'unknown'. */
  | { type: 'drawn'; shape: Shape | 'unknown' }
  | { type: 'minigame-won'; game: MiniGame }
  | { type: 'button'; label: string }

export interface Gate {
  spec: GateSpec
  done: boolean
  progress: number
  target: number
  clickTimes: number[]
  away: boolean
  baselineDark: boolean | null
}

export const CLICK_WINDOW_MS = 3000
export const CLICK_QUIET_MS = 1000

export const PHRASES = [
  'i deserve this chocolate',
  'it is only a tiny chocolate',
  'i have no expectations',
  'the chocolate is a lie',
]

export const QUESTIONS: { question: string; answer: string; wrong: string[] }[] = [
  { question: 'What colour is disappointment?', answer: 'Beige', wrong: ['Mauve', 'Teal', 'Chartreuse'] },
  {
    question: 'How many chocolates should one realistically expect behind a door?',
    answer: 'One',
    wrong: ['Seven', 'A whole box', 'Twelve, plus a toy'],
  },
  {
    question: 'What is the capital of chocolate?',
    answer: 'Brussels',
    wrong: ['Cocoa City', 'Truffleton', 'Nougat-sur-Mer'],
  },
  {
    question: 'Is the chocolate bigger than you hoped?',
    answer: 'No',
    wrong: ['Yes, enormous', 'Only on Tuesdays', 'It is a chocolate cow'],
  },
]

const reverse = (s: string) => [...s].reverse().join('')
const normalise = (s: string) => s.trim().toLowerCase()

export function expectedPhrase(spec: Extract<GateSpec, { kind: 'phrase' }>): string {
  return spec.backwards ? reverse(spec.phrase) : spec.phrase
}

function targetOf(spec: GateSpec): number {
  switch (spec.kind) {
    case 'reload': return spec.times
    case 'idle': return spec.seconds
    case 'clicks': return spec.count
    case 'phrase': return expectedPhrase(spec).length
    case 'tab-away': return 1
    case 'dark-mode': return 1
    case 'minigame': return 1
    case 'button': return 1
    case 'resize': return 1
    case 'exact-second': return 1
    case 'shift-click': return 1
    case 'right-click': return 1
    case 'scroll-bottom': return 1
    case 'hover': return spec.seconds
    case 'answer': return 1
    case 'key': return 1
    case 'imprint': return 1
    case 'draw': return 1
  }
}

export function describeGate(spec: GateSpec): string {
  switch (spec.kind) {
    case 'reload':
      return `Refresh the page ${spec.times} time${spec.times === 1 ? '' : 's'}`
    case 'idle':
      return `Do absolutely nothing for ${spec.seconds} seconds (no mouse, no keys)`
    case 'clicks':
      return `Click this door exactly ${spec.count} times within 3 seconds, then stop`
    case 'phrase':
      return spec.backwards
        ? `Type "${spec.phrase}" backwards`
        : `Type "${spec.phrase}"`
    case 'tab-away':
      return 'Leave this tab, then come back'
    case 'dark-mode':
      return 'Switch the lights off (toggle dark mode)'
    case 'minigame':
      return spec.game === 'tictactoe'
        ? 'Beat the computer at tic-tac-toe'
        : 'Catch the runaway button 3 times'
    case 'button':
      return `Press the button labelled "${spec.label}"`
    case 'resize':
      return `Make the window narrower than ${spec.width} pixels`
    case 'exact-second':
      return `Click the door while the clock's seconds end in ${spec.digit}`
    case 'shift-click':
      return 'Click the door while holding Shift'
    case 'right-click':
      return 'Right-click the door'
    case 'scroll-bottom':
      return 'Scroll the fine print to the very bottom'
    case 'hover':
      return `Hover over the door for ${spec.seconds} seconds without clicking`
    case 'answer':
      return `Answer correctly: ${spec.question}`
    case 'key':
      return `Press the "${spec.key.toUpperCase()}" key`
    case 'imprint':
      return "Find the manufacturer's imprint. It is very small."
    case 'draw':
      return `Draw a ${spec.shape} with your mouse (a finger works too)`
  }
}

export function initGate(spec: GateSpec): Gate {
  return {
    spec,
    done: false,
    progress: 0,
    target: targetOf(spec),
    clickTimes: [],
    away: false,
    baselineDark: null,
  }
}

export function stepGate(g: Gate, ev: GateEvent): Gate {
  if (g.done) return g
  const spec = g.spec
  switch (spec.kind) {
    case 'reload': {
      if (ev.type !== 'reload') return g
      const progress = Math.min(ev.total, spec.times)
      if (progress === g.progress) return g
      return { ...g, progress, done: progress >= spec.times }
    }
    case 'idle': {
      if (ev.type !== 'tick') return g
      const progress = Math.min(Math.floor(ev.idleMs / 1000), spec.seconds)
      if (progress === g.progress) return g
      return { ...g, progress, done: progress >= spec.seconds }
    }
    case 'clicks': {
      if (ev.type === 'click') {
        const times = [...g.clickTimes.filter((t) => ev.now - t < CLICK_WINDOW_MS), ev.now]
        // One click too many ruins it: back to zero.
        if (times.length > spec.count) return { ...g, clickTimes: [], progress: 0 }
        return { ...g, clickTimes: times, progress: times.length }
      }
      if (ev.type === 'tick' && g.clickTimes.length > 0) {
        const last = g.clickTimes[g.clickTimes.length - 1]
        const quiet = ev.now - last
        if (g.progress === spec.count && quiet >= CLICK_QUIET_MS) {
          return { ...g, done: true }
        }
        const fresh = g.clickTimes.filter((t) => ev.now - t < CLICK_WINDOW_MS)
        if (fresh.length !== g.clickTimes.length) {
          return { ...g, clickTimes: fresh, progress: fresh.length }
        }
      }
      return g
    }
    case 'phrase': {
      if (ev.type !== 'text') return g
      const expected = expectedPhrase(spec)
      const typed = normalise(ev.text)
      let prefix = 0
      while (prefix < typed.length && prefix < expected.length && typed[prefix] === expected[prefix]) {
        prefix++
      }
      const done = typed === expected
      if (prefix === g.progress && !done) return g
      return { ...g, progress: prefix, done }
    }
    case 'tab-away': {
      if (ev.type !== 'visibility') return g
      if (ev.hidden) return g.away ? g : { ...g, away: true }
      return g.away ? { ...g, done: true, progress: 1 } : g
    }
    case 'dark-mode': {
      if (ev.type !== 'theme') return g
      if (g.baselineDark === null) return { ...g, baselineDark: ev.dark }
      if (ev.dark !== g.baselineDark) return { ...g, done: true, progress: 1 }
      return g
    }
    case 'minigame': {
      if (ev.type !== 'minigame-won' || ev.game !== spec.game) return g
      return { ...g, done: true, progress: 1 }
    }
    case 'button': {
      if (ev.type !== 'button' || ev.label !== spec.label) return g
      return { ...g, done: true, progress: 1 }
    }
    case 'resize': {
      if (ev.type !== 'resize' || ev.width >= spec.width) return g
      return { ...g, done: true, progress: 1 }
    }
    case 'exact-second': {
      if (ev.type !== 'click' || new Date(ev.now).getSeconds() % 10 !== spec.digit) return g
      return { ...g, done: true, progress: 1 }
    }
    case 'shift-click': {
      if (ev.type !== 'click' || !ev.shift) return g
      return { ...g, done: true, progress: 1 }
    }
    case 'right-click': {
      if (ev.type !== 'context-menu') return g
      return { ...g, done: true, progress: 1 }
    }
    case 'scroll-bottom': {
      if (ev.type !== 'scroll' || !ev.atBottom) return g
      return { ...g, done: true, progress: 1 }
    }
    case 'hover': {
      if (ev.type !== 'tick') return g
      const progress = Math.min(Math.floor((ev.hoverMs ?? 0) / 1000), spec.seconds)
      if (progress === g.progress) return g
      return { ...g, progress, done: progress >= spec.seconds }
    }
    case 'answer': {
      if (ev.type !== 'choice' || ev.value !== spec.answer) return g
      return { ...g, done: true, progress: 1 }
    }
    case 'key': {
      if (ev.type !== 'key' || ev.key.toLowerCase() !== spec.key) return g
      return { ...g, done: true, progress: 1 }
    }
    case 'imprint': {
      if (ev.type !== 'imprint') return g
      return { ...g, done: true, progress: 1 }
    }
    case 'draw': {
      if (ev.type !== 'drawn' || ev.shape !== spec.shape) return g
      return { ...g, done: true, progress: 1 }
    }
  }
}

export const isReady = (gates: Gate[]) => gates.every((g) => g.done)

const KINDS = [
  'reload', 'idle', 'clicks', 'phrase', 'tab-away', 'dark-mode', 'minigame', 'button',
  'resize', 'exact-second', 'shift-click', 'right-click', 'scroll-bottom', 'hover', 'answer', 'key', 'imprint', 'draw',
] as const

export function generateGates(rng: Rng): GateSpec[] {
  const count = int(rng, 1, 2)
  const chosen = shuffle([...KINDS], rng).slice(0, count)
  return chosen.map((kind): GateSpec => {
    switch (kind) {
      case 'reload': return { kind, times: int(rng, 1, 3) }
      case 'idle': return { kind, seconds: int(rng, 5, 10) }
      case 'clicks': return { kind, count: int(rng, 3, 7) }
      case 'phrase': return { kind, phrase: pick(rng, PHRASES), backwards: rng() < 0.5 }
      case 'tab-away': return { kind }
      case 'dark-mode': return { kind }
      case 'minigame': return { kind, game: pick(rng, ['tictactoe', 'runaway'] as const) }
      case 'button': return { kind, label: pick(rng, BUTTONS).label }
      case 'resize': return { kind, width: int(rng, 5, 7) * 100 }
      case 'exact-second': return { kind, digit: int(rng, 0, 9) }
      case 'shift-click': return { kind }
      case 'right-click': return { kind }
      case 'scroll-bottom': return { kind }
      case 'hover': return { kind, seconds: int(rng, 3, 6) }
      case 'answer': {
        if (rng() < 0.5) {
          const a = int(rng, 11, 49)
          const b = int(rng, 11, 49)
          const sum = a + b
          const wrong = shuffle([sum - 10, sum - 1, sum + 1, sum + 10, sum + 2, sum - 2], rng).slice(0, 3)
          const choices = shuffle([sum, ...wrong].map(String), rng)
          return { kind, question: `What is ${a} + ${b}?`, answer: String(sum), choices }
        }
        const q = pick(rng, QUESTIONS)
        return { kind, question: q.question, answer: q.answer, choices: shuffle([q.answer, ...q.wrong], rng) }
      }
      case 'key': return { kind, key: pick(rng, [...'abcdefghijklmnopqrstuvwxyz']) }
      case 'imprint': return { kind, x: int(rng, 3, 97), y: int(rng, 14, 94) }
      case 'draw': return { kind, shape: pick(rng, SHAPES) }
    }
  })
}
