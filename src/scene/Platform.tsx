import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { DoubleSide } from 'three'
import { PLATFORM, ROOM } from './palette'

interface Props {
  color: string
  lineColor: string
}

/** The round pedestal the letters stand on, plus invisible walls so thrown letters stay in the room. */
export function Platform({ color, lineColor }: Props) {
  const { radius, height } = PLATFORM
  const { x, bottom, top, back, front } = ROOM
  const midY = (bottom + top) / 2
  const halfY = (top - bottom) / 2
  const midZ = (back + front) / 2
  const halfZ = (front - back) / 2

  return (
    <>
      <RigidBody type="fixed" colliders={false} friction={1}>
        <CylinderCollider args={[height / 2, radius]} position={[0, -height / 2, 0]} />
        <mesh position={[0, -height / 2, 0]} receiveShadow>
          <cylinderGeometry args={[radius, radius, height, 96]} />
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>

        {/* Thin rings drawn on top of the platform */}
        {[radius * 0.48, radius * 0.78].map((r) => (
          <mesh key={r} rotation-x={-Math.PI / 2} position-y={0.002}>
            <ringGeometry args={[r - 0.012, r + 0.012, 128]} />
            <meshBasicMaterial color={lineColor} transparent opacity={0.18} side={DoubleSide} />
          </mesh>
        ))}
      </RigidBody>

      {/* Room floor and invisible walls */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[x, 0.5, halfZ]} position={[0, bottom - 0.5, midZ]} />
        <CuboidCollider args={[0.5, halfY, halfZ]} position={[-x - 0.5, midY, midZ]} />
        <CuboidCollider args={[0.5, halfY, halfZ]} position={[x + 0.5, midY, midZ]} />
        <CuboidCollider args={[x, halfY, 0.5]} position={[0, midY, back - 0.5]} />
        <CuboidCollider args={[x, halfY, 0.5]} position={[0, midY, front + 0.5]} />
        <CuboidCollider args={[x, 0.5, halfZ]} position={[0, top + 0.5, midZ]} />
      </RigidBody>
    </>
  )
}
