import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useRef } from 'react'
import type { Mesh } from 'three'

// Temporary smoke test: proves React Three Fiber + Tailwind are working.
// This will be replaced by the real hero scene in the next step.
function SpinningKnot() {
  const ref = useRef<Mesh>(null)
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.6
  })
  return (
    <mesh ref={ref}>
      <torusKnotGeometry args={[1, 0.3, 200, 32]} />
      <meshStandardMaterial color="#8b5cf6" metalness={0.6} roughness={0.2} />
    </mesh>
  )
}

export default function App() {
  return (
    <main className="relative h-full w-full">
      <Canvas camera={{ position: [0, 0, 5] }}>
        <ambientLight intensity={0.4} />
        <directionalLight position={[3, 3, 3]} intensity={2} />
        <SpinningKnot />
        <OrbitControls enableZoom={false} />
      </Canvas>
      <p className="pointer-events-none absolute bottom-8 w-full text-center text-sm tracking-widest text-white/60 uppercase">
        Setup complete — drag to rotate
      </p>
    </main>
  )
}
