/**
 * The PROJECTS slide's dotted scene: a digital globe.
 *
 * - A globe of evenly spread dots, with faint latitude and longitude lines.
 * - Glowing "server" nodes on it, joined by arcs that lift off the surface; packets of light
 *   travel along the arcs (things being shipped and deployed).
 * - Two dashed rings orbiting it at different tilts.
 * - Four small dotted browser windows orbiting further out, each with its own mini project UI.
 * - Columns of data streaming up from the floor around it.
 *
 * The globe, nodes and arcs are stored unrotated, centred on the origin; the shader spins and tilts
 * them. Windows are built at the origin and moved to their place on the orbit by the shader.
 */

import type { ChipBox } from './terminalShape'

export const PK = {
  globe: 0,
  grid: 1,
  node: 2,
  arc: 3,
  ring: 4,
  cardEdge: 5,
  cardBody: 6,
  cardInk: 7,
  stream: 8,
}

/** Where the globe sits and how big it is */
export const GLOBE = { y: 4.2, r: 2.45 }
export const CARD = { w: 1.55, h: 1.05 }

export interface ProjectsShape {
  count: number
  positions: Float32Array
  kind: Float32Array
  /** arc: 0..1 along it; ring: its angle; stream: its phase */
  param: Float32Array
  /** arc index, ring index, window index (-1 = none) */
  group: Float32Array
  tint: Float32Array
  seeds: Float32Array
  dirs: Float32Array
  arcs: number
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)

export function buildProjects(): ProjectsShape {
  const pos: number[] = []
  const kind: number[] = []
  const param: number[] = []
  const group: number[] = []
  const tint: number[] = []
  const put = (x: number, y: number, z: number, k: number, p = 0, g = -1, a = 0) => {
    pos.push(x, y, z)
    kind.push(k)
    param.push(p)
    group.push(g)
    tint.push(a)
  }
  const R = GLOBE.r

  // --- The globe: a Fibonacci sphere (evenly spread dots)
  const N = 9000
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2
    const r = Math.sqrt(1 - y * y)
    const a = golden * i
    put(Math.cos(a) * r * R, y * R, Math.sin(a) * r * R, PK.globe)
  }
  // latitude and longitude lines
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = Math.sin((lat * Math.PI) / 180)
    const r = Math.cos((lat * Math.PI) / 180)
    for (let i = 0; i < 420 * r; i++) {
      const a = Math.random() * Math.PI * 2
      put(Math.cos(a) * r * R * 1.004, y * R * 1.004, Math.sin(a) * r * R * 1.004, PK.grid)
    }
  }
  for (let lon = 0; lon < 180; lon += 30) {
    const l = (lon * Math.PI) / 180
    for (let i = 0; i < 380; i++) {
      const a = Math.random() * Math.PI * 2
      put(Math.cos(a) * Math.cos(l) * R * 1.004, Math.sin(a) * R * 1.004, Math.cos(a) * Math.sin(l) * R * 1.004, PK.grid)
    }
  }

  // --- Nodes: spread over the globe
  const nodes: [number, number, number][] = []
  const NODES = 11
  for (let i = 0; i < NODES; i++) {
    const y = rand(-0.75, 0.8)
    const r = Math.sqrt(1 - y * y)
    const a = (i / NODES) * Math.PI * 2 + rand(-0.3, 0.3)
    nodes.push([Math.cos(a) * r, y, Math.sin(a) * r])
  }
  nodes.forEach(([x, y, z], ni) => {
    for (let i = 0; i < 70; i++) {
      // a small disc on the surface, and a bright core
      const d = Math.sqrt(Math.random()) * 0.12
      const t = Math.random() * Math.PI * 2
      // tangent basis
      const n = [x, y, z]
      const up = Math.abs(y) < 0.9 ? [0, 1, 0] : [1, 0, 0]
      const u = [n[1] * up[2] - n[2] * up[1], n[2] * up[0] - n[0] * up[2], n[0] * up[1] - n[1] * up[0]]
      const ul = Math.hypot(u[0], u[1], u[2])
      const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]
      const ox = (u[0] / ul) * Math.cos(t) * d + (v[0] / ul) * Math.sin(t) * d
      const oy = (u[1] / ul) * Math.cos(t) * d + (v[1] / ul) * Math.sin(t) * d
      const oz = (u[2] / ul) * Math.cos(t) * d + (v[2] / ul) * Math.sin(t) * d
      put((x * 1.02 + ox / R) * R, (y * 1.02 + oy / R) * R, (z * 1.02 + oz / R) * R, PK.node, 0, ni, 1)
    }
  })

  // --- Arcs between nodes, lifting off the surface
  const pairs: [number, number][] = [
    [0, 3], [1, 5], [2, 7], [4, 9], [6, 10], [8, 1], [3, 6], [10, 2], [5, 8], [9, 0],
  ]
  pairs.forEach(([ia, ib], ai) => {
    const A = nodes[ia]
    const B = nodes[ib]
    const dot = Math.min(1, Math.max(-1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]))
    const om = Math.acos(dot)
    const lift = 0.18 + om * 0.22
    const n = Math.round(160 + om * 140)
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1)
      const s = Math.sin(om)
      const wa = Math.sin((1 - u) * om) / s
      const wb = Math.sin(u * om) / s
      const h = R * (1.02 + lift * Math.sin(Math.PI * u))
      put((A[0] * wa + B[0] * wb) * h, (A[1] * wa + B[1] * wb) * h, (A[2] * wa + B[2] * wb) * h, PK.arc, u, ai, 1)
    }
  })

  // --- Two dashed rings (the shader turns them); stored as angle + ring index
  for (const [ri, r, n] of [[0, R * 1.45, 1500], [1, R * 1.7, 1700]] as const) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const w = rand(-0.03, 0.03)
      put(Math.cos(a) * (r + w), 0, Math.sin(a) * (r + w), PK.ring, a, ri, 0)
    }
  }

  // --- Four browser windows, each built at the origin
  const { w, h } = CARD
  const bar = 0.2
  const edge = (g: number, x0: number, y0: number, x1: number, y1: number, n: number, z = 0) => {
    for (let i = 0; i < n; i++) {
      const u = Math.random()
      put(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, z, PK.cardEdge, 0, g)
    }
  }
  for (let g = 0; g < 4; g++) {
    const l = -w / 2
    const r = w / 2
    const b = -h / 2
    const t = h / 2
    for (const z of [0, -0.08]) {
      const k = z === 0 ? 1 : 0.4
      edge(g, l, b, r, b, 150 * k, z)
      edge(g, l, t, r, t, 150 * k, z)
      edge(g, l, b, l, t, 100 * k, z)
      edge(g, r, b, r, t, 100 * k, z)
    }
    edge(g, l, t - bar, r, t - bar, 120)
    for (let i = 0; i < w * h * 700; i++) put(rand(l, r), rand(b, t), 0, PK.cardBody, 0, g)
    // the three lights
    ;[0, 1, 2].forEach((i) => {
      for (let k = 0; k < 18; k++) {
        const a = Math.random() * Math.PI * 2
        const rr = Math.sqrt(Math.random()) * 0.035
        put(l + 0.11 + i * 0.09 + Math.cos(a) * rr, t - bar / 2 + Math.sin(a) * rr, 0.01, PK.cardInk, 0, g, i === 0 ? 1 : 0.3)
      }
    })
    // the content: what kind of project
    const cx0 = l + 0.14
    const cx1 = r - 0.14
    const cy0 = b + 0.12
    const cy1 = t - bar - 0.1
    const ink = (x: number, y: number, a = 0) => put(x, y, 0.01, PK.cardInk, 0, g, a)
    if (g === 0) {
      // a bar chart (a data dashboard)
      const bars = [0.35, 0.6, 0.45, 0.85, 0.7, 0.95]
      bars.forEach((v, i) => {
        const bx = cx0 + 0.05 + i * 0.205
        for (let k = 0; k < 90 * v; k++) ink(bx + Math.random() * 0.12, cy0 + Math.random() * (cy1 - cy0) * v, i === 5 ? 1 : 0)
      })
    } else if (g === 1) {
      // lines of code
      const rows = [0.55, 0.8, 0.4, 0.7, 0.3, 0.6]
      rows.forEach((v, i) => {
        const y = cy1 - 0.04 - i * 0.11
        const indent = [0, 0.1, 0.2, 0.2, 0.1, 0][i]
        for (let k = 0; k < 70 * v; k++) ink(cx0 + indent + Math.random() * (cx1 - cx0 - indent) * v, y + rand(-0.015, 0.015), k < 10 ? 1 : 0)
      })
    } else if (g === 2) {
      // a line graph going up
      for (let k = 0; k < 260; k++) {
        const u = Math.random()
        const y = cy0 + (cy1 - cy0) * (0.15 + 0.7 * u + 0.12 * Math.sin(u * 11))
        ink(cx0 + (cx1 - cx0) * u, y, 1)
      }
      edge(g, cx0, cy0, cx1, cy0, 60, 0.01)
      edge(g, cx0, cy0, cx0, cy1, 40, 0.01)
    } else {
      // a web page: a hero block, a title and three cards
      for (let k = 0; k < 180; k++) ink(rand(cx0, cx1), rand(cy1 - 0.3, cy1), 0.35)
      for (let k = 0; k < 50; k++) ink(rand(cx0, cx0 + 0.6), cy1 - 0.4 + rand(-0.015, 0.015), 1)
      for (let c = 0; c < 3; c++) {
        const x0 = cx0 + c * 0.43
        for (let k = 0; k < 60; k++) ink(rand(x0, x0 + 0.35), rand(cy0, cy0 + 0.22), 0)
      }
    }
  }

  // --- Data streaming up from the floor, in columns around the globe
  for (let c = 0; c < 46; c++) {
    const a = Math.random() * Math.PI * 2
    const rr = rand(3.0, 4.6)
    const x = Math.cos(a) * rr
    const z = Math.sin(a) * rr * 0.55 - 0.3
    const orange = Math.random() < 0.25 ? 1 : 0
    for (let i = 0; i < 22; i++) put(x, 0, z, PK.stream, (i / 22) * 0.35 + Math.random() * 0.01 + c * 0.137, c, orange)
  }

  const count = kind.length
  const seeds = new Float32Array(count)
  const dirs = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    seeds[i] = Math.random()
    const a = Math.random() * Math.PI * 2
    const u = Math.random() * 2 - 1
    const r = Math.sqrt(1 - u * u)
    dirs.set([r * Math.cos(a), Math.abs(u) * 0.8 + 0.2, r * Math.sin(a)], i * 3)
  }
  return {
    count,
    positions: new Float32Array(pos),
    kind: new Float32Array(kind),
    param: new Float32Array(param),
    group: new Float32Array(group),
    tint: new Float32Array(tint),
    seeds,
    dirs,
    arcs: pairs.length,
  }
}

/** Where window i (of n) is at time t: an oval orbit round the globe */
export function orbitCard(i: number, n: number, t: number) {
  const a = (i / n) * Math.PI * 2 + t * 0.13
  return {
    x: Math.sin(a) * 4.35,
    y: GLOBE.y + Math.cos(a * 2 + i) * 0.55 + Math.sin(t * 0.8 + i * 1.9) * 0.08,
    z: Math.cos(a) * 2.3,
  }
}

/** Does a ray (in the scene's own space) hit the globe area or a window? */
export function rayHitsProjects(
  origin: { x: number; y: number; z: number },
  d: { x: number; y: number; z: number },
  cards: ChipBox[] = [],
) {
  if (Math.abs(d.z) < 1e-6) return false
  const at = (z: number) => {
    const t = (z - origin.z) / d.z
    return t < 0 ? null : { x: origin.x + d.x * t, y: origin.y + d.y * t }
  }
  const p = at(0)
  if (p && Math.hypot(p.x, p.y - GLOBE.y) < GLOBE.r * 1.75) return true
  return cards.some((c) => {
    const q = at(c.z)
    return !!q && Math.abs(q.x - c.x) <= c.w / 2 + 0.1 && Math.abs(q.y - c.y) <= c.h / 2 + 0.1
  })
}
