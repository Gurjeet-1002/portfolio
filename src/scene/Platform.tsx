import { useFrame } from '@react-three/fiber'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { useLayoutEffect, useRef } from 'react'
import { DoubleSide, Group, InstancedMesh, Object3D } from 'three'
import { PLATFORM, ROOM } from './palette'

const SPIN_SPEED = 0.08 // radians per second: a slow, calm turn (about 80 s per turn)

interface Props {
  color: string
  lineColor: string
}

/** A ring of small dots, like the dotted rings in the reference. As the disc turns, the dots drift by. */
function DottedRing({ radius, count, color }: { radius: number; count: number; color: string }) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const dummy = new Object3D()
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      dummy.position.set(Math.sin(a) * radius, 0.004, Math.cos(a) * radius)
      dummy.rotation.set(-Math.PI / 2, 0, 0)
      dummy.updateMatrix()
      ref.current!.setMatrixAt(i, dummy.matrix)
    }
    ref.current!.instanceMatrix.needsUpdate = true
  }, [radius, count])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <circleGeometry args={[0.028, 8]} />
      <meshBasicMaterial color={color} transparent opacity={0.4} />
    </instancedMesh>
  )
}

/** The round pedestal the letters stand on, plus invisible walls so thrown letters stay in the room. */
export function Platform({ color, lineColor }: Props) {
  const { radius, height } = PLATFORM
  const { x, bottom, top, back, front } = ROOM
  const midY = (bottom + top) / 2
  const halfY = (top - bottom) / 2
  const midZ = (back + front) / 2
  const halfZ = (front - back) / 2

  // The disc spins slowly. Only the look spins: its collider is a perfect cylinder, so physics is unchanged.
  const spinner = useRef<Group>(null)
  useFrame((_, delta) => {
    if (spinner.current) spinner.current.rotation.y += Math.min(delta, 0.05) * SPIN_SPEED
  })

  return (
    <>
      <RigidBody type="fixed" colliders={false} friction={1}>
        <CylinderCollider args={[height / 2, radius]} position={[0, -height / 2, 0]} />
      </RigidBody>

      <group ref={spinner}>
        <mesh position={[0, -height / 2, 0]} receiveShadow>
          <cylinderGeometry args={[radius, radius, height, 128]} />
          <meshStandardMaterial color={color} roughness={0.9} metalness={0} envMapIntensity={0.12} />
        </mesh>

        {/* Thin solid rings */}
        {[radius * 0.32, radius * 0.62].map((r) => (
          <mesh key={r} rotation-x={-Math.PI / 2} position-y={0.002}>
            <ringGeometry args={[r - 0.012, r + 0.012, 128]} />
            <meshBasicMaterial color={lineColor} transparent opacity={0.22} side={DoubleSide} />
          </mesh>
        ))}
        <DottedRing radius={radius * 0.47} count={90} color={lineColor} />
        <DottedRing radius={radius * 0.82} count={150} color={lineColor} />
      </group>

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
