import { Html } from '@react-three/drei'
import { useFrame, useLoader, useThree, type ThreeEvent } from '@react-three/fiber'
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useEffect, useMemo, useRef } from 'react'
import { Euler, Group, Plane, Quaternion, Vector3, type BufferGeometry } from 'three'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import { CursorRing } from '../components/CustomCursor'
import { letterStore, useLetterStore } from './letterStore'
import { PLATFORM, ROOM } from './palette'

const FONT_URL = '/fonts/anton.typeface.json'

// Layout
const MAX_WIDTH = 9 // the word's length along the curve never goes past this (keeps long words on the front)
const MAX_HEIGHT = 1.85 // and letters are never taller than this
const GAP = 0.24 // space between letters
const SPACE = 0.5 // width of a space character
// Letters stand on a curve that follows the platform's front edge, like the reference.
const TEXT_RADIUS = PLATFORM.radius - 0.85
// How much each letter turns to follow the curve (1 = fully outwards, 0 = straight at the camera).
// Below 1 so letters at the ends of long words still face the viewer.
const FACE_FOLLOW = 0.45

// Intro drop
const DROP_HEIGHT = 3.5 // how high above the platform letters start falling
const DROP_DURATION = 0.9 // seconds each letter takes to land
const STAGGER = 0.09 // delay between one letter and the next

// Gliding back to place (reset button, or after falling off the disc)
const RETURN_DURATION = 1.1
const RETURN_ARC = 1.6 // how high the letter arcs on its way back

// Dragging feel
const DRAG_PULL = 9 // how strongly a dragged letter follows the cursor
const MAX_DRAG_SPEED = 18 // also the hardest you can throw

// Cursor-proximity effect on standing letters
const HOVER_RADIUS = 0.3 // in screen units (1 = half the screen height)
const HOVER_LIFT = 0.3
const HOVER_TILT = 0.16

// Drag demo: a ghost cursor grabs one letter, lifts it and drops it, on a loop, until the visitor drags for real.
const DEMO_DELAY = 1.8 // seconds after the page loads (lets the letters land first)
const DEMO_PERIOD = 4.4 // one full loop, including a pause
const DEMO_LIFT = 0.9

// Rapier body types (same numbers as RigidBodyType in @dimforge/rapier3d-compat)
const DYNAMIC = 0
const KINEMATIC = 2

/** Falls fast, then two small bounces, like something heavy landing. */
function easeOutBounce(t: number) {
  const n = 7.5625
  const d = 2.75
  if (t < 1 / d) return n * t * t
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375
  return n * (t -= 2.625 / d) * t + 0.984375
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
/** Progress (0 → 1) of a phase that runs from `from` to `to` seconds. */
const phase = (t: number, from: number, to: number) => clamp01((t - from) / (to - from))

/**
 * Where everything is at time t (seconds) in the drag demo loop:
 * the ghost cursor glides in, presses, lifts the letter, lets go (the letter bounces down) and fades away.
 */
function demoPose(t: number) {
  const approach = easeOutCubic(phase(t, 0, 0.7))
  const press = phase(t, 0.7, 0.9)
  const lift = easeInOutCubic(phase(t, 0.9, 1.7))
  const release = phase(t, 1.9, 2.05)
  const fall = phase(t, 2.05, 2.75)
  const leave = easeInOutCubic(phase(t, 2.8, 3.2))
  return {
    lift: DEMO_LIFT * (lift - easeOutBounce(fall) * lift),
    tilt: Math.sin(Math.PI * lift * (1 - fall)) * 0.14,
    ghostX: 70 * (1 - approach) + 50 * leave,
    ghostY: 55 * (1 - approach) + 30 * leave,
    ghostScale: 1 - 0.22 * press + 0.22 * release,
    ghostOpacity: approach * (1 - leave),
  }
}
const damp = (from: number, to: number, speed: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-speed * dt))

interface Glyph {
  char: string
  geometry: BufferGeometry
  half: [number, number, number]
  /** Where on the curve the letter sits, in radians. 0 = straight towards the camera. */
  angle: number
}

/** Builds one 3D mesh per letter and spreads them along the front edge of the platform. */
function useGlyphs(word: string): Glyph[] {
  const font = useLoader(FontLoader, FONT_URL)

  const glyphs = useMemo(() => {
    const raw = [...word].map((char) => {
      if (char === ' ') return { char, geometry: null, w: SPACE, h: 0, d: 0 }
      const geometry = new TextGeometry(char, {
        font,
        size: 1,
        depth: 0.45,
        curveSegments: 8,
        // Bigger, rounder bevel so the edges catch the light.
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.032,
        bevelSegments: 4,
      })
      geometry.computeBoundingBox()
      const b = geometry.boundingBox!
      return { char, geometry, w: b.max.x - b.min.x, h: b.max.y - b.min.y, d: b.max.z - b.min.z }
    })

    // Scale the whole word so it fits on the platform.
    const total = raw.reduce((sum, g) => sum + g.w, 0) + GAP * (raw.length - 1)
    const tallest = Math.max(...raw.map((g) => g.h))
    const scale = Math.min(MAX_WIDTH / total, MAX_HEIGHT / tallest)

    let cursor = (-total * scale) / 2
    const out: Glyph[] = []
    for (const g of raw) {
      const w = g.w * scale
      if (g.geometry) {
        g.geometry.scale(scale, scale, scale)
        g.geometry.center()
        out.push({
          char: g.char,
          geometry: g.geometry,
          half: [w / 2, (g.h * scale) / 2, (g.d * scale) / 2],
          angle: (cursor + w / 2) / TEXT_RADIUS,
        })
      }
      cursor += w + GAP * scale
    }
    return out
  }, [font, word])

  useEffect(() => () => glyphs.forEach((g) => g.geometry.dispose()), [glyphs])
  return glyphs
}

/**
 * What a letter is doing right now:
 * - dropping:  scripted fall at the start (frozen, not affected by physics)
 * - resting:   standing still in its spot (frozen)
 * - physics:   grabbed or knocked over; real physics
 * - returning: gliding back to its spot (frozen)
 */
type Mode = 'dropping' | 'resting' | 'physics' | 'returning'

interface LetterProps {
  glyph: Glyph
  index: number
  color: string
  /** Run the drag demo on this letter */
  demo: boolean
}

/** One physical letter. Grab it with the mouse, drag it around, let go to throw it. */
function Letter({ glyph, index, color, demo }: LetterProps) {
  const body = useRef<RapierRigidBody>(null)
  const visual = useRef<Group>(null)
  const ghost = useRef<HTMLDivElement>(null)
  const demoTime = useRef(-DEMO_DELAY)
  const { camera, gl } = useThree()

  const mode = useRef<Mode>('dropping')
  const time = useRef(-index * STAGGER) // negative = still waiting for its turn to drop
  const dragging = useRef(false)
  const counted = useRef(false) // is this letter counted as "out of place" in the store?

  const grabOffset = useRef(new Vector3())
  const dragPlane = useMemo(() => new Plane(), [])
  const tmp = useMemo(() => ({ hit: new Vector3(), dir: new Vector3(), screen: new Vector3() }), [])
  const returnFrom = useRef({ pos: new Vector3(), rot: new Quaternion() })

  // Where the letter stands when it is at rest (on the curve, turned to face outwards).
  const rest = useMemo(
    () =>
      new Vector3(
        TEXT_RADIUS * Math.sin(glyph.angle),
        glyph.half[1] + 0.002,
        TEXT_RADIUS * Math.cos(glyph.angle),
      ),
    [glyph],
  )
  const facing = useMemo(
    () => new Quaternion().setFromEuler(new Euler(0, glyph.angle * FACE_FOLLOW, 0)),
    [glyph.angle],
  )
  const start: [number, number, number] = [rest.x, rest.y + DROP_HEIGHT, rest.z]

  const setCounted = (value: boolean) => {
    if (counted.current === value) return
    counted.current = value
    letterStore.addMoved(value ? 1 : -1)
  }
  // Leaving the chapter while a letter is out of place: take it off the count.
  useEffect(() => () => setCounted(false), [])

  /** Hand the letter over to real physics. */
  const wake = () => {
    if (!body.current || mode.current === 'physics') return
    mode.current = 'physics'
    body.current.setBodyType(DYNAMIC, true)
    setCounted(true)
  }

  /** Freeze the letter and glide it back to its spot from wherever it is now. */
  const startReturn = () => {
    if (!body.current || mode.current !== 'physics') return
    const p = body.current.translation()
    const r = body.current.rotation()
    returnFrom.current.pos.set(p.x, p.y, p.z)
    returnFrom.current.rot.set(r.x, r.y, r.z, r.w)
    body.current.setBodyType(KINEMATIC, true)
    body.current.setLinvel({ x: 0, y: 0, z: 0 }, false)
    body.current.setAngvel({ x: 0, y: 0, z: 0 }, false)
    dragging.current = false
    mode.current = 'returning'
    time.current = 0
  }

  // The reset button bumps resetVersion; every letter that is out of place glides home.
  const resetVersion = useLetterStore((s) => s.resetVersion)
  const firstReset = useRef(resetVersion)
  useEffect(() => {
    if (resetVersion !== firstReset.current) startReturn()
  }, [resetVersion])

  // The real cursor is hidden over letters; the custom DRAG / THROW ring (CustomCursor.tsx) takes over.
  const setCursor = (mode: 'none' | 'drag' | 'throw') => {
    letterStore.setCursor(mode)
    gl.domElement.style.cursor = mode === 'none' ? 'auto' : 'none'
  }

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (!body.current) return
    e.stopPropagation()
    ;(e.target as Element).setPointerCapture(e.pointerId)
    if (mode.current === 'returning') return
    wake()
    dragging.current = true
    letterStore.markDragged()
    // Drag along a plane that faces the camera and passes through where we grabbed.
    camera.getWorldDirection(tmp.dir).negate()
    dragPlane.setFromNormalAndCoplanarPoint(tmp.dir, e.point)
    const p = body.current.translation()
    grabOffset.current.set(e.point.x - p.x, e.point.y - p.y, e.point.z - p.z)
    setCursor('throw')
  }

  const onUp = (e: ThreeEvent<PointerEvent>) => {
    if (!dragging.current) return
    ;(e.target as Element).releasePointerCapture(e.pointerId)
    dragging.current = false
    setCursor('none')
  }

  useFrame(({ raycaster, pointer, size }, rawDelta) => {
    const b = body.current
    if (!b) return
    const dt = Math.min(rawDelta, 0.05)

    // ── Scripted drop: fall, a small bounce, then stand still.
    if (mode.current === 'dropping') {
      time.current += dt
      const t = Math.min(1, Math.max(0, time.current / DROP_DURATION))
      b.setNextKinematicTranslation({ x: rest.x, y: rest.y + DROP_HEIGHT * (1 - easeOutBounce(t)), z: rest.z })
      if (t >= 1) mode.current = 'resting'
    }

    // ── Gliding home in a small arc, turning upright on the way.
    if (mode.current === 'returning') {
      time.current += dt
      const t = Math.min(1, time.current / RETURN_DURATION)
      const e = easeInOutCubic(t)
      const from = returnFrom.current
      tmp.hit.lerpVectors(from.pos, rest, e)
      tmp.hit.y += Math.sin(Math.PI * e) * RETURN_ARC
      b.setNextKinematicTranslation(tmp.hit)
      b.setNextKinematicRotation(new Quaternion().slerpQuaternions(from.rot, facing, e))
      if (t >= 1) {
        mode.current = 'resting'
        setCounted(false)
      }
    }

    // ── Physics: drag it, or send it home if it fell off the disc.
    if (mode.current === 'physics') {
      if (!dragging.current && b.translation().y < -1.5) {
        startReturn()
      } else if (dragging.current) {
        raycaster.setFromCamera(pointer, camera)
        if (raycaster.ray.intersectPlane(dragPlane, tmp.hit)) {
          tmp.hit.sub(grabOffset.current)
          // Above the disc you can't push a letter into it; past its edge you can drop it down.
          const overDisc = Math.hypot(tmp.hit.x, tmp.hit.z) < PLATFORM.radius + 0.2
          tmp.hit.y = Math.max(tmp.hit.y, overDisc ? glyph.half[1] : ROOM.bottom + glyph.half[1])
          const p = b.translation()
          // Pull the letter towards the cursor. On release it keeps this velocity, which throws it.
          const v = new Vector3(tmp.hit.x - p.x, tmp.hit.y - p.y, tmp.hit.z - p.z)
            .multiplyScalar(DRAG_PULL)
            .clampLength(0, MAX_DRAG_SPEED)
          b.setLinvel(v, true)
          const a = b.angvel()
          b.setAngvel({ x: a.x * 0.85, y: a.y * 0.85, z: a.z * 0.85 }, true)
        }
      }
    }

    // ── Standing letters lift and lean a little when the cursor comes close.
    const g = visual.current
    if (g) {
      let influence = 0
      let side = 0
      if (mode.current === 'resting') {
        tmp.screen.set(rest.x, rest.y, rest.z).project(camera)
        const aspect = size.width / size.height
        const dx = (pointer.x - tmp.screen.x) * aspect
        const dy = pointer.y - tmp.screen.y
        const d = Math.hypot(dx, dy)
        const k = Math.max(0, 1 - d / HOVER_RADIUS)
        influence = k * k * (3 - 2 * k) // smoothstep
        side = Math.max(-1, Math.min(1, dx / HOVER_RADIUS))
      }

      // ── Drag demo. It pauses (and restarts) whenever the visitor's cursor is near the letters.
      const demoOn = demo && mode.current === 'resting' && influence < 0.02
      if (demoOn) {
        demoTime.current += dt
        if (demoTime.current >= DEMO_PERIOD) demoTime.current = 0
      } else if (demoTime.current > 0) {
        demoTime.current = 0
      }
      const pose = demoOn && demoTime.current > 0 ? demoPose(demoTime.current) : null

      if (pose) {
        g.position.y = pose.lift
        g.rotation.x = damp(g.rotation.x, 0, 10, dt)
        g.rotation.z = pose.tilt
      } else {
        g.position.y = damp(g.position.y, influence * HOVER_LIFT, 10, dt)
        g.rotation.x = damp(g.rotation.x, -influence * HOVER_TILT, 10, dt)
        g.rotation.z = damp(g.rotation.z, -side * influence * HOVER_TILT, 10, dt)
      }

      const el = ghost.current
      if (el) {
        el.style.opacity = String(pose ? pose.ghostOpacity : 0)
        if (pose) el.style.transform = `translate(${pose.ghostX}px, ${pose.ghostY}px) scale(${pose.ghostScale})`
      }
    }
  })

  return (
    <RigidBody
      ref={body}
      type="kinematicPosition"
      colliders={false}
      position={start}
      rotation={[0, glyph.angle * FACE_FOLLOW, 0]}
      friction={0.9}
      restitution={0.12}
      angularDamping={0.8}
      linearDamping={0.25}
      ccd
      onCollisionEnter={({ other }) => {
        const otherBody = other.rigidBody
        // A flying letter crashed into this standing one: let it fall over for real.
        if (mode.current === 'resting' && otherBody?.bodyType() === DYNAMIC) wake()
      }}
    >
      <CuboidCollider args={glyph.half} />
      <group ref={visual}>
        <mesh
          geometry={glyph.geometry}
          castShadow
          receiveShadow
          onPointerDown={onDown}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerOver={() => !dragging.current && setCursor('drag')}
          onPointerOut={() => !dragging.current && setCursor('none')}
        >
          <meshPhysicalMaterial
            color={color}
            roughness={0.32}
            metalness={0.12}
            clearcoat={1}
            clearcoatRoughness={0.22}
          />
        </mesh>
        {demo && (
          <Html position={[0, glyph.half[1] * 0.2, glyph.half[2]]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
            <div ref={ghost} style={{ opacity: 0 }}>
              <CursorRing label="Drag" />
            </div>
          </Html>
        )}
      </group>
    </RigidBody>
  )
}

export function Letters({ word, color }: { word: string; color: string }) {
  const glyphs = useGlyphs(word)
  const hasDragged = useLetterStore((s) => s.hasDragged)
  // The demo runs on the second letter (easy to see, not hidden behind the text column) until someone drags.
  const demoIndex = Math.min(1, glyphs.length - 1)
  return (
    <>
      {glyphs.map((g, i) => (
        <Letter key={`${word}-${i}`} glyph={g} index={i} color={color} demo={!hasDragged && i === demoIndex} />
      ))}
    </>
  )
}
