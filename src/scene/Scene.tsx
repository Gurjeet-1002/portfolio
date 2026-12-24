import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { Physics } from '@react-three/rapier'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Vector3 } from 'three'
import { chapters, contacts, type Chapter } from '../content'
import { Letters } from './Letters'
import { DottedConnect } from './DottedConnect'
import { DottedHackathon } from './DottedHackathon'
import { DottedProjects } from './DottedProjects'
import { DottedTerminal } from './DottedTerminal'
import { JourneyMountain } from './JourneyMountain'
import { ParticleBust } from './ParticleBust'
import { palette } from './palette'
import { renderInfo } from '../components/FpsMeter'
import { Platform } from './Platform'
import { Room } from './Room'

const LOOK_AT = new Vector3(0, 1.7, 0)
const ORBIT = 0.12 // how far (radians) the camera swings around the platform when the cursor reaches the edge

/**
 * The camera swings around the platform as the cursor moves (left/right orbits, up/down raises it a little),
 * so the whole stage and the grid room turn with the mouse.
 * On narrow (phone) screens the camera also moves back so the whole word fits.
 */
function CameraRig() {
  const orbit = useRef({ yaw: 0, height: 5.6, distance: 20 })
  useFrame(({ camera, pointer, size }, delta) => {
    const k = 1 - Math.exp(-delta * 2.2)
    const o = orbit.current
    const aspect = size.width / size.height
    // a slow drift on top, so the stage keeps breathing even when the cursor is still
    const t = performance.now() / 1000
    o.yaw += (-pointer.x * ORBIT + Math.sin(t * 0.17) * 0.035 - o.yaw) * k
    o.height += (5.6 + pointer.y * 1.2 + Math.sin(t * 0.23) * 0.18 - o.height) * k
    o.distance += (Math.min(55, Math.max(20, 34 / aspect)) - o.distance) * k
    camera.position.set(Math.sin(o.yaw) * o.distance, o.height, Math.cos(o.yaw) * o.distance)
    // on tall (phone) screens, aim higher: the stage sits lower, clear of the text above it
    const tall = Math.min(1, Math.max(0, (1 - aspect) / 0.5))
    camera.lookAt(LOOK_AT.x, LOOK_AT.y + tall * 6.5, LOOK_AT.z)
  })
  return null
}

/** What the TECH STACK terminal types (from the chapter that has one) */
const TERMINAL_LINES = chapters.find((c) => c.terminal)?.terminal
const TERMINAL_TAGS = chapters.find((c) => c.tags)?.tags ?? []
/** The tags orbiting the HACKATHONS clock */
const HACKATHON_TAGS = chapters.find((c) => c.orbit)?.orbit ?? []

export function Scene({ chapter, ready, burst }: { chapter: Chapter; ready: boolean; burst: boolean }) {
  const colors = palette[chapter.theme]
  // Quality adapts to the laptop: sharp (up to 1.5× pixels, glow on) to start with. If the frame
  // rate stays low, it renders fewer pixels and turns the glow off, so slower laptops stay smooth.
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio || 1, 1.5))
  const [lite, setLite] = useState(false)
  // The site's own big moments (a pop-up opening or closing, a slide change) make every dot burst
  // apart at once. That dip is not the laptop being slow, so the quality check ignores the next 3 s.
  const calmAfter = useRef(0)
  useEffect(() => {
    calmAfter.current = performance.now() + 3000
  }, [burst, chapter.id])
  const slowDown = () => {
    if (performance.now() < calmAfter.current) return
    setDpr(1) // one step, so the canvas is resized once rather than again and again
    setLite(true)
  }
  // If the browser ever drops the 3D (it can on weaker graphics chips), the canvas would stay
  // black. Instead, start a fresh one, in lite mode.
  const [canvasKey, setCanvasKey] = useState(0)

  // While a pop-up (certificate, resume, map, project) is open, the 3D behind it is frozen once its
  // dots have blown apart: the last frame stays on screen and the graphics card does no work at all,
  // so the pop-up and its picture get the whole machine, on any laptop.
  const [frozen, setFrozen] = useState(false)
  const three = useRef<{ clock: { getDelta: () => number } } | null>(null)
  useEffect(() => {
    if (!burst) {
      // un-freeze, and reset the clock so the first frame back doesn't jump by the time it was frozen
      three.current?.clock.getDelta()
      setFrozen(false)
      return
    }
    const t = window.setTimeout(() => setFrozen(true), 1300)
    return () => window.clearTimeout(t)
  }, [burst])
  useEffect(() => {
    if (!frozen) three.current?.clock.getDelta()
  }, [frozen])
  // for the ?fps speed meter
  renderInfo.quality = lite ? 'lite' : 'high'
  renderInfo.dpr = dpr
  return (
    <div className="fixed inset-0">
      <Canvas
        key={canvasKey}
        frameloop={frozen ? 'never' : 'always'}
        shadows
        dpr={dpr}
        gl={{ powerPreference: 'high-performance' }}
        onCreated={(state) => {
          const { gl } = state
          three.current = state
          gl.domElement.addEventListener(
            'webglcontextlost',
            (e) => {
              e.preventDefault()
              setLite(true)
              setDpr(1)
              window.setTimeout(() => setCanvasKey((k) => k + 1), 300)
            },
            { once: true },
          )
          // the graphics chip's name, for the ?fps speed meter
          const ctx = gl.getContext()
          const info = ctx.getExtension('WEBGL_debug_renderer_info')
          renderInfo.gpu = String(info ? ctx.getParameter(info.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER))
            .replace(/^ANGLE \((.*)\)$/, '$1')
            .replace(/, (or similar|Unspecified Version).*$/, '')
        }}
        camera={{ position: [0, 6.2, 19], fov: 36 }}
      >
        {/* Lite mode only when the laptop stays slow: about 4 s of low frame rates, well below the screen's refresh */}
        <PerformanceMonitor
          ms={400}
          iterations={10}
          bounds={(refresh) => (refresh > 100 ? [45, 90] : [35, 50])}
          flipflops={2}
          onDecline={slowDown}
          onFallback={slowDown}
        />
        <ambientLight intensity={chapter.theme === 'dark' ? 0.55 : 0.9} />
        <directionalLight
          position={[-4, 9, 6]}
          intensity={2.2}
          castShadow
          shadow-mapSize={[1024, 1024]}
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

        {/* Gurjeet's dotted bust, standing on the platform: shown on the intro.
            It blasts apart while the resume panel is open (burst) and gathers again when it closes. */}
        <Suspense fallback={null}>
          <ParticleBust
            visible={ready && chapter.kind === 'intro' && !burst}
            color={colors.letter}
            dark={chapter.theme === 'dark'}
          />
        </Suspense>

        {/* TRIAL: the JOURNEY slide's dotted map, mountains, route and flag */}
        <JourneyMountain
          visible={ready && chapter.dots === 'journey' && !burst}
          color={colors.letter}
          dark={chapter.theme === 'dark'}
        />

        {/* The TECH STACK slide's dotted terminal, typing out the stack */}
        {/* (always mounted, so it can blow apart as you leave the slide, like the mountain) */}
        {TERMINAL_LINES && (
          <DottedTerminal
            visible={ready && chapter.dots === 'terminal' && !burst}
            color={colors.letter}
            dark={chapter.theme === 'dark'}
            lines={TERMINAL_LINES}
            tags={TERMINAL_TAGS}
          />
        )}

        {/* The HACKATHONS slide: a countdown clock that bursts into a laptop on a podium */}
        <DottedHackathon
          visible={ready && chapter.dots === 'hackathon' && !burst}
          color={colors.letter}
          dark={chapter.theme === 'dark'}
          tags={HACKATHON_TAGS}
        />

        {/* The PROJECTS slide: a dotted digital globe with deploy arcs, rings and orbiting windows */}
        <DottedProjects
          visible={ready && chapter.dots === 'projects' && !burst}
          color={colors.letter}
          dark={chapter.theme === 'dark'}
        />

        {/* The CONTACT slide: a dotted burst with the social apps orbiting it, each linked to the core */}
        <DottedConnect
          visible={ready && chapter.dots === 'connect' && !burst}
          color={colors.letter}
          dark={chapter.theme === 'dark'}
          contacts={contacts}
        />

        <Suspense fallback={null}>
          <Physics gravity={[0, -20, 0]}>
            <Platform color={colors.platform} lineColor={colors.line} />
            {/* key = chapter id, so each chapter gets a fresh set of letters that drop in */}
            {ready && <Letters key={chapter.id} word={chapter.word} color={colors.letter} />}
          </Physics>
        </Suspense>

        <CameraRig />

        {/* A soft glow on everything bright (the dots, sparks, orange accents and letter highlights),
            and darker corners that pull the eye to the middle of the stage */}
        {/* (it stays loaded and is just switched off in lite mode: tearing it down mid-animation
            is what could leave the screen black) */}
        <EffectComposer enabled={!lite} multisampling={2}>
          <Bloom mipmapBlur intensity={0.6} luminanceThreshold={0.78} luminanceSmoothing={0.2} radius={0.65} />
          <Vignette offset={0.28} darkness={0.62} eskil={false} />
        </EffectComposer>
      </Canvas>
    </div>
  )
}
