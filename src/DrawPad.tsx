import { useEffect, useRef, useState } from 'react'
import { type Point, type Shape, recognizeShape } from './engine/shapes'

/** A canvas you draw on with the mouse (or a finger). One stroke, then it names what you drew. */
export default function DrawPad({
  target,
  onDrawn,
}: {
  target: Shape
  onDrawn: (shape: Shape | 'unknown') => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const points = useRef<Point[]>([])
  const drawing = useRef(false)
  const clearTimer = useRef<number | undefined>(undefined)
  const [message, setMessage] = useState(`Draw a ${target} here.`)

  useEffect(() => () => window.clearTimeout(clearTimer.current), [])

  const clear = () => {
    const c = canvas.current
    c?.getContext('2d')?.clearRect(0, 0, c.width, c.height)
  }

  // Mouse position inside the canvas, in the canvas' own pixels.
  const at = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const c = canvas.current!
    const r = c.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height }
  }

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    window.clearTimeout(clearTimer.current)
    clear()
    drawing.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = at(e)
    points.current = [p]
    const g = e.currentTarget.getContext('2d')
    if (g) {
      g.lineWidth = 4
      g.lineCap = 'round'
      g.lineJoin = 'round'
      g.strokeStyle = '#ffd166'
      g.shadowColor = '#ffd166'
      g.shadowBlur = 10
      g.beginPath()
      g.moveTo(p.x, p.y)
    }
    setMessage('…')
  }

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    const p = at(e)
    points.current.push(p)
    const g = e.currentTarget.getContext('2d')
    if (g) {
      g.lineTo(p.x, p.y)
      g.stroke()
    }
  }

  const onUp = () => {
    if (!drawing.current) return
    drawing.current = false
    const shape = recognizeShape(points.current)
    setMessage(
      shape === target
        ? `Perfect. A very ${target}.`
        : shape === 'unknown'
          ? 'That is… something. Try again.'
          : `That is a ${shape}, not a ${target}.`,
    )
    onDrawn(shape)
    clearTimer.current = window.setTimeout(clear, 1000)
  }

  return (
    <div className="minigame">
      <canvas
        ref={canvas}
        className="drawpad"
        width={340}
        height={190}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => {
          drawing.current = false
        }}
        aria-label={`Drawing pad: draw a ${target}`}
      />
      <p>{message}</p>
    </div>
  )
}
