import { Canvas, useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Mesh } from 'three'
import type { Theme } from '../content'

// Placeholder 3D layer. Step 3 replaces this with the wireframe room and the platform.
function Knot({ theme }: { theme: Theme }) {
  const ref = useRef<Mesh>(null)
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.4
  })
  return (
    <mesh ref={ref}>
      <torusKnotGeometry args={[1, 0.3, 200, 32]} />
      <meshStandardMaterial
        color={theme === 'dark' ? '#e8e8e8' : '#1a1a1a'}
        metalness={0.3}
        roughness={0.35}
      />
    </mesh>
  )
}

export function Scene({ theme }: { theme: Theme }) {
  return (
    <div className="fixed inset-0">
      <Canvas camera={{ position: [0, 0, 6] }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[3, 3, 3]} intensity={2} />
        <Knot theme={theme} />
      </Canvas>
    </div>
  )
}
