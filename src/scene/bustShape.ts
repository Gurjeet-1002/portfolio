/**
 * Builds a head-and-shoulders bust out of points.
 *
 * The shape is described as a signed distance function (SDF): for any point in space it returns how far
 * that point is from the bust's surface (negative = inside). Smoothly blending simple shapes
 * (ellipsoids, capsules, spheres) gives a head with a jaw, nose, eye sockets, ears, neck and shoulders.
 * We then scatter random points and keep only the ones lying in a thin shell around the surface,
 * which looks like a 3D scan made of dots.
 */

type V3 = [number, number, number]

const length3 = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z)

/** Smooth union: blends two shapes with a soft seam of size k. */
function smin(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

/** Smooth subtraction: carves b out of a. */
function ssub(a: number, b: number, k: number) {
  return -smin(-a, b, k)
}

function ellipsoid(px: number, py: number, pz: number, c: V3, r: V3) {
  const x = (px - c[0]) / r[0]
  const y = (py - c[1]) / r[1]
  const z = (pz - c[2]) / r[2]
  return (length3(x, y, z) - 1) * Math.min(r[0], r[1], r[2])
}

function capsule(px: number, py: number, pz: number, a: V3, b: V3, r: number) {
  const pax = px - a[0], pay = py - a[1], paz = pz - a[2]
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2]
  const h = Math.min(1, Math.max(0, (pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz)))
  return length3(pax - bax * h, pay - bay * h, paz - baz * h) - r
}

/** Distance from (x, y, z) to the bust surface. Units: the bust is about 4 units tall, y up, face towards +z. */
export function bustSDF(x: number, y: number, z: number) {
  // Head: skull + jaw
  let head = ellipsoid(x, y, z, [0, 3.95, -0.08], [0.8, 0.95, 0.92])
  head = smin(head, ellipsoid(x, y, z, [0, 3.42, 0.12], [0.6, 0.56, 0.6]), 0.35)
  // Brow ridge, nose, lips, chin
  head = smin(head, ellipsoid(x, y, z, [0, 4.12, 0.74], [0.5, 0.1, 0.14]), 0.12)
  head = smin(head, ellipsoid(x, y, z, [0, 3.72, 0.8], [0.11, 0.24, 0.18]), 0.1)
  head = smin(head, ellipsoid(x, y, z, [0, 3.38, 0.7], [0.2, 0.07, 0.08]), 0.08)
  head = smin(head, ellipsoid(x, y, z, [0, 3.05, 0.52], [0.22, 0.14, 0.14]), 0.18)
  // Eye sockets
  head = ssub(head, length3(x - 0.29, y - 3.96, z - 0.82) - 0.15, 0.1)
  head = ssub(head, length3(x + 0.29, y - 3.96, z - 0.82) - 0.15, 0.1)
  // Ears
  head = smin(head, ellipsoid(x, y, z, [0.8, 3.82, -0.05], [0.09, 0.24, 0.16]), 0.08)
  head = smin(head, ellipsoid(x, y, z, [-0.8, 3.82, -0.05], [0.09, 0.24, 0.16]), 0.08)
  // Hair: a slightly fuller, bumpy cap on top and at the back
  const bump = Math.sin(x * 9) * Math.sin(y * 8 + z * 5) * 0.025
  head = smin(head, ellipsoid(x, y, z, [0, 4.25, -0.15], [0.86, 0.75, 0.9]) + bump, 0.15)

  // Neck, shoulders and chest
  const neck = capsule(x, y, z, [0, 2.4, -0.08], [0, 3.25, -0.02], 0.36)
  const shoulders = capsule(x, y, z, [-1.35, 2.05, -0.12], [1.35, 2.05, -0.12], 0.46)
  const chest = ellipsoid(x, y, z, [0, 1.45, -0.05], [1.85, 1.0, 0.78])
  let body = smin(shoulders, chest, 0.6)
  body = smin(body, neck, 0.35)

  return smin(head, body, 0.2)
}

/** Surface normal from the SDF (which way the surface faces). Used for shading. */
function normalAt(x: number, y: number, z: number): V3 {
  const e = 0.01
  const nx = bustSDF(x + e, y, z) - bustSDF(x - e, y, z)
  const ny = bustSDF(x, y + e, z) - bustSDF(x, y - e, z)
  const nz = bustSDF(x, y, z + e) - bustSDF(x, y, z - e)
  const l = length3(nx, ny, nz) || 1
  return [nx / l, ny / l, nz / l]
}

export interface BustPoints {
  positions: Float32Array
  /** Random 0–1 per point (size, shimmer, scatter speed) */
  seeds: Float32Array
  /** Random direction per point, for scattering */
  dirs: Float32Array
  /** How much light the point gets (0–1), for a 3D look */
  shade: Float32Array
  /** Which way the surface faces at each point (dots facing away from the camera are hidden) */
  normals: Float32Array
}

const BOTTOM = 0.75 // the bust is cut flat here
const SHELL = 0.035 // keep points this close to the surface

/** Scatters `count` points on the bust's surface. Takes ~100 ms, done once. */
export function buildBust(count: number): BustPoints {
  const positions = new Float32Array(count * 3)
  const seeds = new Float32Array(count)
  const dirs = new Float32Array(count * 3)
  const shade = new Float32Array(count)
  const normals = new Float32Array(count * 3)
  const light = (() => {
    const l = length3(0.35, 0.55, 1)
    return [0.35 / l, 0.55 / l, 1 / l]
  })()

  let n = 0
  let guard = 0
  while (n < count && guard++ < count * 400) {
    const x = (Math.random() * 2 - 1) * 2.4
    const y = BOTTOM + Math.random() * (5.25 - BOTTOM)
    const z = (Math.random() * 2 - 1) * 1.2
    const d = bustSDF(x, y, z)
    if (Math.abs(d) > SHELL) continue
    // Fewer points near the cut-off bottom, so the bust fades out instead of ending in a hard edge.
    const fade = Math.min(1, (y - BOTTOM) / 0.7)
    if (Math.random() > fade) continue

    const nrm = normalAt(x, y, z)
    positions.set([x, y, z], n * 3)
    normals.set(nrm, n * 3)
    seeds[n] = Math.random()
    shade[n] = Math.max(0.12, nrm[0] * light[0] + nrm[1] * light[1] + nrm[2] * light[2]) * fade

    // Scatter direction: mostly outwards from the surface, with some randomness.
    const rx = nrm[0] + (Math.random() - 0.5) * 1.2
    const ry = nrm[1] + (Math.random() - 0.5) * 1.2 + 0.3
    const rz = nrm[2] + (Math.random() - 0.5) * 1.2
    const rl = length3(rx, ry, rz) || 1
    dirs.set([rx / rl, ry / rl, rz / rl], n * 3)
    n++
  }

  return {
    positions: positions.subarray(0, n * 3),
    seeds: seeds.subarray(0, n),
    dirs: dirs.subarray(0, n * 3),
    shade: shade.subarray(0, n),
    normals: normals.subarray(0, n * 3),
  }
}
