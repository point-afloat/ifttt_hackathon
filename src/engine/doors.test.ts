import { describe, expect, it } from 'vitest'
import { generateDoors } from './doors'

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
