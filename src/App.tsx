import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { BUTTONS } from './engine/buttons'
import { type Door, chocolateMm, generateDoors } from './engine/doors'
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
import DrawPad from './DrawPad'
import Lights from './Lights'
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

interface Sprinkle {
  id: number
  left: number
  delay: number
  duration: number
  spin: number
  color: string
}
const SPRINKLE_COLORS = ['#ff4d6d', '#ffd166', '#3ddc97', '#4cc9f0', '#c77dff', '#ffffff', '#ff8a3d']

const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches

export default function App() {
  const [seed, setSeed] = useState(session.seed)
  const [opened, setOpened] = useState<Set<number>>(new Set(session.opened))
  const [lastOpened, setLastOpened] = useState<number | null>(null)
  /** The door that is swinging open right now, before the calendar moves on. */
  const [opening, setOpening] = useState<number | null>(null)
  const [dark, setDark] = useState(prefersDark)
  const [text, setText] = useState('')
  const [shaking, setShaking] = useState(false)
  const [regrets, setRegrets] = useState<string[]>([])
  const [sprinkles, setSprinkles] = useState<Sprinkle[]>([])
  const doors = useMemo(() => generateDoors(seed), [seed])
  const buttons = useMemo(() => shuffle(BUTTONS, mulberry32(seed)), [seed])
  const current = currentDoor(doors, opened)
  const currentNumber = current?.number ?? 0
  const [gates, dispatch] = useReducer(gatesReducer, current, startGates)
  const lastInput = useRef(0)
  const reloadsRef = useRef(session.reloads)
  const reloadBaseRef = useRef(session.doorStartReloads)
  const hoverStart = useRef<number | null>(null)
  const openingTimer = useRef<number | undefined>(undefined)

  // Don't leave a pending door-opening behind if the page goes away.
  useEffect(() => () => window.clearTimeout(openingTimer.current), [])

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
      window.removeEventListener('keydown', onKey)
      window.clearInterval(timer)
    }
  }, [])

  const onFinePrintScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const box = e.currentTarget
    const atBottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 4
    dispatch({ type: 'event', event: { type: 'scroll', atBottom } })
  }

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
    if (button.effect === 'sprinkles') {
      const stamp = Date.now()
      setSprinkles(
        Array.from({ length: 110 }, (_, i) => ({
          id: stamp + i,
          left: Math.random() * 100,
          delay: Math.random() * 1.1,
          duration: 2.2 + Math.random() * 1.8,
          spin: Math.round(Math.random() * 900 - 450),
          color: SPRINKLE_COLORS[i % SPRINKLE_COLORS.length],
        })),
      )
      window.setTimeout(() => setSprinkles([]), 4600)
    }
    if (button.effect === 'shake') {
      setShaking(true)
      window.setTimeout(() => setShaking(false), 600)
    }
    dispatch({ type: 'event', event: { type: 'button', label } })
  }

  const answer = (spec: { answer: string }, value: string) => {
    if (value !== spec.answer) setRegrets((prev) => ['Wrong. The chocolate is still tiny.', ...prev].slice(0, 3))
    dispatch({ type: 'event', event: { type: 'choice', value } })
  }

  const winMinigame = (game: MiniGame) =>
    dispatch({ type: 'event', event: { type: 'minigame-won', game } })

  const openDoor = () => {
    if (!current || !isReady(gates) || opening !== null) return
    const number = current.number
    const next = new Set(opened).add(number)
    setOpening(number)
    // Let the door swing open and show the chocolate, then move on to the next door.
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    openingTimer.current = window.setTimeout(
      () => {
        reloadBaseRef.current = reloadsRef.current
        setOpened(next)
        setLastOpened(number)
        setOpening(null)
        setText('')
        dispatch({ type: 'start', door: currentDoor(doors, next) })
      },
      reduced ? 500 : 2600,
    )
  }

  const reshuffle = () => {
    window.clearTimeout(openingTimer.current)
    setOpening(null)
    const next = freshSession()
    reloadsRef.current = 0
    reloadBaseRef.current = 0
    setSeed(next.seed)
    setOpened(new Set())
    setLastOpened(null)
    setText('')
    dispatch({ type: 'start', door: generateDoors(next.seed)[0] })
  }

  const imprint = gates.find((g) => g.spec.kind === 'imprint' && !g.done)?.spec
  const hasTextInput = gates.some((g) => g.spec.kind === 'phrase' && !g.done)
  const doneCount = gates.filter((g) => g.done).length

  const helperSays =
    lastOpened !== null
      ? `Boss! Door ${lastOpened} is open. The chocolate: ${chocolateMm(seed, lastOpened)} mm. A masterpiece of smallness.`
      : current
        ? `Boss, door ${current.number} needs your genius. Please read the blueprint.`
        : 'Boss, all 24 doors are done. Shall I invent a bigger chocolate?'

  return (
    <main className="app">
      <div className="snow" aria-hidden="true" />
      {sprinkles.length > 0 && (
        <div className="sprinkles" aria-hidden="true">
          {sprinkles.map((s) => (
            <i
              key={s.id}
              style={
                {
                  left: `${s.left}%`,
                  animationDelay: `${s.delay}s`,
                  animationDuration: `${s.duration}s`,
                  background: s.color,
                  '--spin': `${s.spin}deg`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
      <Lights className="lights-top" count={44} />
      <Lights className="lights-top second" count={44} />
      <Lights className="lights-bottom" count={44} />

      <div className="promo" aria-hidden="true">
        <div className="promo-track">
          {[0, 1].map((n) => (
            <span key={n}>
              ★ ALL 24 DOORS 100% OFF ★ FREE TINY CHOCOLATE WITH EVERY DOOR ★ GENIUS INVENTIONS
              INSIDE ★ NO REFUNDS ON EXPECTATIONS ★ CONDITIONS APPLY ★{' '}
            </span>
          ))}
        </div>
      </div>

      {imprint?.kind === 'imprint' && (
        // Deliberately hard to find: tiny, nearly invisible, no pointer cursor, not focusable.
        <button
          className="imprint"
          style={{ left: `${imprint.x}%`, top: `${imprint.y}%` }}
          onClick={() => dispatch({ type: 'event', event: { type: 'imprint' } })}
          aria-hidden="true"
          tabIndex={-1}
        >
          ©
        </button>
      )}

      <header className="topbar">
        <div className="brand">
          <span className="stamp">Patent pending No. 24</span>
          <h1>Advent Contraption</h1>
          <p className="tagline">Automate tiny chocolate disappointments.</p>
        </div>
        <div
          className="gauge"
          role="img"
          aria-label={`${opened.size} of 24 doors opened`}
        >
          <div className="needle" style={{ transform: `rotate(${-90 + (180 * opened.size) / 24}deg)` }} />
          <span>{opened.size}/24</span>
        </div>
        <div className="actions">
          <span className="pill">Board #{seed}</span>
          <button onClick={() => setDark((d) => !d)}>{dark ? 'Day shift' : 'Night shift'}</button>
          <button onClick={reshuffle}>Start over</button>
        </div>
      </header>

      <div className="workshop">
        <aside className="plate tools" aria-label="Tools">
          <h2><span className="chip">Tool wall</span></h2>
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
          <h2><span className="chip">Fine print</span></h2>
          <div className="fine-print" onScroll={onFinePrintScroll} tabIndex={0} aria-label="Fine print">
            <p>
              By opening a door you accept that the chocolate behind it may be smaller, older, or
              shaped differently than the one in your imagination.
            </p>
            <p>
              The workshop accepts no liability for expectations, hopes, or anticipation, whether
              raised or lowered, by this or any other invention.
            </p>
            <p>
              Gears may turn. Gauges may lie. Pipes may hiss without cause. Any resemblance
              between the chocolate and a promise is purely mechanical.
            </p>
            <p>Scroll on, inventor. The bottom is coming.</p>
            <p>The very bottom of this box is, as promised, the very bottom of this box.</p>
          </div>
        </aside>

        <section className={`stage ${shaking ? 'shake' : ''}`} aria-label="Current door">
          <span className="gear g1" aria-hidden="true">⚙</span>
          <span className="gear g2" aria-hidden="true">⚙</span>
          {current ? (
            <div className={`door-frame ${opening === current.number ? 'opening' : ''}`}>
              <div className="door-lights" aria-hidden="true" />
              <div className="door-inside" aria-hidden={opening !== current.number}>
                <span
                  className="choc"
                  style={{ width: chocolateMm(seed, current.number) * 2, height: chocolateMm(seed, current.number) * 2 }}
                />
                <small>{chocolateMm(seed, current.number)} mm (actual size, roughly)</small>
              </div>
              <button
                className={`current-door ${opening === current.number ? 'swinging' : ''}`}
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
            </div>
          ) : (
            <div className="plate done-plate">
              <h2>All 24 doors opened.</h2>
              <p>The calendar is complete. You may now feel however you feel about it.</p>
            </div>
          )}
        </section>

        <section className="plate panel blueprint" aria-label="Blueprint">
          {current ? (
            <>
              <h2><span className="chip">Blueprint · door {current.number}</span></h2>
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
              {gates.map((g, i) =>
                g.spec.kind === 'draw' && !g.done ? (
                  <DrawPad
                    key={`${current.number}-d${i}`}
                    target={g.spec.shape}
                    onDrawn={(shape) => dispatch({ type: 'event', event: { type: 'drawn', shape } })}
                  />
                ) : null,
              )}
              {gates.map((g, i) =>
                g.spec.kind === 'answer' && !g.done ? (
                  <div key={`${current.number}-q${i}`} className="quiz">
                    {g.spec.choices.map((choice) => (
                      <button key={choice} onClick={() => answer(g.spec as { answer: string }, choice)}>
                        {choice}
                      </button>
                    ))}
                  </div>
                ) : null,
              )}
              {hasTextInput && (
                <input
                  className="phrase"
                  value={text}
                  onChange={(e) => onText(e.target.value)}
                  placeholder="Type here"
                  aria-label="Phrase for this door"
                />
              )}
              <button
                className="open-button"
                disabled={!isReady(gates) || opening !== null}
                onClick={openDoor}
              >
                {opening === current.number ? 'Opening…' : 'Open door'}
              </button>
            </>
          ) : (
            <p>Nothing left to build.</p>
          )}
        </section>
      </div>

      <footer className="helper" aria-live="polite">
        <span className="helper-bot" aria-hidden="true">💡</span>
        <p className="bubble">{helperSays}</p>
      </footer>
    </main>
  )
}
