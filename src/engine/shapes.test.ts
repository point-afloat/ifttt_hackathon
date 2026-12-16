import { describe, expect, it } from 'vitest'
import { type Point, type Shape, SHAPES, recognizeShape } from './shapes'
import { type Rng, mulberry32 } from './rng'

// ---- Synthetic hand-drawn strokes ----

/** Round off every corner of a closed polygon once (cuts 10% off each side). */
function chaikin(poly: Point[]): Point[] {
  const out: Point[] = []
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    out.push({ x: 0.9 * a.x + 0.1 * b.x, y: 0.9 * a.y + 0.1 * b.y })
    out.push({ x: 0.1 * a.x + 0.9 * b.x, y: 0.1 * a.y + 0.9 * b.y })
  }
  return out
}

function polygonVertices(sides: number, radius: number): Point[] {
  return Array.from({ length: sides }, (_, i) => {
    // A square's vertices sit at 45 degrees so its sides are axis-aligned.
    const angle = (2 * Math.PI * i) / sides + (sides === 4 ? Math.PI / 4 : -Math.PI / 2)
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) }
  })
}

/** A closed outline as a dense polyline. */
function outline(shape: Shape, size: number, ellipse: number, rounded: boolean): Point[] {
  if (shape === 'circle') {
    return Array.from({ length: 400 }, (_, i) => {
      const a = (2 * Math.PI * i) / 400
      return { x: size * Math.cos(a), y: size * ellipse * Math.sin(a) }
    })
  }
  let poly = polygonVertices(shape === 'square' ? 4 : 3, size).map((p) => ({ x: p.x, y: p.y * ellipse }))
  if (rounded) poly = chaikin(poly)
  const dense: Point[] = []
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    for (let k = 0; k < 40; k++) {
      dense.push({ x: a.x + ((b.x - a.x) * k) / 40, y: a.y + ((b.y - a.y) * k) / 40 })
    }
  }
  return dense
}

/** A wobbly, rotated, imperfectly closed stroke starting anywhere on the outline. */
function drawn(shape: Shape, rng: Rng): Point[] {
  const size = 60 + rng() * 120
  const ellipse = 0.8 + rng() * 0.2
  const base = outline(shape, size, ellipse, rng() < 0.7)
  const rot = rng() * Math.PI * 2
  const cos = Math.cos(rot)
  const sin = Math.sin(rot)
  const dir = rng() < 0.5 ? 1 : -1
  const start = Math.floor(rng() * base.length)
  // Stop a little short of the start, or overshoot a little past it.
  const coverage = 0.93 + rng() * 0.14
  const count = 40 + Math.floor(rng() * 100)
  const noise = 1 + rng() * 2
  const cx = 300 + rng() * 100
  const cy = 300 + rng() * 100
  const stroke: Point[] = []
  for (let i = 0; i < count; i++) {
    const t = (i / (count - 1)) * coverage * base.length
    const idx = (start + dir * Math.floor(t) + base.length * 3) % base.length
    const p = base[idx]
    stroke.push({
      x: cx + p.x * cos - p.y * sin + (rng() - 0.5) * 2 * noise,
      y: cy + p.x * sin + p.y * cos + (rng() - 0.5) * 2 * noise,
    })
  }
  return stroke
}

describe('recognizeShape', () => {
  for (const shape of SHAPES) {
    it(`recognises hand-drawn ${shape}s of any size, rotation and direction`, () => {
      const rng = mulberry32(shape.length * 1000 + 7)
      const trials = 300
      let right = 0
      const wrong: Record<string, number> = {}
      for (let i = 0; i < trials; i++) {
        let reason = ''
        const got = recognizeShape(drawn(shape, rng), (r) => (reason = r))
        if (got === shape) right++
        else {
          const key = got === 'unknown' ? `unknown: ${reason}` : got
          wrong[key] = (wrong[key] ?? 0) + 1
        }
      }
      expect(right / trials, JSON.stringify(wrong)).toBeGreaterThanOrEqual(0.95)
    })
  }

  it('does not mistake scribbles, lines and open curves for a shape', () => {
    const rng = mulberry32(99)
    const cases: Record<string, Point[]> = {
      line: Array.from({ length: 60 }, (_, i) => ({ x: i * 4, y: 50 + (rng() - 0.5) * 3 })),
      wave: Array.from({ length: 80 }, (_, i) => ({ x: i * 4, y: 60 * Math.sin(i / 6) })),
      zigzag: Array.from({ length: 80 }, (_, i) => ({ x: i * 4, y: (Math.floor(i / 10) % 2 ? 80 : 0) + (i % 10) * 3 })),
      openArc: Array.from({ length: 60 }, (_, i) => {
        const a = (i / 59) * Math.PI * 1.4
        return { x: 100 * Math.cos(a), y: 100 * Math.sin(a) }
      }),
      walk: (() => {
        const pts: Point[] = [{ x: 0, y: 0 }]
        for (let i = 0; i < 120; i++) {
          const p = pts[pts.length - 1]
          pts.push({ x: p.x + (rng() - 0.5) * 30, y: p.y + (rng() - 0.5) * 30 })
        }
        return pts
      })(),
      dot: Array.from({ length: 30 }, () => ({ x: 100 + rng() * 3, y: 100 + rng() * 3 })),
      tooFew: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }],
    }
    for (const [name, pts] of Object.entries(cases)) {
      expect({ name, got: recognizeShape(pts) }).toEqual({ name, got: 'unknown' })
    }
  })

  it('does not call a figure eight or a doubled loop a single shape', () => {
    const eight: Point[] = Array.from({ length: 120 }, (_, i) => {
      const a = (i / 119) * Math.PI * 2
      return { x: 100 * Math.sin(a), y: 100 * Math.sin(a) * Math.cos(a) }
    })
    expect(recognizeShape(eight)).toBe('unknown')
    const twice: Point[] = Array.from({ length: 160 }, (_, i) => {
      const a = (i / 159) * Math.PI * 4
      return { x: 100 * Math.cos(a), y: 100 * Math.sin(a) }
    })
    expect(recognizeShape(twice)).toBe('unknown')
  })
})
