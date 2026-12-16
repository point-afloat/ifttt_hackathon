import { useState } from 'react'
import {
  type Action,
  type Applet,
  type Trigger,
  describeApplet,
  newAppletId,
} from './engine/applets'
import { BUTTONS } from './engine/buttons'
import { SHAPES } from './engine/shapes'

export interface ActivityEntry {
  id: number
  text: string
}
export interface OutboxEntry {
  id: number
  channel: string
  text: string
  at: string
}

const TRIGGER_LABELS: Record<Trigger['kind'], string> = {
  'door-opened': 'A door is opened',
  'condition-done': 'A condition is completed',
  button: 'A button is pressed',
  drawn: 'I draw a shape',
  'wrong-answer': 'I pick a wrong answer',
  'night-shift': 'The shift changes (night or day)',
}

const ACTION_LABELS: Record<Action['kind'], string> = {
  say: 'The helper says…',
  sprinkles: 'Sprinkles fall',
  shake: 'The page shakes',
  'toggle-night': 'Switch night or day shift',
  outbox: 'Send a mock email or webhook',
  'complete-conditions': "Complete this door's conditions",
  'press-button': 'Press a button',
  'open-door': 'Open the door',
}

interface ActionDraft {
  kind: Action['kind']
  text: string
  channel: 'email' | 'webhook'
  label: string
}

const newDraft = (): ActionDraft => ({ kind: 'say', text: '', channel: 'email', label: BUTTONS[0].label })

const MAX_ACTIONS = 3

export default function Automations({
  applets,
  activity,
  outbox,
  onAdd,
  onToggle,
  onDelete,
  onTest,
}: {
  applets: Applet[]
  activity: ActivityEntry[]
  outbox: OutboxEntry[]
  onAdd: (a: Applet) => void
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  onTest: (a: Applet) => void
}) {
  // The "if this" half
  const [kind, setKind] = useState<Trigger['kind']>('button')
  const [door, setDoor] = useState('any')
  const [maxMm, setMaxMm] = useState('')
  const [label, setLabel] = useState(BUTTONS[0].label)
  const [shape, setShape] = useState('any')
  const [dark, setDark] = useState('true')
  // The "then that" half
  const [actions, setActions] = useState<ActionDraft[]>([newDraft()])

  const buildTrigger = (): Trigger => {
    switch (kind) {
      case 'door-opened': {
        const mm = parseInt(maxMm, 10)
        return {
          kind,
          door: door === 'any' ? 'any' : Number(door),
          maxMm: Number.isFinite(mm) && mm > 0 ? mm : null,
        }
      }
      case 'button':
        return { kind, label }
      case 'drawn':
        return { kind, shape: shape === 'any' ? 'any' : (shape as (typeof SHAPES)[number]) }
      case 'night-shift':
        return { kind, dark: dark === 'true' }
      case 'condition-done':
      case 'wrong-answer':
        return { kind }
    }
  }

  const buildAction = (d: ActionDraft): Action => {
    switch (d.kind) {
      case 'say':
        return { kind: 'say', text: d.text.trim() || 'Hmm.' }
      case 'outbox':
        return { kind: 'outbox', channel: d.channel, text: d.text.trim() || 'Something happened.' }
      case 'press-button':
        return { kind: 'press-button', label: d.label }
      default:
        return { kind: d.kind } as Action
    }
  }

  const draft: Applet = {
    id: 'draft',
    enabled: true,
    trigger: buildTrigger(),
    actions: actions.map(buildAction),
  }

  const setAction = (i: number, patch: Partial<ActionDraft>) =>
    setActions((prev) => prev.map((a, j) => (j === i ? { ...a, ...patch } : a)))

  const create = () => {
    onAdd({ ...draft, id: newAppletId() })
    setActions([newDraft()])
  }

  return (
    <>
      <section className="plate applets" aria-label="My applets">
        <h2><span className="chip">My applets</span></h2>
        {applets.length === 0 && <p className="muted">No applets yet. Build one.</p>}
        <ul className="applet-list">
          {applets.map((a) => (
            <li key={a.id} className={`applet-card ${a.enabled ? '' : 'off'}`}>
              <p>{describeApplet(a)}</p>
              <div className="applet-buttons">
                <button onClick={() => onToggle(a.id)} aria-pressed={a.enabled}>
                  {a.enabled ? 'On' : 'Off'}
                </button>
                <button onClick={() => onTest(a)}>Test</button>
                <button onClick={() => onDelete(a.id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="plate blueprint builder" aria-label="Build an applet">
        <h2><span className="chip">Build an applet</span></h2>

        <div className="builder-block">
          <span className="builder-tag">IF</span>
          <select className="field" value={kind} onChange={(e) => setKind(e.target.value as Trigger['kind'])} aria-label="If this">
            {(Object.keys(TRIGGER_LABELS) as Trigger['kind'][]).map((k) => (
              <option key={k} value={k}>{TRIGGER_LABELS[k]}</option>
            ))}
          </select>
          {kind === 'door-opened' && (
            <div className="builder-row">
              <select className="field" value={door} onChange={(e) => setDoor(e.target.value)} aria-label="Which door">
                <option value="any">any door</option>
                {Array.from({ length: 24 }, (_, i) => (
                  <option key={i} value={i + 1}>door {i + 1}</option>
                ))}
              </select>
              <input
                className="field"
                type="number"
                min={1}
                placeholder="chocolate at most … mm (optional)"
                value={maxMm}
                onChange={(e) => setMaxMm(e.target.value)}
                aria-label="Only if the chocolate is at most this many millimetres"
              />
            </div>
          )}
          {kind === 'button' && (
            <select className="field" value={label} onChange={(e) => setLabel(e.target.value)} aria-label="Which button">
              {BUTTONS.map((b) => <option key={b.label} value={b.label}>{b.label}</option>)}
            </select>
          )}
          {kind === 'drawn' && (
            <select className="field" value={shape} onChange={(e) => setShape(e.target.value)} aria-label="Which shape">
              <option value="any">any shape</option>
              {SHAPES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          )}
          {kind === 'night-shift' && (
            <select className="field" value={dark} onChange={(e) => setDark(e.target.value)} aria-label="Which shift">
              <option value="true">night shift starts</option>
              <option value="false">day shift starts</option>
            </select>
          )}
        </div>

        <div className="builder-block">
          <span className="builder-tag then">THEN</span>
          {actions.map((a, i) => (
            <div key={i} className="builder-action">
              <div className="builder-row">
                <select className="field" value={a.kind} onChange={(e) => setAction(i, { kind: e.target.value as Action['kind'] })} aria-label={`Action ${i + 1}`}>
                  {(Object.keys(ACTION_LABELS) as Action['kind'][]).map((k) => (
                    <option key={k} value={k}>{ACTION_LABELS[k]}</option>
                  ))}
                </select>
                {actions.length > 1 && (
                  <button className="mini" onClick={() => setActions((p) => p.filter((_, j) => j !== i))} aria-label={`Remove action ${i + 1}`}>✕</button>
                )}
              </div>
              {a.kind === 'say' && (
                <input className="field" placeholder="What should the helper say?" value={a.text} onChange={(e) => setAction(i, { text: e.target.value })} aria-label="What the helper says" />
              )}
              {a.kind === 'outbox' && (
                <div className="builder-row">
                  <select className="field narrow" value={a.channel} onChange={(e) => setAction(i, { channel: e.target.value as 'email' | 'webhook' })} aria-label="Channel">
                    <option value="email">email</option>
                    <option value="webhook">webhook</option>
                  </select>
                  <input className="field" placeholder="Message" value={a.text} onChange={(e) => setAction(i, { text: e.target.value })} aria-label="Message" />
                </div>
              )}
              {a.kind === 'press-button' && (
                <select className="field" value={a.label} onChange={(e) => setAction(i, { label: e.target.value })} aria-label="Which button to press">
                  {BUTTONS.map((b) => <option key={b.label} value={b.label}>{b.label}</option>)}
                </select>
              )}
            </div>
          ))}
          {actions.length < MAX_ACTIONS && (
            <button className="mini add" onClick={() => setActions((p) => [...p, newDraft()])}>+ another action</button>
          )}
        </div>

        <p className="preview">{describeApplet(draft)}</p>
        <button className="open-button" onClick={create}>Create applet</button>
      </section>

      <section className="plate activity" aria-label="Activity">
        <h2><span className="chip">Activity</span></h2>
        <ul className="log" aria-live="polite">
          {activity.length === 0 && <li className="muted">Nothing has run yet. Go and press something.</li>}
          {activity.map((e) => <li key={e.id}>{e.text}</li>)}
        </ul>
        <h2><span className="chip">Outbox</span></h2>
        <ul className="log mail">
          {outbox.length === 0 && <li className="muted">No mail. Nobody is complaining. Yet.</li>}
          {outbox.map((m) => (
            <li key={m.id}>
              <b>{m.channel}</b> <span className="muted">{m.at}</span>
              <br />
              {m.text}
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
