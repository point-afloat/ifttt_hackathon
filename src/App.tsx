import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { BUTTONS } from './engine/buttons'
import { type Door, generateDoors } from './engine/doors'
import {
  type Gate,
  type GateEvent,
  type MiniGame,
  describeGate,
  initGate,
  isReady,
  stepGate,
} from './engine/gates'
import { mulberry32, shuffle } from './engine/rng'
import { freshSession, loadSession, saveSession } from './engine/storage'
import RunawayButton from './RunawayButton'
import TicTacToe from './TicTacToe'
import './App.css'

// Runs once per page load, so it counts exactly one reload.
const session = loadSession()

type Action = { type: 'event'; event: GateEvent } | { type: 'start'; door: Door | null }

const startGates = (door: Door | null): Gate[] => (door ? door.gates.map(initGate) : [])

/** Only the current door has live gates; opening it starts fresh gates for the next one. */
function gatesReducer(state: Gate[], action: Action): Gate[] {
  if (action.type === 'start') return startGates(action.door)
  const stepped = state.map((g) => stepGate(g, action.event))
  return stepped.some((g, i) => g !== state[i]) ? stepped : state
}

/** Doors are opened strictly in order: the current door is the lowest one still closed. */
const currentDoor = (doors: Door[], opened: Set<number>) =>
  doors.find((d) => !opened.has(d.number)) ?? null

const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches

export default function App() {
  const [seed, setSeed] = useState(session.seed)
  const [opened, setOpened] = useState<Set<number>>(new Set(session.opened))
  const [lastOpened, setLastOpened] = useState<number | null>(null)
  const [dark, setDark] = useState(prefersDark)
  const [text, setText] = useState('')
  const [shaking, setShaking] = useState(false)
  const [regrets, setRegrets] = useState<string[]>([])
  const doors = useMemo(() => generateDoors(seed), [seed])
  const buttons = useMemo(() => shuffle(BUTTONS, mulberry32(seed)), [seed])
  const current = currentDoor(doors, opened)
  const currentNumber = current?.number ?? 0
  const [gates, dispatch] = useReducer(gatesReducer, current, startGates)
  const lastInput = useRef(0)
  const reloadsRef = useRef(session.reloads)
  const reloadBaseRef = useRef(session.doorStartReloads)
  const hoverStart = useRef<number | null>(null)

  // Persist the session whenever the board or the opened doors change.
  useEffect(() => {
    saveSession({
      seed,
      opened: [...opened],
      reloads: reloadsRef.current,
      doorStartReloads: reloadBaseRef.current,
    })
  }, [seed, opened])

  // Reload gates count the reloads since this door became current.
  useEffect(() => {
    const total = reloadsRef.current - reloadBaseRef.current
    dispatch({ type: 'event', event: { type: 'reload', total } })
  }, [seed, currentNumber])

  // A new door starts from the current window size.
  useEffect(() => {
    dispatch({ type: 'event', event: { type: 'resize', width: window.innerWidth } })
  }, [seed, currentNumber])

  // Theme: apply it, and tell the gates about it (a new door starts from the current theme).
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    dispatch({ type: 'event', event: { type: 'theme', dark } })
  }, [dark, seed, currentNumber])

  // Time, idleness, and tab visibility.
  useEffect(() => {
    const touch = () => {
      lastInput.current = Date.now()
    }
    touch() // the page just loaded: that counts as the last input
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll'] as const
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }))
    const onVisibility = () =>
      dispatch({ type: 'event', event: { type: 'visibility', hidden: document.hidden } })
    document.addEventListener('visibilitychange', onVisibility)
    const onResize = () =>
      dispatch({ type: 'event', event: { type: 'resize', width: window.innerWidth } })
    window.addEventListener('resize', onResize)
    const onScroll = () => {
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      dispatch({ type: 'event', event: { type: 'scroll', atBottom } })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key.length === 1) dispatch({ type: 'event', event: { type: 'key', key: e.key } })
    }
    window.addEventListener('keydown', onKey)
    const timer = window.setInterval(() => {
      const now = Date.now()
      const hoverMs = hoverStart.current === null ? 0 : now - hoverStart.current
      dispatch({
        type: 'event',
        event: { type: 'tick', now, idleMs: now - lastInput.current, hoverMs },
      })
    }, 250)
    return () => {
      events.forEach((e) => window.removeEventListener(e, touch))
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('keydown', onKey)
      window.clearInterval(timer)
    }
  }, [])

  const clickDoor = (e: React.MouseEvent) => {
    hoverStart.current = null // clicking breaks a hover
    dispatch({ type: 'event', event: { type: 'click', now: Date.now(), shift: e.shiftKey } })
  }

  const onText = (value: string) => {
    setText(value)
    dispatch({ type: 'event', event: { type: 'text', text: value } })
  }

  const pressButton = (label: string) => {
    const button = BUTTONS.find((b) => b.label === label)
    if (!button) return
    setRegrets((prev) => [button.message, ...prev].slice(0, 3))
    if (button.effect === 'dark') setDark((d) => !d)
    if (button.effect === 'shake') {
      setShaking(true)
      window.setTimeout(() => setShaking(false), 600)
    }
    dispatch({ type: 'event', event: { type: 'button', label } })
  }

  const winMinigame = (game: MiniGame) =>
    dispatch({ type: 'event', event: { type: 'minigame-won', game } })

  const openDoor = () => {
    if (!current || !isReady(gates)) return
    const next = new Set(opened).add(current.number)
    reloadBaseRef.current = reloadsRef.current
    setOpened(next)
    setLastOpened(current.number)
    setText('')
    dispatch({ type: 'start', door: currentDoor(doors, next) })
  }

  const reshuffle = () => {
    const next = freshSession()
    reloadsRef.current = 0
    reloadBaseRef.current = 0
    setSeed(next.seed)
    setOpened(new Set())
    setLastOpened(null)
    setText('')
    dispatch({ type: 'start', door: generateDoors(next.seed)[0] })
  }

  const hasTextInput = gates.some(
    (g) => (g.spec.kind === 'phrase' || g.spec.kind === 'answer') && !g.done,
  )
  const doneCount = gates.filter((g) => g.done).length

  return (
    <main className="app">
      <header>
        <h1>Advent Contraption</h1>
        <p>
          One door at a time, each with its own absurd conditions.
          {' '}{opened.size} / 24 opened. Board #{seed}.
        </p>
        <div className="actions">
          <button onClick={() => setDark((d) => !d)}>{dark ? 'Lights on' : 'Lights off'}</button>
          <button onClick={reshuffle}>Start over</button>
        </div>
      </header>

      {lastOpened !== null && (
        <p className="last-opened" aria-live="polite">
          Door {lastOpened} opened. The chocolate was smaller than you had hoped.
        </p>
      )}

      <section className={`stage ${shaking ? 'shake' : ''}`} aria-label="Current door">
        {current ? (
          <>
            <button
              className="current-door"
              onClick={clickDoor}
              onContextMenu={(e) => {
                e.preventDefault()
                dispatch({ type: 'event', event: { type: 'context-menu' } })
              }}
              onPointerEnter={() => {
                hoverStart.current = Date.now()
              }}
              onPointerLeave={() => {
                hoverStart.current = null
              }}
              aria-label={`Door ${current.number}`}
            >
              <span className="num">{current.number}</span>
              <small>{doneCount} / {gates.length} conditions met</small>
            </button>

            <div className="panel">
              <h2>Door {current.number} wants:</h2>
              <ul className="checklist">
                {gates.map((g, i) => (
                  <li key={i} className={g.done ? 'done' : ''}>
                    <span>{g.done ? '✔' : '○'} {describeGate(g.spec)}</span>
                    <progress value={g.done ? g.target : g.progress} max={g.target} />
                  </li>
                ))}
              </ul>
              {gates.map((g, i) =>
                g.spec.kind === 'minigame' && !g.done ? (
                  <div key={`${current.number}-${i}`}>
                    {g.spec.game === 'tictactoe' ? (
                      <TicTacToe onWin={() => winMinigame('tictactoe')} />
                    ) : (
                      <RunawayButton onWin={() => winMinigame('runaway')} />
                    )}
                  </div>
                ) : null,
              )}
              {hasTextInput && (
                <input
                  className="phrase"
                  value={text}
                  onChange={(e) => onText(e.target.value)}
                  placeholder="Type here"
                  aria-label="Answer for this door"
                />
              )}
              <button className="open-button" disabled={!isReady(gates)} onClick={openDoor}>
                Open door
              </button>
            </div>
          </>
        ) : (
          <div className="panel">
            <h2>All 24 doors opened.</h2>
            <p>The calendar is complete. You may now feel however you feel about it.</p>
          </div>
        )}
      </section>

      <section className="buttons" aria-label="Buttons">
        <h2>Buttons</h2>
        <div className="button-grid">
          {buttons.map((b) => (
            <button key={b.label} onClick={() => pressButton(b.label)}>
              {b.label}
            </button>
          ))}
        </div>
        <ul className="regrets" aria-live="polite">
          {regrets.map((m, i) => (
            <li key={`${i}-${m}`}>{m}</li>
          ))}
        </ul>
      </section>
      <footer className="fine-print">
        <h2>Fine print</h2>
        <p>
          By opening a door you accept that the chocolate behind it may be smaller, older, or
          shaped differently than the one in your imagination. The calendar accepts no liability
          for expectations, hopes, or anticipation, whether raised or lowered. Scroll on.
        </p>
        <p>The very bottom of this page is, as promised, the very bottom of this page.</p>
      </footer>
    </main>
  )
}
