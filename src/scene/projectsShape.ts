/**
 * The PROJECTS slide's dotted scene: how a project gets made, in one loop.
 *
 *   Blueprint → build → exploded view → gallery → back to the blueprint.
 *
 * - A blueprint: a drafting board tilted towards you, with a dotted grid and the flat plans of an
 *   app screen's layers drawn on it.
 * - The app screen: five layers (code at the back, the background, a layout grid, images and
 *   cards, text and buttons at the front). Each layer lifts off the board, stands up and lands in
 *   place; then the screen turns and pulls apart into its layers (an exploded view), joined by
 *   dotted lines at the corners, and snaps back.
 * - A gallery: a ring of small project cards behind it, which turns to the next one.
 *
 * Screen dots are stored in the screen's own flat space (x across, y up, z = 0) with their layer;
 * the shader places them on the board, stands them up, spreads the layers and turns the screen.
 * Board dots are stored as board coordinates. Gallery cards are built at the origin and moved by
 * the shader to their place on the ring.
 */

export const PJ = {
  board: 0, // the blueprint grid and its border (board coordinates)
  code: 1, // layer 0
  bgEdge: 2, // layer 1
  bgFill: 3,
  grid: 4, // layer 2
  media: 5, // layer 3: images and cards
  mediaFill: 6,
  text: 7, // layer 4: text and buttons
  button: 8,
  link: 9, // the dotted lines joining the layers' corners in the exploded view
  cardEdge: 10, // gallery cards
  cardBody: 11,
  cardInk: 12,
}

export const LAYERS = 5
/** The app screen */
export const SCREEN = { w: 5.2, h: 3.3, y: 4.3 }
/** The drafting board: centre, tilt (radians from flat) and scale of the drawing on it */
export const BOARD = { y: 2.75, z: 0.9, tilt: (52 * Math.PI) / 180, scale: 0.8, w: 7.2, h: 4.6 }
export const GALLERY = 8

export interface ProjectsShape {
  count: number
  positions: Float32Array
  kind: Float32Array
  /** which layer (screen dots), which card (gallery dots), 0..1 along a link */
  layer: Float32Array
  tint: Float32Array
  seeds: Float32Array
  dirs: Float32Array
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)

function textDots(text: string, px: number, height: number, weight = 600, family = '"JetBrains Mono Variable", ui-monospace, monospace') {
  const font = `${weight} ${px}px ${family}`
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
      if (img[(y * c.width + x) * 4 + 3] > 120) out.push({ x: (x + Math.random() * 2) * s, y: -(y + Math.random() * 2 - c.height / 2) * s })
  return { dots: out, width: c.width * s }
}

export function buildProjects(): ProjectsShape {
  const pos: number[] = []
  const kind: number[] = []
  const layer: number[] = []
  const tint: number[] = []
  const put = (x: number, y: number, z: number, k: number, l: number, a = 0) => {
    pos.push(x, y, z)
    kind.push(k)
    layer.push(l)
    tint.push(a)
  }
  const line = (x0: number, y0: number, x1: number, y1: number, n: number, k: number, l: number, a = 0) => {
    for (let i = 0; i < n; i++) {
      const u = Math.random()
      put(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 0, k, l, a)
    }
  }
  const rect = (x0: number, y0: number, x1: number, y1: number, d: number, k: number, l: number, a = 0) => {
    line(x0, y0, x1, y0, (x1 - x0) * d, k, l, a)
    line(x0, y1, x1, y1, (x1 - x0) * d, k, l, a)
    line(x0, y0, x0, y1, (y1 - y0) * d, k, l, a)
    line(x1, y0, x1, y1, (y1 - y0) * d, k, l, a)
  }
  const fill = (x0: number, y0: number, x1: number, y1: number, d: number, k: number, l: number, a = 0) => {
    for (let i = 0; i < (x1 - x0) * (y1 - y0) * d; i++) put(rand(x0, x1), rand(y0, y1), 0, k, l, a)
  }

  // --- The blueprint board: grid, border, and a few dimension marks
  {
    const hw = BOARD.w / 2
    const hh = BOARD.h / 2
    for (let x = -hw; x <= hw + 0.01; x += 0.36) line(x, -hh, x, hh, 70, PJ.board, 0)
    for (let y = -hh; y <= hh + 0.01; y += 0.36) line(-hw, y, hw, y, 100, PJ.board, 0)
    rect(-hw - 0.15, -hh - 0.15, hw + 0.15, hh + 0.15, 160, PJ.board, 1)
    // dimension lines along the top and the side, with end ticks
    line(-2.6 * BOARD.scale, hh - 0.25, 2.6 * BOARD.scale, hh - 0.25, 260, PJ.board, 1, 1)
    line(-hw + 0.25, -1.65 * BOARD.scale, -hw + 0.25, 1.65 * BOARD.scale, 160, PJ.board, 1, 1)
  }

  // --- The app screen, layer by layer (screen space: x ±2.6, y ±1.65)
  const W = SCREEN.w / 2
  const H = SCREEN.h / 2

  // Layer 0: code, at the back
  {
    const lines = [
      'export function Project() {',
      '  const [data] = useData()',
      '  return (',
      '    <Layout>',
      '      <Hero title="Projects" />',
      '      <Cards items={data} />',
      '    </Layout>',
      '  )',
      '}',
    ]
    lines.forEach((ln, i) => {
      const t = textDots(ln, 34, 0.2, 500)
      for (const d of t.dots) put(-W + 0.3 + d.x, H - 0.35 - i * 0.33 + d.y, 0, PJ.code, 0, i === 0 || i === 4 ? 0.8 : 0.35)
    })
  }

  // Layer 1: the background: a rounded window, title bar and lights
  {
    rect(-W, -H, W, H, 120, PJ.bgEdge, 1)
    line(-W, H - 0.32, W, H - 0.32, 300, PJ.bgEdge, 1)
    fill(-W, -H, W, H, 260, PJ.bgFill, 1)
    ;[0, 1, 2].forEach((i) => {
      for (let k = 0; k < 40; k++) {
        const a = Math.random() * Math.PI * 2
        const r = Math.sqrt(Math.random()) * 0.06
        put(-W + 0.22 + i * 0.17 + Math.cos(a) * r, H - 0.16 + Math.sin(a) * r, 0, PJ.bgEdge, 1, i === 0 ? 1 : 0.3)
      }
    })
  }

  // Layer 2: the layout grid: 12 columns and a few rows, dashed
  {
    const x0 = -W + 0.25
    const x1 = W - 0.25
    const colW = (x1 - x0) / 12
    for (let c = 0; c <= 12; c++) {
      const x = x0 + c * colW
      for (let i = 0; i < 70; i++) {
        const y = rand(-H + 0.15, H - 0.45)
        if (Math.floor((y + 10) / 0.09) % 2 === 0) put(x, y, 0, PJ.grid, 2, 0.6)
      }
    }
    for (const y of [H - 0.45, 0.0, -0.35, -H + 0.15]) line(x0, y, x1, y, 160, PJ.grid, 2, 0.6)
  }

  // Layer 3: images and cards
  {
    // a hero image: a frame with a sun and mountains
    const ix0 = -W + 0.3
    const ix1 = -0.2
    const iy0 = 0.1
    const iy1 = H - 0.55
    rect(ix0, iy0, ix1, iy1, 110, PJ.media, 3)
    fill(ix0, iy0, ix1, iy1, 140, PJ.mediaFill, 3)
    for (let k = 0; k < 120; k++) {
      const a = Math.random() * Math.PI * 2
      const r = Math.sqrt(Math.random()) * 0.17
      put(ix1 - 0.5 + Math.cos(a) * r, iy1 - 0.35 + Math.sin(a) * r, 0, PJ.media, 3, 1)
    }
    const peaks: [number, number][] = [
      [ix0, iy0 + 0.05], [ix0 + 0.6, iy0 + 0.6], [ix0 + 1.0, iy0 + 0.3], [ix0 + 1.55, iy0 + 0.82], [ix1, iy0 + 0.1],
    ]
    for (let i = 0; i < peaks.length - 1; i++) line(peaks[i][0], peaks[i][1], peaks[i + 1][0], peaks[i + 1][1], 80, PJ.media, 3)
    // three cards along the bottom
    const cw = (SCREEN.w - 0.6 - 0.4) / 3
    for (let c = 0; c < 3; c++) {
      const x0 = -W + 0.3 + c * (cw + 0.2)
      rect(x0, -H + 0.25, x0 + cw, -0.5, 90, PJ.media, 3)
      fill(x0 + 0.1, -0.95, x0 + cw - 0.1, -0.6, 160, PJ.mediaFill, 3, c === 1 ? 0.6 : 0)
    }
  }

  // Layer 4: text and buttons, at the front
  {
    // nav: a logo dot and three links
    for (let k = 0; k < 50; k++) {
      const a = Math.random() * Math.PI * 2
      put(0.15 + Math.cos(a) * 0.07, H - 0.6 + Math.sin(a) * 0.07, 0, PJ.text, 4, 1)
    }
    for (let i = 0; i < 3; i++) line(1.0 + i * 0.5, H - 0.6, 1.3 + i * 0.5, H - 0.6, 30, PJ.text, 4)
    // the heading
    const head = textDots('Projects', 64, 0.48, 700, '"Inter Variable", system-ui, sans-serif')
    for (const d of head.dots) put(0.15 + d.x, 0.95 + d.y, 0, PJ.text, 4)
    // two lines of body text
    line(0.15, 0.55, 2.2, 0.55, 140, PJ.text, 4)
    line(0.15, 0.4, 1.7, 0.4, 110, PJ.text, 4)
    // a button, orange
    const bx0 = 0.15
    const by0 = -0.2
    const bx1 = 1.35
    const by1 = 0.12
    rect(bx0, by0, bx1, by1, 140, PJ.button, 4, 1)
    fill(bx0, by0, bx1, by1, 500, PJ.button, 4, 1)
    // card captions
    const cw = (SCREEN.w - 0.6 - 0.4) / 3
    for (let c = 0; c < 3; c++) {
      const x0 = -W + 0.3 + c * (cw + 0.2)
      line(x0 + 0.1, -1.15, x0 + cw * 0.7, -1.15, 50, PJ.text, 4)
      line(x0 + 0.1, -1.3, x0 + cw * 0.45, -1.3, 34, PJ.text, 4)
    }
  }

  // --- The exploded view's corner links: from the back layer to the front one
  for (const [x, y] of [[-W, -H], [W, -H], [-W, H], [W, H]]) {
    for (let i = 0; i < 90; i++) put(x, y, 0, PJ.link, Math.random(), 0.4)
  }

  // --- The gallery: small project cards, built at the origin
  const cw = 1.45
  const ch = 0.95
  for (let g = 0; g < GALLERY; g++) {
    const l = -cw / 2
    const r = cw / 2
    const b = -ch / 2
    const t = ch / 2
    rect(l, b, r, t, 110, PJ.cardEdge, g)
    line(l, t - 0.18, r, t - 0.18, 90, PJ.cardEdge, g)
    fill(l, b, r, t, 500, PJ.cardBody, g)
    const ink = (x: number, y: number, a = 0) => put(x, y, 0, PJ.cardInk, g, a)
    const x0 = l + 0.12
    const x1 = r - 0.12
    const y0 = b + 0.1
    const y1 = t - 0.28
    const type = g % 4
    if (type === 0) {
      ;[0.35, 0.6, 0.45, 0.85, 0.7, 0.95].forEach((v, i) => {
        for (let k = 0; k < 60 * v; k++) ink(x0 + 0.03 + i * 0.2 + Math.random() * 0.11, y0 + Math.random() * (y1 - y0) * v, i === 5 ? 1 : 0)
      })
    } else if (type === 1) {
      ;[0.55, 0.8, 0.4, 0.7, 0.3].forEach((v, i) => {
        const ind = [0, 0.1, 0.2, 0.1, 0][i]
        for (let k = 0; k < 50 * v; k++) ink(x0 + ind + Math.random() * (x1 - x0 - ind) * v, y1 - 0.03 - i * 0.12, k < 8 ? 1 : 0)
      })
    } else if (type === 2) {
      for (let k = 0; k < 200; k++) {
        const u = Math.random()
        ink(x0 + (x1 - x0) * u, y0 + (y1 - y0) * (0.15 + 0.7 * u + 0.1 * Math.sin(u * 11)), 1)
      }
    } else {
      for (let k = 0; k < 130; k++) ink(rand(x0, x1), rand(y1 - 0.25, y1), 0.35)
      for (let c = 0; c < 3; c++) for (let k = 0; k < 40; k++) ink(rand(x0 + c * 0.4, x0 + c * 0.4 + 0.32), rand(y0, y0 + 0.2))
    }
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
    layer: new Float32Array(layer),
    tint: new Float32Array(tint),
    seeds,
    dirs,
  }
}

/** Does a ray (in the scene's own space) hit the scene's area? */
export function rayHitsProjects(origin: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }) {
  if (Math.abs(d.z) < 1e-6) return false
  const t = (0 - origin.z) / d.z
  if (t < 0) return false
  const x = origin.x + d.x * t
  const y = origin.y + d.y * t
  return Math.abs(x) <= 4.4 && y >= 1.3 && y <= SCREEN.y + SCREEN.h / 2 + 0.6
}
