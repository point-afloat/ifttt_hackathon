// Recognises a mouse-drawn circle, square or triangle from the points of one stroke.
// Pure maths, no DOM. Works for any size, rotation, start point and drawing direction.

export type Shape = 'circle' | 'square' | 'triangle'
export interface Point {
  x: number
  y: number
}

export const SHAPES: Shape[] = ['circle', 'square', 'triangle']

const RING = 96 // samples around the loop
const WINDOW = 10 // samples on each side when measuring a bend (about 10% of the loop)
const CORNER_DEG = 65 // a bend sharper than this over that window is a corner

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

function pathLength(points: Point[]): number {
  let total = 0
  for (let i = 1; i < points.length; i++) total += dist(points[i - 1], points[i])
  return total
}

/** `n` points spaced evenly along the polyline. */
export function resample(points: Point[], n: number): Point[] {
  const interval = pathLength(points) / (n - 1)
  const out: Point[] = [points[0]]
  if (interval === 0) return Array.from({ length: n }, () => points[0])
  let cur = points[0]
  let idx = 1
  let remaining = interval
  while (out.length < n && idx < points.length) {
    const next = points[idx]
    const d = dist(cur, next)
    if (d >= remaining) {
      const t = remaining / d
      cur = { x: cur.x + (next.x - cur.x) * t, y: cur.y + (next.y - cur.y) * t }
      out.push(cur)
      remaining = interval
    } else {
      remaining -= d
      cur = next
      idx++
    }
  }
  while (out.length < n) out.push(points[points.length - 1])
  return out
}

/** Signed angle (radians) turned between vector a->b and b->c. */
function turn(a: Point, b: Point, c: Point): number {
  const ux = b.x - a.x
  const uy = b.y - a.y
  const vx = c.x - b.x
  const vy = c.y - b.y
  return Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
}

function segmentsCross(a: Point, b: Point, c: Point, d: Point): boolean {
  const side = (p: Point, q: Point, r: Point) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
}

/** Does the closed ring cross itself? Segments that sit close together (jitter) don't count. */
function crossesItself(ring: Point[]): boolean {
  const n = ring.length
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const apart = Math.min(j - i, n - (j - i))
      if (apart <= 4) continue
      if (segmentsCross(ring[i], ring[(i + 1) % n], ring[j], ring[(j + 1) % n])) return true
    }
  }
  return false
}

/** How many separate sharp corners the closed ring has. */
function countCorners(ring: Point[]): number {
  const n = ring.length
  const bends = ring.map((p, i) =>
    Math.abs(turn(ring[(i - WINDOW + n) % n], p, ring[(i + WINDOW) % n])),
  )
  const minGap = Math.floor(n / 8)
  const order = bends.map((_, i) => i).sort((a, b) => bends[b] - bends[a])
  const corners: number[] = []
  for (const i of order) {
    if (bends[i] < (CORNER_DEG * Math.PI) / 180) break
    const apart = corners.every((j) => {
      const d = Math.abs(i - j)
      return Math.min(d, n - d) >= minGap
    })
    if (apart) corners.push(i)
  }
  return corners.length
}

/**
 * People overshoot the start point, or stop short of it. Cut the stroke between the point in its
 * first quarter and the point in its last quarter that lie closest together, so that the loop
 * closes cleanly with no little U-turn at the join.
 */
export function trimOverlap(points: Point[]): Point[] {
  const quarter = Math.max(1, Math.floor(points.length / 4))
  let best = { i: 0, j: points.length - 1, d: Infinity }
  for (let i = 0; i < quarter; i++) {
    for (let j = points.length - quarter; j < points.length; j++) {
      const d = dist(points[i], points[j])
      if (d < best.d) best = { i, j, d }
    }
  }
  return points.slice(best.i, best.j + 1)
}

export function recognizeShape(raw: Point[], why?: (reason: string) => void): Shape | 'unknown' {
  const no = (reason: string): 'unknown' => {
    why?.(reason)
    return 'unknown'
  }
  if (raw.length < 15) return no('too few points')
  const points = trimOverlap(raw)
  if (points.length < 12) return no('too few points after trimming')

  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const width = Math.max(...xs) - Math.min(...xs)
  const height = Math.max(...ys) - Math.min(...ys)
  const big = Math.max(width, height)
  const small = Math.min(width, height)
  if (big < 50 || small / big < 0.4) return no('too small or too flat') // too small, or too much of a line

  // The loop has to (roughly) close.
  if (dist(points[0], points[points.length - 1]) > 0.35 * big) return no('not closed')

  // Close it and spread the samples evenly around it.
  const loop = resample([...points, points[0]], RING + 1).slice(0, RING)

  if (crossesItself(loop)) return no('crosses itself')

  // Where the loop's centre is.
  const cx = loop.reduce((sum, p) => sum + p.x, 0) / RING
  const cy = loop.reduce((sum, p) => sum + p.y, 0) / RING

  // A single loop sweeps once around its own centre, in one direction. (This is sturdier than
  // adding up the turns, which jitter on a small stroke can throw off by whole revolutions.)
  let sweep = 0
  for (let i = 0; i < RING; i++) {
    const a = loop[i]
    const b = loop[(i + 1) % RING]
    let delta = Math.atan2(b.y - cy, b.x - cx) - Math.atan2(a.y - cy, a.x - cx)
    while (delta > Math.PI) delta -= 2 * Math.PI
    while (delta <= -Math.PI) delta += 2 * Math.PI
    sweep += delta
  }
  const revolutions = Math.abs(sweep) / (2 * Math.PI)
  if (revolutions < 0.8 || revolutions > 1.35) return no(`revolutions ${revolutions.toFixed(2)}`)

  const corners = countCorners(loop)
  if (corners === 3) return 'triangle'
  if (corners === 4) return 'square'
  if (corners > 0) return no(`${corners} corners`)

  // No corners: a circle, if it stays about the same distance from its centre.
  const radii = loop.map((p) => Math.hypot(p.x - cx, p.y - cy))
  const mean = radii.reduce((s, r) => s + r, 0) / RING
  const sd = Math.sqrt(radii.reduce((s, r) => s + (r - mean) ** 2, 0) / RING)
  return sd / mean <= 0.25 ? 'circle' : no(`radius spread ${(sd / mean).toFixed(2)}`)
}
