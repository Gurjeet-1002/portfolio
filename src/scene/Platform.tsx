import { useFrame } from '@react-three/fiber'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { useLayoutEffect, useRef } from 'react'
import { DoubleSide, Group, InstancedMesh, Object3D } from 'three'
import { PLATFORM, ROOM } from './palette'

const SPIN_SPEED = 0.22 // radians per second, about one full turn every 29 s
const TICKS = 120 // tick marks around the rim
const DASHES = 48 // dashes on the inner dashed ring

interface Props {
  color: string
  lineColor: string
}

/** Tick marks around the rim, like a dial. Every 10th one is longer. */
function RimTicks({ color }: { color: string }) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const dummy = new Object3D()
    for (let i = 0; i < TICKS; i++) {
      const a = (i / TICKS) * Math.PI * 2
      const long = i % 10 === 0
      const len = long ? 0.55 : 0.22
      const r = PLATFORM.radius - 0.12 - len / 2
      dummy.position.set(Math.sin(a) * r, 0.004, Math.cos(a) * r)
      dummy.rotation.set(0, a, 0)
      dummy.scale.set(long ? 0.045 : 0.025, 1, len)
      dummy.updateMatrix()
      ref.current!.setMatrixAt(i, dummy.matrix)
    }
    ref.current!.instanceMatrix.needsUpdate = true
  }, [])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, TICKS]}>
      <boxGeometry args={[1, 0.004, 1]} />
      <meshBasicMaterial color={color} transparent opacity={0.45} />
    </instancedMesh>
  )
}

/** A dashed ring, so the spin is easy to see. */
function DashedRing({ radius, color }: { radius: number; color: string }) {
  return (
    <>
      {Array.from({ length: DASHES }, (_, i) => {
        const a = (i / DASHES) * Math.PI * 2
        const arc = ((Math.PI * 2) / DASHES) * 0.5
        return (
          <mesh key={i} rotation-x={-Math.PI / 2} position-y={0.003}>
            <ringGeometry args={[radius - 0.02, radius + 0.02, 6, 1, a, arc]} />
            <meshBasicMaterial color={color} transparent opacity={0.35} side={DoubleSide} />
          </mesh>
        )
      })}
    </>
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
        <DashedRing radius={radius * 0.47} color={lineColor} />
        <RimTicks color={lineColor} />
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
