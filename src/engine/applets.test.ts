import { describe, expect, it } from 'vitest'
import {
  type Applet,
  type AppEvent,
  MAX_CHAIN,
  defaultApplets,
  describeApplet,
  findMatches,
  matches,
  parseApplets,
} from './applets'

const applet = (id: string, trigger: Applet['trigger'], enabled = true): Applet => ({
  id,
  enabled,
  trigger,
  actions: [{ kind: 'sprinkles' }],
})

describe('matches', () => {
  it('door-opened: by door and by chocolate size', () => {
    const any = { kind: 'door-opened', door: 'any', maxMm: null } as const
    const seven = { kind: 'door-opened', door: 7, maxMm: null } as const
    const small = { kind: 'door-opened', door: 'any', maxMm: 10 } as const
    const e = (door: number, mm: number): AppEvent => ({ type: 'door-opened', door, mm })
    expect(matches(any, e(3, 20))).toBe(true)
    expect(matches(seven, e(7, 20))).toBe(true)
    expect(matches(seven, e(8, 20))).toBe(false)
    expect(matches(small, e(3, 10))).toBe(true)
    expect(matches(small, e(3, 11))).toBe(false)
  })

  it('button, drawn, wrong-answer, night-shift and condition-done', () => {
    expect(matches({ kind: 'button', label: 'Sigh' }, { type: 'button', label: 'Sigh' })).toBe(true)
    expect(matches({ kind: 'button', label: 'Sigh' }, { type: 'button', label: 'Panic' })).toBe(false)
    expect(matches({ kind: 'drawn', shape: 'circle' }, { type: 'drawn', shape: 'circle' })).toBe(true)
    expect(matches({ kind: 'drawn', shape: 'circle' }, { type: 'drawn', shape: 'square' })).toBe(false)
    expect(matches({ kind: 'drawn', shape: 'any' }, { type: 'drawn', shape: 'square' })).toBe(true)
    expect(matches({ kind: 'drawn', shape: 'any' }, { type: 'drawn', shape: 'unknown' })).toBe(false)
    expect(matches({ kind: 'wrong-answer' }, { type: 'wrong-answer' })).toBe(true)
    expect(matches({ kind: 'night-shift', dark: true }, { type: 'night-shift', dark: true })).toBe(true)
    expect(matches({ kind: 'night-shift', dark: true }, { type: 'night-shift', dark: false })).toBe(false)
    expect(matches({ kind: 'condition-done' }, { type: 'condition-done', condition: 'key' })).toBe(true)
    expect(matches({ kind: 'condition-done' }, { type: 'wrong-answer' })).toBe(false)
  })
})

describe('findMatches', () => {
  const sigh: AppEvent = { type: 'button', label: 'Sigh' }

  it('skips disabled applets', () => {
    const a = applet('a', { kind: 'button', label: 'Sigh' }, false)
    expect(findMatches([a], sigh, [])).toEqual([])
  })

  it('returns every matching applet, in order', () => {
    const a = applet('a', { kind: 'button', label: 'Sigh' })
    const b = applet('b', { kind: 'button', label: 'Sigh' })
    const c = applet('c', { kind: 'button', label: 'Panic' })
    expect(findMatches([a, b, c], sigh, []).map((x) => x.id)).toEqual(['a', 'b'])
  })

  it('never runs an applet twice in the same chain', () => {
    const a = applet('a', { kind: 'button', label: 'Sigh' })
    expect(findMatches([a], sigh, ['a'])).toEqual([])
  })

  it('cuts a chain off after MAX_CHAIN applets', () => {
    const a = applet('a', { kind: 'button', label: 'Sigh' })
    const chain = Array.from({ length: MAX_CHAIN }, (_, i) => `x${i}`)
    expect(findMatches([a], sigh, chain)).toEqual([])
    expect(findMatches([a], sigh, chain.slice(1))).toHaveLength(1)
  })

  it('a ring of applets that trigger each other stops by itself', () => {
    // A: "Sigh" presses "Panic". B: "Panic" presses "Sigh". Simulate the app running the chain.
    const a: Applet = { id: 'a', enabled: true, trigger: { kind: 'button', label: 'Sigh' }, actions: [{ kind: 'press-button', label: 'Panic' }] }
    const b: Applet = { id: 'b', enabled: true, trigger: { kind: 'button', label: 'Panic' }, actions: [{ kind: 'press-button', label: 'Sigh' }] }
    const ran: string[] = []
    const fire = (event: AppEvent, chain: string[]) => {
      for (const m of findMatches([a, b], event, chain)) {
        ran.push(m.id)
        for (const act of m.actions) {
          if (act.kind === 'press-button') fire({ type: 'button', label: act.label }, [...chain, m.id])
        }
      }
    }
    fire(sigh, [])
    expect(ran).toEqual(['a', 'b'])
  })
})

describe('words and storage', () => {
  it('describes every starter applet in a sentence', () => {
    for (const a of defaultApplets()) {
      const text = describeApplet(a)
      expect(text.startsWith('If ')).toBe(true)
      expect(text).toContain(', then ')
    }
  })

  it('round-trips applets through storage', () => {
    const applets = defaultApplets()
    expect(parseApplets(JSON.stringify(applets))).toEqual(applets)
  })

  it('throws away anything that does not look like applets', () => {
    expect(parseApplets(null)).toBeNull()
    expect(parseApplets('not json')).toBeNull()
    expect(parseApplets('{}')).toBeNull()
    expect(parseApplets('[{"id":"x"}]')).toBeNull()
    expect(
      parseApplets(JSON.stringify([{ id: 'x', enabled: true, trigger: { kind: 'bogus' }, actions: [{ kind: 'shake' }] }])),
    ).toBeNull()
    expect(
      parseApplets(JSON.stringify([{ id: 'x', enabled: true, trigger: { kind: 'wrong-answer' }, actions: [] }])),
    ).toBeNull()
  })
})
