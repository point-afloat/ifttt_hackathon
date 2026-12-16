import { describe, expect, it } from 'vitest'
import { chocolateMm, generateDoors } from './doors'

describe('generateDoors', () => {
  it('has 24 doors numbered 1 to 24 in order', () => {
    expect(generateDoors(1).map((d) => d.number)).toEqual(
      Array.from({ length: 24 }, (_, i) => i + 1),
    )
  })

  it('is stable for the same seed and differs for another', () => {
    expect(generateDoors(42)).toEqual(generateDoors(42))
    expect(generateDoors(42)).not.toEqual(generateDoors(43))
  })

  it('gives every door one or two gates of different kinds', () => {
    for (let seed = 0; seed < 100; seed++) {
      for (const door of generateDoors(seed)) {
        expect(door.gates.length).toBeGreaterThanOrEqual(1)
        expect(door.gates.length).toBeLessThanOrEqual(2)
        const kinds = door.gates.map((g) => g.kind)
        expect(new Set(kinds).size).toBe(kinds.length)
      }
    }
  })
})

describe('chocolateMm', () => {
  it('is small, stable, and varies', () => {
    const sizes = Array.from({ length: 24 }, (_, i) => chocolateMm(7, i + 1))
    expect(sizes).toEqual(Array.from({ length: 24 }, (_, i) => chocolateMm(7, i + 1)))
    for (const mm of sizes) {
      expect(mm).toBeGreaterThanOrEqual(6)
      expect(mm).toBeLessThanOrEqual(24)
    }
    expect(new Set(sizes).size).toBeGreaterThan(5)
  })

  it('door 2 always has the drawing task, whatever the board', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const door = generateDoors(seed)[1]
      expect(door.gates.some((g) => g.kind === 'draw')).toBe(true)
      expect(door.gates.length).toBeLessThanOrEqual(2)
    }
  })
})
