// Keeps the board seed, opened doors and the reload count across page refreshes.

const KEY = 'advent-contraption:v1'

export interface Session {
  seed: number
  opened: number[]
  /** How many times this board has been reloaded (the first visit counts as 0). */
  reloads: number
  /** The reload count when the current door became current: reload gates count from here. */
  doorStartReloads: number
}

export const newSeed = () => Math.floor(Math.random() * 1_000_000)

export const freshSession = (): Session => ({ seed: newSeed(), opened: [], reloads: 0, doorStartReloads: 0 })

function parse(raw: string | null): Session | null {
  if (!raw) return null
  try {
    const data: unknown = JSON.parse(raw)
    if (typeof data !== 'object' || data === null) return null
    const { seed, opened, reloads, doorStartReloads } = data as Record<string, unknown>
    if (typeof seed !== 'number' || typeof reloads !== 'number') return null
    if (!Array.isArray(opened) || !opened.every((n) => typeof n === 'number')) return null
    return {
      seed,
      opened,
      reloads,
      doorStartReloads: typeof doorStartReloads === 'number' ? doorStartReloads : reloads,
    }
  } catch {
    return null
  }
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(session))
  } catch {
    // Storage may be unavailable (private mode); the calendar still works for this visit.
  }
}

/** Call once per page load: restores the session and counts this load as a reload. */
export function loadSession(): Session {
  let saved: Session | null = null
  try {
    saved = parse(localStorage.getItem(KEY))
  } catch {
    saved = null
  }
  const session = saved ? { ...saved, reloads: saved.reloads + 1 } : freshSession()
  saveSession(session)
  return session
}
