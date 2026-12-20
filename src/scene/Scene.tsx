import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { Suspense } from 'react'
import { Vector3 } from 'three'
import type { Chapter } from '../content'
import { Letters } from './Letters'
import { ParticleBust } from './ParticleBust'
import { palette } from './palette'
import { Platform } from './Platform'
import { Room } from './Room'

const LOOK_AT = new Vector3(0, 1.5, 0)

/**
 * Tiny camera drift that follows the mouse, so the room feels 3D.
 * On narrow (phone) screens the camera also moves back so the whole word fits.
 */
function CameraRig() {
  useFrame(({ camera, pointer, size }, delta) => {
    const k = 1 - Math.exp(-delta * 2)
    const aspect = size.width / size.height
    const distance = Math.min(55, Math.max(18, 31 / aspect))
    camera.position.x += (pointer.x * 0.6 - camera.position.x) * k
    camera.position.y += (5.2 + pointer.y * 0.3 - camera.position.y) * k
    camera.position.z += (distance - camera.position.z) * k
    camera.lookAt(LOOK_AT)
  })
  return null
}

export function Scene({ chapter }: { chapter: Chapter }) {
  const colors = palette[chapter.theme]
  return (
    <div className="fixed inset-0">
      <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 5.2, 18], fov: 36 }}>
        <ambientLight intensity={chapter.theme === 'dark' ? 0.55 : 0.9} />
        <directionalLight
          position={[-4, 9, 6]}
          intensity={2.2}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[6, 3, 4]} intensity={0.6} />
        {/* Rim light from behind, so the letter edges glow against the dark room */}
        <directionalLight position={[0, 4, -10]} intensity={1.4} />

        {/* Soft studio reflections for the glossy letters. Built in the scene: nothing is downloaded. */}
        <Environment resolution={256} environmentIntensity={chapter.theme === 'dark' ? 0.55 : 0.8}>
          <Lightformer form="rect" intensity={3} position={[0, 6, 4]} scale={[12, 3, 1]} />
          <Lightformer form="rect" intensity={2} position={[-8, 2, 2]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
          <Lightformer form="rect" intensity={2} position={[8, 2, 2]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} />
          <Lightformer form="ring" intensity={1.5} position={[0, 3, -8]} scale={4} />
        </Environment>

        <Room color={colors.line} opacity={colors.lineOpacity} />

        {/* Dotted bust behind the platform: shown on the intro and contact chapters */}
        <ParticleBust
          visible={chapter.kind !== 'chapter'}
          color={colors.letter}
          dark={chapter.theme === 'dark'}
        />

        <Suspense fallback={null}>
          <Physics gravity={[0, -20, 0]}>
            <Platform color={colors.platform} lineColor={colors.line} />
            {/* key = chapter id, so each chapter gets a fresh set of letters that drop in */}
            <Letters key={chapter.id} word={chapter.word} color={colors.letter} />
          </Physics>
        </Suspense>

        <CameraRig />
      </Canvas>
    </div>
  )
}
