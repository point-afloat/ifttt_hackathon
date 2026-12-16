// Your own automations: "if this happens, then do that". Pure logic, no DOM.
// The app turns what happens into AppEvents, asks which applets match, and carries out their actions.

import type { Shape } from './shapes'

export type Trigger =
  /** A door is opened (any door, or one in particular), optionally only if its chocolate is small. */
  | { kind: 'door-opened'; door: number | 'any'; maxMm: number | null }
  | { kind: 'condition-done' }
  | { kind: 'button'; label: string }
  | { kind: 'drawn'; shape: Shape | 'any' }
  | { kind: 'wrong-answer' }
  | { kind: 'night-shift'; dark: boolean }

export type Action =
  | { kind: 'say'; text: string }
  | { kind: 'sprinkles' }
  | { kind: 'shake' }
  | { kind: 'toggle-night' }
  | { kind: 'outbox'; channel: 'email' | 'webhook'; text: string }
  | { kind: 'complete-conditions' }
  | { kind: 'press-button'; label: string }
  | { kind: 'open-door' }

export interface Applet {
  id: string
  enabled: boolean
  trigger: Trigger
  actions: Action[]
}

/** Something that happened in the app. */
export type AppEvent =
  | { type: 'door-opened'; door: number; mm: number }
  | { type: 'condition-done'; condition: string }
  | { type: 'button'; label: string }
  | { type: 'drawn'; shape: Shape | 'unknown' }
  | { type: 'wrong-answer' }
  | { type: 'night-shift'; dark: boolean }

/** How many applets may trigger one another in a row before the chain is cut off. */
export const MAX_CHAIN = 6

export function matches(trigger: Trigger, event: AppEvent): boolean {
  switch (trigger.kind) {
    case 'door-opened':
      return (
        event.type === 'door-opened' &&
        (trigger.door === 'any' || trigger.door === event.door) &&
        (trigger.maxMm === null || event.mm <= trigger.maxMm)
      )
    case 'condition-done':
      return event.type === 'condition-done'
    case 'button':
      return event.type === 'button' && event.label === trigger.label
    case 'drawn':
      return (
        event.type === 'drawn' &&
        event.shape !== 'unknown' &&
        (trigger.shape === 'any' || trigger.shape === event.shape)
      )
    case 'wrong-answer':
      return event.type === 'wrong-answer'
    case 'night-shift':
      return event.type === 'night-shift' && event.dark === trigger.dark
  }
}

/**
 * The applets that should run for this event. `chain` lists the applets that have already run in
 * this chain of events: none of them runs again, and a chain stops after MAX_CHAIN applets, so a
 * ring of applets that trigger each other can never loop forever.
 */
export function findMatches(applets: Applet[], event: AppEvent, chain: string[]): Applet[] {
  if (chain.length >= MAX_CHAIN) return []
  return applets.filter((a) => a.enabled && !chain.includes(a.id) && matches(a.trigger, event))
}

// ---- Words ----

export function describeTrigger(t: Trigger): string {
  switch (t.kind) {
    case 'door-opened': {
      const which = t.door === 'any' ? 'any door' : `door ${t.door}`
      const small = t.maxMm === null ? '' : ` with a chocolate of at most ${t.maxMm} mm`
      return `${which} is opened${small}`
    }
    case 'condition-done':
      return 'a condition is completed'
    case 'button':
      return `I press "${t.label}"`
    case 'drawn':
      return t.shape === 'any' ? 'I draw a shape' : `I draw a ${t.shape}`
    case 'wrong-answer':
      return 'I pick a wrong answer'
    case 'night-shift':
      return t.dark ? 'night shift starts' : 'day shift starts'
  }
}

export function describeAction(a: Action): string {
  switch (a.kind) {
    case 'say':
      return `the helper says "${a.text}"`
    case 'sprinkles':
      return 'sprinkles fall'
    case 'shake':
      return 'the page shakes'
    case 'toggle-night':
      return 'night shift is switched'
    case 'outbox':
      return `a mock ${a.channel} is sent: "${a.text}"`
    case 'complete-conditions':
      return "this door's conditions are completed"
    case 'press-button':
      return `"${a.label}" is pressed`
    case 'open-door':
      return 'the door is opened'
  }
}

export const describeApplet = (a: Applet) =>
  `If ${describeTrigger(a.trigger)}, then ${a.actions.map(describeAction).join(', then ')}.`

// ---- Starter applets and storage ----

export const defaultApplets = (): Applet[] => [
  {
    id: 'starter-sigh',
    enabled: true,
    trigger: { kind: 'button', label: 'Sigh' },
    actions: [{ kind: 'say', text: 'The helper sighs with you. Together, softly.' }],
  },
  {
    id: 'starter-tiny',
    enabled: true,
    trigger: { kind: 'door-opened', door: 'any', maxMm: 10 },
    actions: [
      { kind: 'outbox', channel: 'email', text: 'Dear chocolatier: that was tiny. Regards.' },
      { kind: 'shake' },
    ],
  },
  {
    id: 'starter-circle',
    enabled: false,
    trigger: { kind: 'drawn', shape: 'circle' },
    actions: [{ kind: 'sprinkles' }, { kind: 'say', text: 'A perfect circle. Nobody asked.' }],
  },
]

const TRIGGERS = ['door-opened', 'condition-done', 'button', 'drawn', 'wrong-answer', 'night-shift']
const ACTIONS = [
  'say', 'sprinkles', 'shake', 'toggle-night', 'outbox', 'complete-conditions', 'press-button', 'open-door',
]

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null

/** A loose check that a stored applet looks like one. Anything else is thrown away. */
function looksLikeApplet(x: unknown): x is Applet {
  if (!isRecord(x) || typeof x.id !== 'string' || typeof x.enabled !== 'boolean') return false
  if (!isRecord(x.trigger) || !TRIGGERS.includes(String(x.trigger.kind))) return false
  return (
    Array.isArray(x.actions) &&
    x.actions.length > 0 &&
    x.actions.every((a) => isRecord(a) && ACTIONS.includes(String(a.kind)))
  )
}

export function parseApplets(raw: string | null): Applet[] | null {
  if (!raw) return null
  try {
    const data: unknown = JSON.parse(raw)
    return Array.isArray(data) && data.every(looksLikeApplet) ? data : null
  } catch {
    return null
  }
}

const KEY = 'advent-contraption:applets:v1'

export function loadApplets(): Applet[] {
  try {
    return parseApplets(localStorage.getItem(KEY)) ?? defaultApplets()
  } catch {
    return defaultApplets()
  }
}

export function saveApplets(applets: Applet[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(applets))
  } catch {
    // Storage may be unavailable; the applets still work for this visit.
  }
}

export const newAppletId = () => `applet-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`
