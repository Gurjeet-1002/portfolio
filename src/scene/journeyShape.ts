import { CatmullRomCurve3, Vector3 } from 'three'

/**
 * The JOURNEY slide's dotted scene: a round topographic map lying on the platform, whose back half
 * rises into mountains. An orange dotted route winds from Ludhiana at the foot, past the milestones,
 * up to a flag on the highest peak.
 *
 * Everything is in world units on the platform (its top is y = 0, radius 6.6).
 * Each dot gets a "kind": 0 terrain, 1 route, 2 milestone pin, 3 flag cloth, 4 flag pole.
 */

const MAP_RADIUS = 6.2 // the map stays on the platform
const BACK_EDGE = -0.6 // the map covers the back of the platform; the letters stand in front

/** Mountain peaks: x, z, height, spread x, spread z */
const PEAKS = [
  [1.0, -4.4, 5.2, 1.6, 1.3], // the summit, where the flag stands
  [-2.7, -4.8, 3.3, 1.3, 1.2],
  [3.9, -3.6, 2.2, 1.1, 1.0],
  [-0.9, -5.6, 2.6, 1.2, 0.9],
] as const

/** Ground height at x, z. */
export function heightAt(x: number, z: number) {
  let h = 0
  for (const [px, pz, ph, sx, sz] of PEAKS) {
    const dx = (x - px) / sx
    const dz = (z - pz) / sz
    h += ph * Math.exp(-(dx * dx + dz * dz))
  }
  // Ridges and gullies, so the slopes aren't smooth domes
  const rough = Math.sin(x * 1.7 + z * 2.3) * Math.sin(z * 1.3 - x * 0.8) + 0.5 * Math.sin(x * 3.1 - z * 2.2)
  h += rough * 0.22 * Math.min(1, h / 1.5)
  // Gentle rolling ground on the flat part
  h += 0.08 * Math.sin(x * 2.2) * Math.cos(z * 1.9)
  return Math.max(0, h)
}

/** The route, through these points (x, z). Milestones sit on some of them. */
// It stays at the back of the map, so the letters in front never hide it.
const ROUTE = [
  [-5.0, -4.2], // Ludhiana, at the foot of the hills
  [-4.1, -4.5],
  [-3.3, -4.0], // JEE, up the left hill
  [-2.2, -3.5],
  [-0.9, -3.2], // down through the valley
  [1.0, -2.9],
  [2.9, -3.3], // NST, on the right hill
  [2.3, -4.0],
  [0.4, -3.9], // Hackathon, high on the summit's shoulder
  [0.7, -4.3],
  [1.0, -4.4], // the summit and the flag
] as const

/** Milestones along the route: which route point, and its label. The last one is the flag. */
export const MILESTONES = [
  { at: 0, title: 'Ludhiana', note: '10th 92% · 12th 88%' },
  { at: 2, title: 'JEE Main', note: 'Maths 93' },
  { at: 6, title: 'NST, Sonipat', note: 'Semester 1 · 8 SGPA' },
  { at: 8, title: 'Hackathon', note: '2nd place' },
] as const

export const FLAG_LABEL = { title: 'Next peak', note: 'C++ · open source' }

const lift = 0.07 // the route floats just above the ground

function routeCurve() {
  const pts = ROUTE.map(([x, z]) => new Vector3(x, heightAt(x, z) + lift, z))
  return new CatmullRomCurve3(pts, false, 'centripetal')
}

/** World positions of the milestones and the flag top (for the labels). */
export function landmarkPositions() {
  const summit = ROUTE[ROUTE.length - 1]
  const top = heightAt(summit[0], summit[1])
  return {
    milestones: MILESTONES.map((m) => {
      const [x, z] = ROUTE[m.at]
      return new Vector3(x, heightAt(x, z) + 0.75, z)
    }),
    flag: new Vector3(summit[0] + 0.5, top + 1.75, summit[1]),
  }
}

export function buildJourney(count: number) {
  const positions = new Float32Array(count * 3)
  const seeds = new Float32Array(count)
  const dirs = new Float32Array(count * 3)
  const shade = new Float32Array(count)
  const kind = new Float32Array(count)
  const along = new Float32Array(count) // 0..1 along the route (route dots), or along the flag
  let n = 0
  const put = (x: number, y: number, z: number, s: number, k: number, u = 0) => {
    if (n >= count) return
    positions.set([x, y, z], n * 3)
    seeds[n] = Math.random()
    // Explode direction: outwards from the middle of the mountain, upwards a bit
    const d = new Vector3(x - 0.5, y - 1.5 + Math.random() * 2, z + 3.5).normalize()
    dirs.set([d.x, d.y, d.z], n * 3)
    shade[n] = s
    kind[n] = k
    along[n] = u
    n++
  }

  const light = new Vector3(-0.5, 0.85, 0.45).normalize()
  const flagFrom = Math.floor(count * 0.86)

  // --- Route: an orange dotted line (dashes), dense enough to read from far away
  const curve = routeCurve()
  const routeDots = Math.floor(count * 0.08)
  for (let i = 0; i < routeDots; i++) {
    const u = Math.random()
    if ((u * 60) % 1 > 0.55) continue // gaps between dashes, like a route on a map
    const p = curve.getPointAt(u)
    put(p.x + (Math.random() - 0.5) * 0.06, p.y + Math.random() * 0.04, p.z + (Math.random() - 0.5) * 0.06, 1, 1, u)
  }

  // --- Milestone pins: a little stick and a ring on the ground
  for (const m of MILESTONES) {
    const [x, z] = ROUTE[m.at]
    const g = heightAt(x, z)
    for (let i = 0; i < 260; i++) put(x, g + Math.random() * 0.55, z, 1, 2) // stick
    for (let i = 0; i < 180; i++) {
      const a = Math.random() * Math.PI * 2
      const r = 0.22 + Math.random() * 0.04
      put(x + Math.cos(a) * r, g + 0.03, z + Math.sin(a) * r, 1, 2) // ring
    }
    for (let i = 0; i < 120; i++) {
      // a round head on top of the stick
      const v = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.09)
      put(x + v.x, g + 0.62 + v.y, z + v.z, 1, 2)
    }
  }

  // --- Terrain: fill the map, more dots on contour lines (topographic map look) and on the mountains
  while (n < flagFrom) {
    const x = (Math.random() * 2 - 1) * MAP_RADIUS
    const z = BACK_EDGE - Math.random() * (MAP_RADIUS + BACK_EDGE + 0.6) * 1.8
    if (x * x + z * z > MAP_RADIUS * MAP_RADIUS || z > BACK_EDGE) continue
    const h = heightAt(x, z)
    // contour lines every 0.45 units of height
    const c = Math.abs(((h / 0.45) % 1) - 0.5) * 2 // 1 on a contour line, 0 between
    const onContour = c > 0.86
    const keep = onContour ? 0.9 : 0.12 + 0.55 * Math.min(1, h / 2.5)
    if (Math.random() > keep) continue
    // slope lighting, from the surface normal
    const e = 0.05
    const nx = heightAt(x - e, z) - heightAt(x + e, z)
    const nz = heightAt(x, z - e) - heightAt(x, z + e)
    const normal = new Vector3(nx, 2 * e, nz).normalize()
    const lit = Math.max(0, normal.dot(light))
    // fade out towards the rim of the map
    const rim = 1 - Math.max(0, (Math.hypot(x, z) - MAP_RADIUS * 0.8) / (MAP_RADIUS * 0.2))
    put(x, h, z, (0.25 + lit * 0.75) * (onContour ? 1.25 : 0.8) * rim, 0)
  }

  // --- Flag on the summit: a pole and a cloth that waves (in the shader)
  const [sx, sz] = ROUTE[ROUTE.length - 1]
  const top = heightAt(sx, sz)
  const poleDots = Math.floor((count - flagFrom) * 0.25)
  for (let i = 0; i < poleDots; i++) put(sx + (Math.random() - 0.5) * 0.03, top + Math.random() * 1.6, sz, 1, 4)
  while (n < count) {
    const u = Math.random() // 0 at the pole, 1 at the free end
    const v = Math.random()
    const height = 0.55 * (1 - u * 0.35) // slightly tapered
    put(sx + 0.02 + u * 0.95, top + 1.6 - v * height, sz, 0.8 + v * 0.2, 3, u)
  }

  return { positions, seeds, dirs, shade, kind, along }
}
