import { useState } from 'react'

const NEEDED = 3

export default function RunawayButton({ onWin }: { onWin: () => void }) {
  const [caught, setCaught] = useState(0)
  const [pos, setPos] = useState({ x: 40, y: 40 })

  const dodge = () => {
    // It does not always dodge, or nobody could ever finish this.
    if (Math.random() < 0.7) setPos({ x: Math.random() * 80, y: Math.random() * 70 })
  }

  const catchIt = () => {
    const next = caught + 1
    setCaught(next)
    if (next >= NEEDED) onWin()
    else setPos({ x: Math.random() * 80, y: Math.random() * 70 })
  }

  return (
    <div className="minigame">
      <p>Caught {caught} / {NEEDED}</p>
      <div className="runaway-field">
        <button
          className="runaway"
          style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
          onPointerEnter={dodge}
          onClick={catchIt}
        >
          Catch me
        </button>
      </div>
    </div>
  )
}
