import { describe, expect, it } from 'vitest'
import { generateDoors } from './doors'
import { type Gate, type GateEvent, generateGates, initGate, stepGate } from './gates'
import { BUTTONS } from './buttons'
import { mulberry32 } from './rng'

const run = (g: Gate, ...events: GateEvent[]) => events.reduce(stepGate, g)

describe('reload gate', () => {
  it('needs the given number of reloads', () => {
    const g = initGate({ kind: 'reload', times: 2 })
    expect(run(g, { type: 'reload', total: 1 })).toMatchObject({ progress: 1, done: false })
    expect(run(g, { type: 'reload', total: 2 }).done).toBe(true)
    expect(run(g, { type: 'reload', total: 5 }).progress).toBe(2)
  })
})

describe('idle gate', () => {
  it('counts up while idle and drops back when the player moves', () => {
    const g = initGate({ kind: 'idle', seconds: 5 })
    const mid = run(g, { type: 'tick', now: 0, idleMs: 3200 })
    expect(mid).toMatchObject({ progress: 3, done: false })
    expect(run(mid, { type: 'tick', now: 1, idleMs: 100 }).progress).toBe(0)
    expect(run(mid, { type: 'tick', now: 2, idleMs: 5000 }).done).toBe(true)
  })
})

describe('clicks gate', () => {
  const click = (now: number): GateEvent => ({ type: 'click', now })
  const tick = (now: number): GateEvent => ({ type: 'tick', now, idleMs: 0 })

  it('is done after exactly N clicks followed by quiet', () => {
    const g = initGate({ kind: 'clicks', count: 3 })
    const clicked = run(g, click(0), click(200), click(400))
    expect(clicked).toMatchObject({ progress: 3, done: false })
    expect(run(clicked, tick(900)).done).toBe(false)
    expect(run(clicked, tick(1500)).done).toBe(true)
  })

  it('resets when there is one click too many', () => {
    const g = initGate({ kind: 'clicks', count: 3 })
    const over = run(g, click(0), click(200), click(400), click(600))
    expect(over).toMatchObject({ progress: 0, done: false })
    expect(run(over, tick(5000)).done).toBe(false)
  })

  it('forgets clicks that are older than the window', () => {
    const g = initGate({ kind: 'clicks', count: 3 })
    const slow = run(g, click(0), click(2000), click(4000))
    expect(slow.progress).toBe(2)
  })
})

describe('phrase gate', () => {
  it('tracks the matching prefix and completes on the full phrase', () => {
    const g = initGate({ kind: 'phrase', phrase: 'abc def', backwards: false })
    expect(run(g, { type: 'text', text: 'abx' }).progress).toBe(2)
    expect(run(g, { type: 'text', text: '  ABC DEF ' }).done).toBe(true)
  })

  it('wants the phrase reversed when asked', () => {
    const g = initGate({ kind: 'phrase', phrase: 'abc def', backwards: true })
    expect(run(g, { type: 'text', text: 'abc def' }).done).toBe(false)
    expect(run(g, { type: 'text', text: 'fed cba' }).done).toBe(true)
  })
})

describe('tab-away gate', () => {
  it('needs the tab to be hidden and then visible again', () => {
    const g = initGate({ kind: 'tab-away' })
    expect(run(g, { type: 'visibility', hidden: false }).done).toBe(false)
    expect(run(g, { type: 'visibility', hidden: true }).done).toBe(false)
    expect(
      run(g, { type: 'visibility', hidden: true }, { type: 'visibility', hidden: false }).done,
    ).toBe(true)
  })
})

describe('dark-mode gate', () => {
  it('needs the theme to change from where it started', () => {
    const g = initGate({ kind: 'dark-mode' })
    expect(run(g, { type: 'theme', dark: false }, { type: 'theme', dark: false }).done).toBe(false)
    expect(run(g, { type: 'theme', dark: false }, { type: 'theme', dark: true }).done).toBe(true)
    expect(run(g, { type: 'theme', dark: true }, { type: 'theme', dark: false }).done).toBe(true)
  })
})

describe('minigame gate', () => {
  it('is done only when the matching game is won', () => {
    const g = initGate({ kind: 'minigame', game: 'tictactoe' })
    expect(run(g, { type: 'minigame-won', game: 'runaway' }).done).toBe(false)
    expect(run(g, { type: 'minigame-won', game: 'tictactoe' }).done).toBe(true)
  })
})

describe('button gate', () => {
  it('is done only when the matching button is pressed', () => {
    const g = initGate({ kind: 'button', label: 'Sigh' })
    expect(run(g, { type: 'button', label: 'Panic' }).done).toBe(false)
    expect(run(g, { type: 'button', label: 'Sigh' }).done).toBe(true)
  })

  it('only uses labels that exist on the page', () => {
    const labels = new Set(BUTTONS.map((b) => b.label))
    for (let seed = 0; seed < 50; seed++) {
      for (const door of generateDoors(seed)) {
        for (const g of door.gates) if (g.kind === 'button') expect(labels.has(g.label)).toBe(true)
      }
    }
  })
})

describe('new browser gates', () => {
  it('resize: done once the window is narrower than the target', () => {
    const g = initGate({ kind: 'resize', width: 600 })
    expect(run(g, { type: 'resize', width: 600 }).done).toBe(false)
    expect(run(g, { type: 'resize', width: 1200 }, { type: 'resize', width: 599 }).done).toBe(true)
  })

  it('exact-second: only a click at the right second counts', () => {
    const g = initGate({ kind: 'exact-second', digit: 7 })
    const at = (sec: number) => new Date(2026, 11, 24, 12, 30, sec).getTime()
    expect(run(g, { type: 'click', now: at(8) }).done).toBe(false)
    expect(run(g, { type: 'click', now: at(17) }).done).toBe(true)
    expect(run(g, { type: 'click', now: at(57) }).done).toBe(true)
  })

  it('shift-click and right-click need their own input', () => {
    const shift = initGate({ kind: 'shift-click' })
    expect(run(shift, { type: 'click', now: 0 }).done).toBe(false)
    expect(run(shift, { type: 'click', now: 0, shift: true }).done).toBe(true)
    const right = initGate({ kind: 'right-click' })
    expect(run(right, { type: 'click', now: 0 }).done).toBe(false)
    expect(run(right, { type: 'context-menu' }).done).toBe(true)
  })

  it('scroll-bottom: needs a scroll that reaches the bottom', () => {
    const g = initGate({ kind: 'scroll-bottom' })
    expect(run(g, { type: 'scroll', atBottom: false }).done).toBe(false)
    expect(run(g, { type: 'scroll', atBottom: true }).done).toBe(true)
  })

  it('hover: counts hover time and drops back when the pointer leaves', () => {
    const g = initGate({ kind: 'hover', seconds: 3 })
    const mid = run(g, { type: 'tick', now: 0, idleMs: 0, hoverMs: 2100 })
    expect(mid).toMatchObject({ progress: 2, done: false })
    expect(run(mid, { type: 'tick', now: 1, idleMs: 0, hoverMs: 0 }).progress).toBe(0)
    expect(run(mid, { type: 'tick', now: 2, idleMs: 0, hoverMs: 3000 }).done).toBe(true)
  })

  it('answer: only the right choice completes it', () => {
    const g = initGate({ kind: 'answer', question: 'q', answer: 'Beige', choices: ['Beige', 'Teal'] })
    expect(run(g, { type: 'choice', value: 'Teal' }).done).toBe(false)
    expect(run(g, { type: 'choice', value: 'Beige' }).done).toBe(true)
  })

  it('imprint: done only when the imprint itself is found', () => {
    const g = initGate({ kind: 'imprint', x: 40, y: 60 })
    expect(run(g, { type: 'click', now: 0 }, { type: 'text', text: 'imprint' }).done).toBe(false)
    expect(run(g, { type: 'imprint' }).done).toBe(true)
  })

  it('imprint: sits somewhere on the page, away from the very edge', () => {
    for (let seed = 0; seed < 200; seed++) {
      for (const door of generateDoors(seed)) {
        for (const spec of door.gates) {
          if (spec.kind !== 'imprint') continue
          expect(spec.x).toBeGreaterThanOrEqual(3)
          expect(spec.x).toBeLessThanOrEqual(97)
          expect(spec.y).toBeGreaterThanOrEqual(14)
          expect(spec.y).toBeLessThanOrEqual(94)
        }
      }
    }
  })

  it('draw: only the right shape counts', () => {
    const g = initGate({ kind: 'draw', shape: 'circle' })
    expect(run(g, { type: 'drawn', shape: 'square' }).done).toBe(false)
    expect(run(g, { type: 'drawn', shape: 'unknown' }).done).toBe(false)
    expect(run(g, { type: 'drawn', shape: 'circle' }).done).toBe(true)
  })

  it('key: matches the letter in either case', () => {
    const g = initGate({ kind: 'key', key: 'q' })
    expect(run(g, { type: 'key', key: 'w' }).done).toBe(false)
    expect(run(g, { type: 'key', key: 'Q' }).done).toBe(true)
  })
})

describe('generateGates', () => {
  it('gives every quiz four distinct choices that include the right answer', () => {
    for (let seed = 0; seed < 300; seed++) {
      for (const door of generateDoors(seed)) {
        for (const g of door.gates) {
          if (g.kind !== 'answer') continue
          expect(g.choices).toHaveLength(4)
          expect(new Set(g.choices).size).toBe(4)
          expect(g.choices).toContain(g.answer)
        }
      }
    }
  })

  it('produces every kind of gate somewhere', () => {
    const seen = new Set<string>()
    for (let seed = 0; seed < 100; seed++) {
      for (const door of generateDoors(seed)) door.gates.forEach((g) => seen.add(g.kind))
    }
    expect(seen.size).toBe(18)
  })

  it('is deterministic for the same rng seed', () => {
    expect(generateGates(mulberry32(5))).toEqual(generateGates(mulberry32(5)))
  })
})
