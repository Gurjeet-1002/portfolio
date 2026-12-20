/**
 * Builds the dotted bust from Gurjeet's portrait.
 *
 * public/bust/portrait.png is made by scripts/make-portrait.py from a photo:
 *   red = brightness, green = depth (255 = closest to the viewer), blue = 255 inside the person.
 * Dots are scattered over the person, more of them where the photo is bright, and pushed forwards
 * by the depth, so the portrait is a 3D relief made of dots that can turn and catch the light.
 */

export interface BustPoints {
  positions: Float32Array
  /** Random 0–1 per point (size, shimmer, scatter speed) */
  seeds: Float32Array
  /** Random direction per point, for scattering */
  dirs: Float32Array
  /** Brightness of the photo at that point (0–1) */
  shade: Float32Array
  /** Which way the surface faces at each point (dots facing away from the camera are hidden) */
  normals: Float32Array
}

/** Size of the portrait in bust units. The head turns around y = 2.4, the bottom sits at y = 0.75. */
const WIDTH = 4.7
const BOTTOM = 0.75
const DEPTH = 1.5

export function buildPortrait(image: HTMLImageElement, count: number): BustPoints {
  const size = image.naturalWidth
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(image, 0, 0)
  const px = ctx.getImageData(0, 0, size, size).data

  const at = (x: number, y: number, ch: number) => {
    const cx = Math.min(size - 1, Math.max(0, x))
    const cy = Math.min(size - 1, Math.max(0, y))
    return px[(cy * size + cx) * 4 + ch] / 255
  }

  const positions = new Float32Array(count * 3)
  const seeds = new Float32Array(count)
  const dirs = new Float32Array(count * 3)
  const shade = new Float32Array(count)
  const normals = new Float32Array(count * 3)
  const unit = WIDTH / size

  let n = 0
  let guard = 0
  while (n < count && guard++ < count * 60) {
    const u = Math.random() * size
    const v = Math.random() * size
    const x = Math.floor(u)
    const y = Math.floor(v)
    if (at(x, y, 2) < 0.5) continue // background

    const lum = at(x, y, 0)
    // More dots where the photo is bright; dark areas (turban, beard) still get a sprinkling.
    // The bottom of the chest fades out instead of ending on a hard line.
    const fade = Math.min(1, (size - v) / (size * 0.16))
    if (Math.random() > (0.1 + 0.9 * Math.pow(lum, 1.15)) * fade) continue

    const depth = at(x, y, 1)
    const px3 = (u - size / 2) * unit
    const py3 = BOTTOM + (size - v) * unit
    const pz3 = (depth - 0.5) * DEPTH + (Math.random() - 0.5) * 0.03
    positions.set([px3, py3, pz3], n * 3)

    // Surface direction from how the depth changes around this pixel.
    const dzdx = ((at(x + 2, y, 1) - at(x - 2, y, 1)) * DEPTH) / (4 * unit)
    const dzdy = ((at(x, y - 2, 1) - at(x, y + 2, 1)) * DEPTH) / (4 * unit)
    const l = Math.hypot(dzdx, dzdy, 1)
    const nx = -dzdx / l
    const ny = -dzdy / l
    const nz = 1 / l
    normals.set([nx, ny, nz], n * 3)

    seeds[n] = Math.random()
    shade[n] = lum * fade

    // Scatter direction: mostly outwards from the surface, with some randomness.
    const rx = nx + (Math.random() - 0.5) * 1.4
    const ry = ny + (Math.random() - 0.5) * 1.4 + 0.3
    const rz = nz + (Math.random() - 0.5) * 1.4
    const rl = Math.hypot(rx, ry, rz) || 1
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
