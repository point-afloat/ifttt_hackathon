// The 24 doors, in order. Each carries the absurd conditions that must be met to open it.

import { type GateSpec, generateGates } from './gates'
import { mulberry32, pick } from './rng'
import { SHAPES } from './shapes'

export interface Door {
  /** Door number, 1-24. Doors are opened strictly in order. */
  number: number
  gates: GateSpec[]
}

export const DOOR_COUNT = 24

/** The door that always carries the drawing task, so it is easy to find. */
export const DRAW_DOOR = 2

export function generateDoors(seed: number): Door[] {
  const rng = mulberry32(seed)
  const doors = Array.from({ length: DOOR_COUNT }, (_, i) => ({
    number: i + 1,
    gates: generateGates(rng),
  }))
  // Made after all doors are drawn, with its own rng, so no other door changes.
  const door = doors[DRAW_DOOR - 1]
  if (!door.gates.some((g) => g.kind === 'draw')) {
    door.gates[0] = { kind: 'draw', shape: pick(mulberry32(seed + DRAW_DOOR), SHAPES) }
  }
  return doors
}

/** How big the chocolate behind a door is, in millimetres. Always small, never a surprise. */
export function chocolateMm(seed: number, doorNumber: number): number {
  return 6 + Math.floor(mulberry32(seed * 31 + doorNumber)() * 19)
}
