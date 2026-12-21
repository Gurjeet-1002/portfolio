/**
 * The HACKATHONS slide's dotted scene, as two shapes made of the same dots:
 *
 *   A. A hackathon countdown clock: a 3D timer box with seven-segment digits (HH:MM:SS),
 *      a crown on top like a stopwatch, a label and a progress bar.
 *   B. What's left when time runs out: a laptop (keyboard, trackpad, a screen drawing a git
 *      commit graph that ends in "submitted ✓") standing on a three-block podium, with a small
 *      trophy, a steaming coffee mug and falling confetti.
 *
 * Every dot has a place in both shapes; the shader flies each dot from one to the other.
 * Dots one shape doesn't need are "hidden" there. Everything is in the scene's own space:
 * x across (0 = centre), y up, z towards the camera. Tags (chips) orbit both shapes.
 */

import type { ChipBox } from './terminalShape'

export const HK = {
  hidden: 0,
  // A: the clock
  panelEdge: 1,
  panelFace: 2,
  seg: 3, // a digit segment (lit or not by the time)
  colon: 4,
  label: 5,
  bar: 6, // progress bar (lit up to the time used)
  crown: 7,
  // B: the laptop on the podium
  podiumEdge: 10,
  podiumFace: 11,
  laptopEdge: 12,
  laptopFace: 13,
  key: 14,
  screen: 15,
  graph: 16, // the commit graph (appears over time)
  screenText: 17,
  trophy: 18,
  mug: 19,
  steam: 20,
  confetti: 21,
  // both: the orbiting tags
  chipEdge: 30,
  chipBody: 31,
  chipText: 32,
  chipLight: 33,
}

/** Seven-segment patterns for 0–9 (bit 0 = top, then clockwise, bit 6 = middle) */
export const DIGIT_MASK = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111]

/** The clock box */
export const CLOCK = { left: -4.3, right: 4.3, bottom: 2.3, top: 6.1, depth: 0.45 }

export interface HackathonShape {
  count: number
  posA: Float32Array
  posB: Float32Array
  kindA: Float32Array
  kindB: Float32Array
  /** A: digit*8+segment for digit dots, 0..1 along the bar for bar dots */
  param: Float32Array
  /** B: when the dot appears (seconds after the laptop forms), -1 = always */
  appear: Float32Array
  /** Orange amount in A and in B */
  tint: Float32Array
  seeds: Float32Array
  dirs: Float32Array
  chip: Float32Array
  center: Float32Array
  chips: ChipBox[]
}

type Dot = { x: number; y: number; z: number; k: number; p?: number; t?: number; a?: number }

const rand = (a: number, b: number) => a + Math.random() * (b - a)

/** Text drawn on a canvas and turned into dots (centred on cx, top at y), facing +z */
function textDots(text: string, px: number, height: number, weight = 600) {
  const font = `${weight} ${px}px "JetBrains Mono Variable", ui-monospace, monospace`
  const c = document.createElement('canvas')
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.font = font
  c.width = Math.ceil(g.measureText(text).width + 8)
  c.height = Math.ceil(px * 1.3)
  g.font = font
  g.textBaseline = 'middle'
  g.fillStyle = '#fff'
  g.fillText(text, 4, c.height / 2)
  const img = g.getImageData(0, 0, c.width, c.height).data
  const s = height / px
  const out: { x: number; y: number }[] = []
  for (let y = 0; y < c.height; y += 2)
    for (let x = 0; x < c.width; x += 2)
      if (img[(y * c.width + x) * 4 + 3] > 120) out.push({ x: (x + Math.random() * 2 - c.width / 2) * s, y: -(y + Math.random() * 2 - c.height / 2) * s })
  return { dots: out, width: c.width * s }
}

const line = (out: Dot[], a: number[], b: number[], n: number, k: number, extra: Partial<Dot> = {}) => {
  for (let i = 0; i < n; i++) {
    const u = Math.random()
    out.push({ x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, z: a[2] + (b[2] - a[2]) * u, k, ...extra })
  }
}

/** A box's twelve edges, and (thinly) its front and top faces */
function box(out: Dot[], cx: number, y0: number, cz: number, w: number, h: number, d: number, edge: number, face: number) {
  const xs = [cx - w / 2, cx + w / 2]
  const ys = [y0, y0 + h]
  const zs = [cz - d / 2, cz + d / 2]
  const D = 95
  for (const y of ys) for (const z of zs) line(out, [xs[0], y, z], [xs[1], y, z], w * D, edge)
  for (const x of xs) for (const z of zs) line(out, [x, ys[0], z], [x, ys[1], z], h * D, edge)
  for (const x of xs) for (const y of ys) line(out, [x, y, zs[0]], [x, y, zs[1]], d * D, edge)
  for (let i = 0; i < w * h * 260; i++) out.push({ x: rand(xs[0], xs[1]), y: rand(ys[0], ys[1]), z: zs[1], k: face })
  for (let i = 0; i < w * d * 200; i++) out.push({ x: rand(xs[0], xs[1]), y: ys[1], z: rand(zs[0], zs[1]), k: face })
}

/* ------------------------------------------------------------------------------------------ */
/* A. The countdown clock                                                                      */
/* ------------------------------------------------------------------------------------------ */
function buildClock(): Dot[] {
  const out: Dot[] = []
  const { left, right, bottom, top, depth } = CLOCK
  const R = 0.4
  // Rounded outline, front and back, and the sides joining them
  const w = right - left - 2 * R
  const h = top - bottom - 2 * R
  const per = 2 * (w + h) + 2 * Math.PI * R
  const onOutline = () => {
    let s = Math.random() * per
    if (s < w) return [left + R + s, bottom]
    s -= w
    if (s < h) return [right, bottom + R + s]
    s -= h
    if (s < w) return [right - R - s, top]
    s -= w
    if (s < h) return [left, top - R - s]
    s -= h
    // the four rounded corners
    const a = s / R
    const q = Math.min(3, Math.floor(a / (Math.PI / 2)))
    const corners = [
      [right - R, bottom + R, -Math.PI / 2],
      [right - R, top - R, 0],
      [left + R, top - R, Math.PI / 2],
      [left + R, bottom + R, Math.PI],
    ]
    const [ccx, ccy, a0] = corners[q]
    const aa = a0 + (a - q * (Math.PI / 2))
    return [ccx + Math.cos(aa) * R, ccy + Math.sin(aa) * R]
  }
  for (let i = 0; i < 2600; i++) {
    const [x, y] = onOutline()
    out.push({ x, y, z: 0, k: HK.panelEdge })
  }
  for (let i = 0; i < 1300; i++) {
    const [x, y] = onOutline()
    out.push({ x, y, z: -depth, k: HK.panelEdge })
  }
  for (let i = 0; i < 900; i++) {
    const [x, y] = onOutline()
    out.push({ x, y, z: -Math.random() * depth, k: HK.panelEdge })
  }
  // Inner bezel line and faint face
  line(out, [left + 0.25, bottom + 0.25, 0.01], [right - 0.25, bottom + 0.25, 0.01], 500, HK.panelEdge)
  line(out, [left + 0.25, top - 0.85, 0.01], [right - 0.25, top - 0.85, 0.01], 500, HK.panelEdge)
  for (let i = 0; i < 4200; i++) out.push({ x: rand(left + 0.1, right - 0.1), y: rand(bottom + 0.1, top - 0.1), z: 0, k: HK.panelFace })
  for (let i = 0; i < 1500; i++) out.push({ x: rand(left, right), y: rand(bottom, top), z: -depth, k: HK.panelFace })

  // Label at the top
  const label = textDots('HACKATHON · TIME LEFT', 40, 0.28, 600)
  for (const d of label.dots) out.push({ x: d.x - 1.0, y: d.y + top - 0.45, z: 0.03, k: HK.label })
  // a live dot before it (orange, blinking: it's "on air")
  for (let i = 0; i < 90; i++) {
    const a = Math.random() * Math.PI * 2
    const r = Math.sqrt(Math.random()) * 0.09
    out.push({ x: -1.0 - label.width / 2 - 0.3 + Math.cos(a) * r, y: top - 0.45 + Math.sin(a) * r, z: 0.03, k: HK.colon, a: 1 })
  }

  // Digits: HH:MM:SS, seven segments each, extruded a little, slanted like a stopwatch display
  const W = 0.85
  const H = 1.62
  const T = 0.17
  const cy = 3.95
  const xs: number[] = []
  let x = 0
  for (let i = 0; i < 6; i++) {
    if (i > 0) x += W + (i % 2 === 0 ? 0.78 : 0.24)
    xs.push(x)
  }
  const shift = -(xs[5] + W) / 2
  const slant = 0.12
  xs.forEach((dx, d) => {
    const cx = dx + shift + W / 2
    const segs: [number, number, number, number][] = [
      [cx - W / 2, cy + H / 2, cx + W / 2, cy + H / 2], // a top
      [cx + W / 2, cy, cx + W / 2, cy + H / 2], // b
      [cx + W / 2, cy - H / 2, cx + W / 2, cy], // c
      [cx - W / 2, cy - H / 2, cx + W / 2, cy - H / 2], // d bottom
      [cx - W / 2, cy - H / 2, cx - W / 2, cy], // e
      [cx - W / 2, cy, cx - W / 2, cy + H / 2], // f
      [cx - W / 2, cy, cx + W / 2, cy], // g middle
    ]
    segs.forEach(([x0, y0, x1, y1], s) => {
      const horiz = y0 === y1
      const len = horiz ? x1 - x0 : y1 - y0
      const gap = T * 0.75
      for (let i = 0; i < 300; i++) {
        const u = rand(gap, len - gap)
        // taper the ends, like real segments
        const edge = Math.min(u - gap, len - gap - u)
        const half = Math.min(T / 2, edge + 0.03)
        const v = rand(-half, half)
        let px = horiz ? x0 + u : x0 + v
        const py = horiz ? y0 + v : y0 + u
        px += (py - cy) * slant
        out.push({ x: px, y: py, z: rand(0.02, 0.16), k: HK.seg, p: d * 8 + s })
      }
    })
  })
  // The two colons
  for (const after of [1, 3]) {
    const cx = xs[after] + shift + W + 0.39
    for (const yy of [cy + 0.38, cy - 0.38]) {
      for (let i = 0; i < 90; i++) {
        const a = Math.random() * Math.PI * 2
        const r = Math.sqrt(Math.random()) * 0.1
        out.push({ x: cx + Math.cos(a) * r + (yy - cy) * slant, y: yy + Math.sin(a) * r, z: rand(0.02, 0.12), k: HK.colon })
      }
    }
  }

  // Progress bar: how much of the 24 hours is gone
  const bx0 = left + 0.6
  const bx1 = right - 0.6
  for (let i = 0; i < 1400; i++) {
    const u = Math.random()
    out.push({ x: bx0 + (bx1 - bx0) * u, y: bottom + 0.62 + rand(-0.05, 0.05), z: 0.04, k: HK.bar, p: u })
  }
  const end = textDots('DEMO', 40, 0.2, 600)
  for (const d of end.dots) out.push({ x: d.x + bx1 - end.width / 2, y: d.y + bottom + 0.38, z: 0.03, k: HK.label })
  const start = textDots('START', 40, 0.2, 600)
  for (const d of start.dots) out.push({ x: d.x + bx0 + start.width / 2, y: d.y + bottom + 0.38, z: 0.03, k: HK.label })

  // A stopwatch crown on top, and two little side buttons
  const crown = (cx: number, y0: number, r: number, h: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const top = Math.random() < 0.3
      out.push({ x: cx + Math.cos(a) * (top ? Math.sqrt(Math.random()) * r : r), y: top ? y0 + h : y0 + Math.random() * h, z: -depth / 2 + Math.sin(a) * r, k: HK.crown })
    }
  }
  crown(0, top, 0.12, 0.22, 300)
  crown(0, top + 0.22, 0.32, 0.2, 700)
  for (const side of [-1, 1]) {
    const cx = side * 1.6
    for (let i = 0; i < 260; i++) {
      const a = Math.random() * Math.PI * 2
      out.push({ x: cx + Math.cos(a) * 0.17, y: top + Math.random() * 0.14, z: -depth / 2 + Math.sin(a) * 0.17, k: HK.crown })
    }
  }
  return out
}

/* ------------------------------------------------------------------------------------------ */
/* B. The laptop on the podium, with a trophy, a coffee and confetti                           */
/* ------------------------------------------------------------------------------------------ */
const GROUND = 1.35
const TILT_BACK = (14 * Math.PI) / 180

function buildDesk(): Dot[] {
  const out: Dot[] = []
  // Podium: three blocks, the middle one tallest. No numbers: it's the stage, not the score.
  const blocks = [
    { x: -3.05, w: 2.2, h: 0.85, d: 1.7 },
    { x: 0, w: 3.7, h: 1.2, d: 2.2 },
    { x: 3.05, w: 2.2, h: 0.6, d: 1.7 },
  ]
  for (const b of blocks) box(out, b.x, GROUND, 0, b.w, b.h, b.d, HK.podiumEdge, HK.podiumFace)

  // --- Laptop on the middle block
  const base = GROUND + 1.2
  const lw = 3.3
  const ld = 2.0
  const th = 0.1
  box(out, 0, base, 0, lw, th, ld, HK.laptopEdge, HK.laptopFace)
  // keyboard: 4 rows of 12 keys
  const top = base + th + 0.005
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 12; c++) {
      const kx = -1.42 + c * 0.258
      const kz = -0.82 + r * 0.24
      const s = 0.19
      for (let i = 0; i < 26; i++) {
        const e = Math.floor(Math.random() * 4)
        const u = Math.random() * s
        const [px, pz] = e === 0 ? [u, 0] : e === 1 ? [u, s] : e === 2 ? [0, u] : [s, u]
        out.push({ x: kx + px, y: top, z: kz + pz, k: HK.key })
      }
    }
  // trackpad
  line(out, [-0.5, top, 0.3], [0.5, top, 0.3], 110, HK.key)
  line(out, [-0.5, top, 0.85], [0.5, top, 0.85], 110, HK.key)
  line(out, [-0.5, top, 0.3], [-0.5, top, 0.85], 60, HK.key)
  line(out, [0.5, top, 0.3], [0.5, top, 0.85], 60, HK.key)

  // --- The screen (lid), hinged at the back edge, leaning back a little
  const hingeY = base + th
  const hingeZ = -ld / 2
  const sh = 2.25
  const at = (u: number, v: number, n = 0) => ({
    x: u,
    y: hingeY + v * Math.cos(TILT_BACK) + n * Math.sin(TILT_BACK),
    z: hingeZ - v * Math.sin(TILT_BACK) + n * Math.cos(TILT_BACK),
  })
  const push = (u: number, v: number, n: number, k: number, extra: Partial<Dot> = {}) => out.push({ ...at(u, v, n), k, ...extra })
  const lidLine = (u0: number, v0: number, u1: number, v1: number, n: number, k: number, nz = 0) => {
    for (let i = 0; i < n; i++) {
      const s = Math.random()
      push(u0 + (u1 - u0) * s, v0 + (v1 - v0) * s, nz, k)
    }
  }
  const hw = lw / 2
  for (const nz of [0, -0.07]) {
    const n = nz === 0 ? 1 : 0.5
    lidLine(-hw, 0, hw, 0, 320 * n, HK.laptopEdge, nz)
    lidLine(-hw, sh, hw, sh, 320 * n, HK.laptopEdge, nz)
    lidLine(-hw, 0, -hw, sh, 220 * n, HK.laptopEdge, nz)
    lidLine(hw, 0, hw, sh, 220 * n, HK.laptopEdge, nz)
  }
  // the display inside the bezel
  const du0 = -hw + 0.14
  const du1 = hw - 0.14
  const dv0 = 0.14
  const dv1 = sh - 0.14
  lidLine(du0, dv0, du1, dv0, 220, HK.laptopEdge, 0.005)
  lidLine(du0, dv1, du1, dv1, 220, HK.laptopEdge, 0.005)
  lidLine(du0, dv0, du0, dv1, 140, HK.laptopEdge, 0.005)
  lidLine(du1, dv0, du1, dv1, 140, HK.laptopEdge, 0.005)
  for (let i = 0; i < 2600; i++) push(rand(du0, du1), rand(dv0, dv1), 0, HK.screen)
  for (let i = 0; i < 900; i++) push(rand(-hw, hw), rand(0, sh), -0.07, HK.laptopFace)

  // On screen: a header, then a git commit graph drawn left to right, ending in "submitted ✓"
  const head = textDots('~/hack  ·  main', 40, 0.16, 500)
  for (const d of head.dots) push(d.x + du0 + 0.15 + head.width / 2, d.y + dv1 - 0.17, 0.02, HK.screenText, { t: 0.1, a: 0.35 })
  const gx0 = -1.3
  const gx1 = 1.3
  const mainV = 1.05
  const branchV = 1.5
  const tAt = (u: number) => 0.4 + ((u - gx0) / (gx1 - gx0)) * 3.0
  // main line
  for (let i = 0; i < 700; i++) {
    const u = rand(gx0, gx1)
    push(u, mainV + rand(-0.012, 0.012), 0.02, HK.graph, { t: tAt(u) })
  }
  // a feature branch: splits off, runs above, merges back
  const bu0 = -0.75
  const bu1 = 0.75
  for (let i = 0; i < 520; i++) {
    const u = rand(bu0, bu1)
    let v: number
    if (u < bu0 + 0.3) v = mainV + (branchV - mainV) * Math.sin(((u - bu0) / 0.3) * (Math.PI / 2))
    else if (u > bu1 - 0.3) v = mainV + (branchV - mainV) * Math.sin(((bu1 - u) / 0.3) * (Math.PI / 2))
    else v = branchV
    push(u, v + rand(-0.012, 0.012), 0.02, HK.graph, { t: tAt(u), a: 0.55 })
  }
  // commits: little rings; the last one bigger and orange
  const node = (u: number, v: number, r: number, acc: number) => {
    for (let i = 0; i < 70 + r * 500; i++) {
      const a = Math.random() * Math.PI * 2
      const rr = Math.random() < 0.6 ? r : Math.sqrt(Math.random()) * r * 0.6
      push(u + Math.cos(a) * rr, v + Math.sin(a) * rr, 0.03, HK.graph, { t: tAt(u) + 0.05, a: acc })
    }
  }
  for (const u of [-1.3, -0.95, -0.6, 0.0, 0.6, 0.95]) node(u, mainV, 0.07, 0)
  for (const u of [-0.3, 0.05, 0.38]) node(u, branchV, 0.07, 0.55)
  node(1.3, mainV, 0.12, 1)
  const done = textDots('submitted ✓', 44, 0.3, 700)
  for (const d of done.dots) push(d.x, d.y + 0.48, 0.03, HK.screenText, { t: 3.7, a: 1 })

  // --- A small trophy on the left block (a cup on a stem)
  const trophyX = -3.05
  const tb = GROUND + 0.85
  const profile = (y: number) => {
    if (y < 0.08) return 0.34 // base
    if (y < 0.14) return 0.24
    if (y < 0.5) return 0.07 + (y < 0.2 ? 0.05 : 0) // stem
    const u = (y - 0.5) / 0.7 // the cup
    return 0.12 + 0.36 * Math.sin(Math.min(1, u) * (Math.PI / 2))
  }
  for (let i = 0; i < 2100; i++) {
    const y = Math.random() * 1.2
    const a = Math.random() * Math.PI * 2
    const r = profile(y)
    out.push({ x: trophyX + Math.cos(a) * r, y: tb + y, z: Math.sin(a) * r, k: HK.trophy, a: y > 0.5 ? 0.35 : 0 })
  }
  // the rim and two handles
  for (let i = 0; i < 400; i++) {
    const a = Math.random() * Math.PI * 2
    out.push({ x: trophyX + Math.cos(a) * 0.48, y: tb + 1.2, z: Math.sin(a) * 0.48, k: HK.trophy, a: 0.6 })
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 220; i++) {
      const a = Math.random() * Math.PI - Math.PI / 2
      out.push({ x: trophyX + side * (0.45 + Math.cos(a) * 0.2), y: tb + 0.92 + Math.sin(a) * 0.2, z: 0, k: HK.trophy })
    }
  // a little star above it
  for (let i = 0; i < 160; i++) {
    const a = Math.random() * Math.PI * 2
    const r = (0.09 + 0.07 * Math.cos(5 * a)) * Math.sqrt(Math.random())
    out.push({ x: trophyX + Math.cos(a) * r, y: tb + 1.5 + Math.sin(a) * r, z: 0, k: HK.trophy, a: 1 })
  }

  // --- A coffee mug on the right block, steaming (24 hours, after all)
  const mugX = 3.05
  const mb = GROUND + 0.6
  for (let i = 0; i < 1100; i++) {
    const a = Math.random() * Math.PI * 2
    const rim = Math.random() < 0.2
    out.push({ x: mugX + Math.cos(a) * 0.33, y: mb + (rim ? 0.62 : Math.random() * 0.62), z: Math.sin(a) * 0.33, k: HK.mug })
  }
  for (let i = 0; i < 260; i++) {
    const a = rand(-Math.PI / 2, Math.PI / 2)
    out.push({ x: mugX + 0.33 + Math.cos(a) * 0.17, y: mb + 0.31 + Math.sin(a) * 0.17, z: 0, k: HK.mug })
  }
  // steam: three wisps (the shader makes them rise and sway)
  for (let i = 0; i < 360; i++) out.push({ x: mugX + (Math.floor(Math.random() * 3) - 1) * 0.12, y: mb + 0.7, z: rand(-0.05, 0.05), k: HK.steam })

  // --- Confetti (the shader makes it fall)
  for (let i = 0; i < 700; i++) {
    const r = Math.random()
    out.push({ x: rand(-4.8, 4.8), y: 0, z: rand(-1.8, 1.4), k: HK.confetti, a: r < 0.45 ? 1 : r < 0.6 ? 0.5 : 0 })
  }
  return out
}

/* ------------------------------------------------------------------------------------------ */
/* The orbiting tags                                                                           */
/* ------------------------------------------------------------------------------------------ */
function buildChips(names: string[], at: (i: number) => [number, number, number]) {
  const dots: (Dot & { chip: number; c: [number, number, number] })[] = []
  const chips: ChipBox[] = []
  names.forEach((name, ci) => {
    const [cx, cy, cz] = at(ci)
    const c: [number, number, number] = [cx, cy, cz]
    const put = (x: number, y: number, z: number, k: number, a = 0) => dots.push({ x, y, z, k, a, chip: ci, c })
    const txt = textDots(name, 40, 0.26, 600)
    const hgt = 0.55
    const wid = txt.width + 0.62
    const l = cx - wid / 2
    const b = cy - hgt / 2
    chips.push({ name, x: cx, y: cy, z: cz, w: wid, h: hgt })
    const th = 0.12
    const seg = (x0: number, y0: number, x1: number, y1: number, z: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const u = Math.random()
        put(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, z, HK.chipEdge)
      }
    }
    for (const z of [cz, cz - th]) {
      const n = z === cz ? 1 : 0.5
      seg(l, b, l + wid, b, z, wid * 110 * n)
      seg(l, b + hgt, l + wid, b + hgt, z, wid * 110 * n)
      seg(l, b, l, b + hgt, z, hgt * 110 * n)
      seg(l + wid, b, l + wid, b + hgt, z, hgt * 110 * n)
    }
    for (let i = 0; i < wid * hgt * 900; i++) put(l + Math.random() * wid, b + Math.random() * hgt, cz, HK.chipBody)
    const lx = l + 0.21
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2
      const r = Math.sqrt(Math.random()) * 0.055
      put(lx + Math.cos(a) * r, cy + Math.sin(a) * r, cz + 0.02, HK.chipLight, 1)
    }
    for (const d of txt.dots) put(l + 0.4 + d.x + txt.width / 2, cy + d.y, cz + 0.03, HK.chipText)
  })
  return { dots, chips }
}

/* ------------------------------------------------------------------------------------------ */
export function buildHackathon(tags: string[], chipAt: (i: number) => [number, number, number]): HackathonShape {
  const A = buildClock()
  const B = buildDesk()
  // Same number of dots in both: the shorter list gets hidden dots, sitting on its own shape
  const n = Math.max(A.length, B.length)
  const pad = (list: Dot[]) => {
    const base = list.length
    while (list.length < n) {
      const d = list[Math.floor(Math.random() * base)]
      list.push({ x: d.x, y: d.y, z: d.z, k: HK.hidden })
    }
  }
  pad(A)
  pad(B)
  // Shuffle B so every dot flies somewhere new (the swirl between the shapes)
  for (let i = B.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[B[i], B[j]] = [B[j], B[i]]
  }
  const { dots: chipDots, chips } = buildChips(tags, chipAt)
  const count = n + chipDots.length

  const posA = new Float32Array(count * 3)
  const posB = new Float32Array(count * 3)
  const kindA = new Float32Array(count)
  const kindB = new Float32Array(count)
  const param = new Float32Array(count)
  const appear = new Float32Array(count).fill(-1)
  const tint = new Float32Array(count * 2)
  const seeds = new Float32Array(count)
  const dirs = new Float32Array(count * 3)
  const chip = new Float32Array(count).fill(-1)
  const center = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const a = i < n ? A[i] : chipDots[i - n]
    const b = i < n ? B[i] : chipDots[i - n]
    posA.set([a.x, a.y, a.z], i * 3)
    posB.set([b.x, b.y, b.z], i * 3)
    kindA[i] = a.k
    kindB[i] = b.k
    param[i] = a.p ?? 0
    appear[i] = b.t ?? -1
    tint[i * 2] = a.a ?? 0
    tint[i * 2 + 1] = b.a ?? 0
    seeds[i] = Math.random()
    const ang = Math.random() * Math.PI * 2
    const u = Math.random() * 2 - 1
    const r = Math.sqrt(1 - u * u)
    dirs.set([r * Math.cos(ang), Math.abs(u) * 0.8 + 0.2, r * Math.sin(ang)], i * 3)
    if (i >= n) {
      const c = chipDots[i - n]
      chip[i] = c.chip
      center.set(c.c, i * 3)
    }
  }
  return { count, posA, posB, kindA, kindB, param, appear, tint, seeds, dirs, chip, center, chips }
}

/** Does a ray (in the scene's own space) hit the clock / laptop area, or a tag? */
export function rayHitsHackathon(
  origin: { x: number; y: number; z: number },
  d: { x: number; y: number; z: number },
  chips: ChipBox[] = [],
) {
  if (Math.abs(d.z) < 1e-6) return false
  const at = (z: number) => {
    const t = (z - origin.z) / d.z
    return t < 0 ? null : { x: origin.x + d.x * t, y: origin.y + d.y * t }
  }
  const p = at(0)
  if (p && p.x >= CLOCK.left - 0.2 && p.x <= CLOCK.right + 0.2 && p.y >= GROUND && p.y <= CLOCK.top + 0.5) return true
  return chips.some((c) => {
    const q = at(c.z)
    return !!q && Math.abs(q.x - c.x) <= c.w / 2 + 0.1 && Math.abs(q.y - c.y) <= c.h / 2 + 0.15
  })
}
