import { useMemo } from 'react'
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { ROOM } from './palette'

const STEP = 2

/** Grid lines on the floor, ceiling and three walls, like a wireframe box you look into. */
function buildGrid() {
  const { x, bottom, top, back, front } = ROOM
  const pts: number[] = []
  const line = (a: number[], b: number[]) => pts.push(...a, ...b)

  for (let i = -x; i <= x; i += STEP) {
    line([i, bottom, back], [i, bottom, front]) // floor, front-to-back
    line([i, top, back], [i, top, front]) // ceiling
    line([i, bottom, back], [i, top, back]) // back wall, vertical
  }
  for (let z = back; z <= front; z += STEP) {
    line([-x, bottom, z], [x, bottom, z]) // floor, side-to-side
    line([-x, top, z], [x, top, z]) // ceiling
    line([-x, bottom, z], [-x, top, z]) // left wall, vertical
    line([x, bottom, z], [x, top, z]) // right wall, vertical
  }
  for (let y = bottom; y <= top; y += STEP) {
    line([-x, y, back], [x, y, back]) // back wall, horizontal
    line([-x, y, back], [-x, y, front]) // left wall
    line([x, y, back], [x, y, front]) // right wall
  }

  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pts, 3))
  return geo
}

export function Room({ color, opacity }: { color: string; opacity: number }) {
  const geometry = useMemo(buildGrid, [])
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </lineSegments>
  )
}
