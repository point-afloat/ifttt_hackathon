// The 24 doors, in order. Each carries the absurd conditions that must be met to open it.

import { type GateSpec, generateGates } from './gates'
import { mulberry32 } from './rng'

export interface Door {
  /** Door number, 1-24. Doors are opened strictly in order. */
  number: number
  gates: GateSpec[]
}

export const DOOR_COUNT = 24

export function generateDoors(seed: number): Door[] {
  const rng = mulberry32(seed)
  return Array.from({ length: DOOR_COUNT }, (_, i) => ({
    number: i + 1,
    gates: generateGates(rng),
  }))
}

/** How big the chocolate behind a door is, in millimetres. Always small, never a surprise. */
export function chocolateMm(seed: number, doorNumber: number): number {
  return 6 + Math.floor(mulberry32(seed * 31 + doorNumber)() * 19)
}
