import { useMemo } from 'react'
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { ROOM } from './palette'

const STEP = 3 // size of one grid square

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

/** The box's own edges (where walls meet the floor, ceiling and back), drawn stronger so the room reads clearly. */
function buildEdges() {
  const { x, bottom, top, back, front } = ROOM
  const c = [
    [-x, bottom, back], [x, bottom, back], [x, top, back], [-x, top, back], // back wall
  ]
  const pts: number[] = []
  const line = (a: number[], b: number[]) => pts.push(...a, ...b)
  for (let i = 0; i < 4; i++) {
    line(c[i], c[(i + 1) % 4]) // back frame
    line(c[i], [c[i][0], c[i][1], front]) // the four long corner edges
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pts, 3))
  return geo
}

export function Room({ color, opacity }: { color: string; opacity: number }) {
  const grid = useMemo(buildGrid, [])
  const edges = useMemo(buildEdges, [])
  return (
    <group>
      <lineSegments geometry={grid}>
        <lineBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
      </lineSegments>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={color} transparent opacity={Math.min(1, opacity * 2.2)} depthWrite={false} />
      </lineSegments>
    </group>
  )
}
