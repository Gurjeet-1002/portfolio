/**
 * The TECH STACK slide's dotted terminal: a 3D code window made of dots, floating behind the letters,
 * that types out Gurjeet's stack. Everything is in the window's own space: x across (0 = centre),
 * y up from the platform, z towards the camera (0 = the screen's face, the case goes back to -DEPTH).
 *
 * Every dot has a kind (what part of the window it is) and, for the typed text, the moment in the
 * loop when it appears. The shader shows a dot once the loop clock passes that moment, which makes
 * the text type itself; the cursor is drawn separately at the spot this file works out for each moment.
 */

import type { TerminalLine } from '../content'

/** The window's size and place. */
export const TERM = {
  w: 8.8,
  h: 5.1,
  bottom: 1.35,
  /** how far back the case goes */
  depth: 0.4,
  /** title bar height */
  bar: 0.55,
}

export const KIND = {
  screen: 0, // the dim screen behind the text
  frame: 1, // the window's edges, front and back, and the case's corners
  bar: 2, // the title bar
  light: 3, // the three dots on the left of the title bar
  text: 4, // typed text (and the title)
  cursor: 5, // the block cursor (positioned by the shader)
  back: 6, // the back of the case
}

const PROMPT = '~/gurjeet $ '
/** Seconds per typed character, and the pauses around them */
const TYPE = 0.075
const BEFORE_OUTPUT = 0.4
const LINE_GAP = 0.14
const AFTER_COMMAND = 0.9
/** How long the finished screen stays up before it clears and types again */
export const HOLD = 5

export interface TerminalShape {
  positions: Float32Array
  seeds: Float32Array
  dirs: Float32Array
  kind: Float32Array
  /** When (seconds into the loop) a text dot appears; -1 = always shown */
  appear: Float32Array
  /** 0 white, 1 orange, in between pale orange */
  accent: Float32Array
  count: number
  /** Length of one loop: typing + HOLD */
  loop: number
  /** Where the cursor is from each moment on (time, x, y), in order */
  cursor: { t: number; x: number; y: number }[]
  /** Size of the cursor block */
  cell: { w: number; h: number }
}

export function buildTerminal(lines: TerminalLine[]): TerminalShape {
  const pos: number[] = []
  const seed: number[] = []
  const dir: number[] = []
  const kinds: number[] = []
  const appear: number[] = []
  const accent: number[] = []
  const put = (x: number, y: number, z: number, k: number, at = -1, acc = 0) => {
    pos.push(x, y, z)
    seed.push(Math.random())
    // explode direction: mostly outwards and up
    const a = Math.random() * Math.PI * 2
    const u = Math.random() * 2 - 1
    const r = Math.sqrt(1 - u * u)
    dir.push(r * Math.cos(a), Math.abs(u) * 0.8 + 0.2, r * Math.sin(a))
    kinds.push(k)
    appear.push(at)
    accent.push(acc)
  }

  const { w, h, bottom, depth, bar } = TERM
  const left = -w / 2
  const right = w / 2
  const top = bottom + h
  const rand = (a: number, b: number) => a + Math.random() * (b - a)

  // --- The case -------------------------------------------------------------------------------
  // Screen: a dim field of dots
  for (let i = 0; i < 9000; i++) put(rand(left, right), rand(bottom, top - bar), 0, KIND.screen)
  // Back of the case
  for (let i = 0; i < 3500; i++) put(rand(left, right), rand(bottom, top), -depth, KIND.back)
  // Edges: the front and back outlines, and the four corners joining them
  const edge = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const t = Math.random()
      put(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, KIND.frame)
    }
  }
  for (const z of [0, -depth]) {
    const n = z === 0 ? 1 : 0.5
    edge(left, bottom, z, right, bottom, z, 700 * n)
    edge(left, top, z, right, top, z, 700 * n)
    edge(left, bottom, z, left, top, z, 420 * n)
    edge(right, bottom, z, right, top, z, 420 * n)
  }
  for (const [x, y] of [[left, bottom], [right, bottom], [left, top], [right, top]]) edge(x, y, 0, x, y, -depth, 60)
  // Title bar: a denser band with a line under it
  for (let i = 0; i < 3200; i++) put(rand(left, right), rand(top - bar, top), 0.01, KIND.bar)
  edge(left, top - bar, 0.01, right, top - bar, 0.01, 500)
  // Three dots on the left of the bar
  const ly = top - bar / 2
  ;[0, 1, 2].forEach((i) => {
    const cx = left + 0.38 + i * 0.32
    for (let k = 0; k < 160; k++) {
      const a = Math.random() * Math.PI * 2
      const r = Math.sqrt(Math.random()) * 0.1
      put(cx + Math.cos(a) * r, ly + Math.sin(a) * r, 0.03, KIND.light, -1, i === 0 ? 1 : i === 1 ? 0.55 : 0.2)
    }
  })

  // --- The text -------------------------------------------------------------------------------
  // Lay the session out line by line, with the moment each character appears
  type Run = { text: string; at: number[]; acc: number }
  const rows: Run[][] = []
  const cursor: TerminalShape['cursor'] = []
  let t = 0.6
  const typed = (text: string) => text.split('').map(() => (t += TYPE * (0.6 + Math.random() * 0.9)))
  for (const line of lines) {
    const promptAt = PROMPT.split('').map(() => t)
    const cmdAt = typed(line.cmd)
    rows.push([
      { text: PROMPT, at: promptAt, acc: 1 },
      { text: line.cmd, at: cmdAt, acc: 0 },
    ])
    t += BEFORE_OUTPUT
    for (const out of line.out) {
      rows.push([{ text: out, at: out.split('').map(() => t), acc: out.startsWith('Accepted') ? 1 : 0 }])
      t += LINE_GAP
    }
    t += AFTER_COMMAND
  }
  // The last prompt, waiting with the cursor
  rows.push([{ text: PROMPT, at: PROMPT.split('').map(() => t), acc: 1 }])
  const typingEnds = t

  // Draw the text on a canvas, and turn its ink into dots
  const fontPx = 40
  const lineH = fontPx * 1.45
  const font = `600 ${fontPx}px "JetBrains Mono Variable", ui-monospace, monospace`
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d', { willReadFrequently: true })!
  g.font = font
  const charW = g.measureText('M').width
  const cols = Math.max(...rows.map((r) => r.reduce((n, run) => n + run.text.length, 0)))
  canvas.width = Math.ceil(cols * charW + 8)
  canvas.height = Math.ceil(rows.length * lineH + 8)
  g.font = font
  g.textBaseline = 'top'
  g.fillStyle = '#fff'

  // Canvas px → window units: fit the text area under the title bar
  const pad = 0.4
  const areaW = w - pad * 2
  const areaH = h - bar - pad * 1.6
  const s = Math.min(areaW / canvas.width, areaH / canvas.height)
  const x0 = left + pad
  const y0 = top - bar - pad * 0.8
  const toX = (px: number) => x0 + px * s
  const toY = (py: number) => y0 - py * s

  // Which character (and so which moment and colour) each column of each row belongs to
  const cellAt: { at: number; acc: number }[][] = rows.map((row, r) => {
    const cells: { at: number; acc: number }[] = []
    let col = 0
    for (const run of row) {
      g.fillText(run.text, 4 + col * charW, 4 + r * lineH)
      run.text.split('').forEach((_, i) => cells.push({ at: run.at[i], acc: run.acc }))
      col += run.text.length
      // the cursor moves along as each character of a command is typed
      if (run.acc === 0 && rows[r].length > 1) {
        run.at.forEach((at, i) => cursor.push({ t: at, x: toX(4 + (col - run.text.length + i + 1) * charW), y: toY(4 + r * lineH) }))
      }
    }
    // the cursor sits after the prompt when a prompt appears
    if (row[0].text === PROMPT) cursor.push({ t: row[0].at[0], x: toX(4 + PROMPT.length * charW), y: toY(4 + r * lineH) })
    return cells
  })
  cursor.sort((a, b) => a.t - b.t)

  const img = g.getImageData(0, 0, canvas.width, canvas.height).data
  const step = 2
  for (let py = 0; py < canvas.height; py += step) {
    const r = Math.floor((py - 4) / lineH)
    if (r < 0 || r >= rows.length) continue
    for (let px = 0; px < canvas.width; px += step) {
      if (img[(py * canvas.width + px) * 4 + 3] < 120) continue
      const c = cellAt[r][Math.floor((px - 4) / charW)]
      if (!c) continue
      put(toX(px + Math.random() * step), toY(py + Math.random() * step), 0.06, KIND.text, c.at, c.acc)
    }
  }

  // The window title, always shown, faint, centred in the bar
  {
    const title = 'gurjeet@nst: ~/stack'
    const tc = document.createElement('canvas')
    const tg = tc.getContext('2d', { willReadFrequently: true })!
    tg.font = `500 30px "JetBrains Mono Variable", ui-monospace, monospace`
    tc.width = Math.ceil(tg.measureText(title).width + 8)
    tc.height = 40
    tg.font = `500 30px "JetBrains Mono Variable", ui-monospace, monospace`
    tg.textBaseline = 'top'
    tg.fillStyle = '#fff'
    tg.fillText(title, 4, 4)
    const ti = tg.getImageData(0, 0, tc.width, tc.height).data
    const ts = (bar * 0.42) / 30
    for (let py = 0; py < tc.height; py += 2)
      for (let px = 0; px < tc.width; px += 2)
        if (ti[(py * tc.width + px) * 4 + 3] > 120)
          put((px - tc.width / 2) * ts, ly + bar * 0.21 - py * ts, 0.03, KIND.text, -1, 0.3)
  }

  // The cursor: a block, built at the origin; the shader moves it
  const cell = { w: charW * s * 0.9, h: fontPx * s * 1.05 }
  for (let i = 0; i < 260; i++) put(Math.random() * cell.w, -Math.random() * cell.h, 0.07, KIND.cursor, -1, 1)

  const count = kinds.length
  return {
    positions: new Float32Array(pos),
    seeds: new Float32Array(seed),
    dirs: new Float32Array(dir),
    kind: new Float32Array(kinds),
    appear: new Float32Array(appear),
    accent: new Float32Array(accent),
    count,
    loop: typingEnds + HOLD,
    cursor,
    cell,
  }
}

/** Where the cursor is at a moment in the loop, and whether it is mid-typing (then it doesn't blink). */
export function cursorAt(shape: TerminalShape, clock: number) {
  let cur = shape.cursor[0]
  let i = 0
  while (i + 1 < shape.cursor.length && shape.cursor[i + 1].t <= clock) i++
  cur = shape.cursor[i]
  const typing = clock - cur.t < 0.5
  return { x: cur.x, y: cur.y, typing, shown: clock >= shape.cursor[0].t, index: i }
}

/** Does a ray (in the window's own space) hit the window? */
export function rayHitsTerminal(origin: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }) {
  if (Math.abs(d.z) < 1e-6) return false
  const t = -origin.z / d.z
  if (t < 0) return false
  const x = origin.x + d.x * t
  const y = origin.y + d.y * t
  return Math.abs(x) <= TERM.w / 2 && y >= TERM.bottom && y <= TERM.bottom + TERM.h
}
