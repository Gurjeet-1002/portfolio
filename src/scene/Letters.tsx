import { useFrame, useLoader, useThree, type ThreeEvent } from '@react-three/fiber'
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useEffect, useMemo, useRef } from 'react'
import { Euler, Plane, Quaternion, Vector3, type BufferGeometry } from 'three'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import { PLATFORM } from './palette'

const FONT_URL = '/fonts/anton.typeface.json'
const MAX_WIDTH = 11 // the word's length along the curve never goes past this
const MAX_HEIGHT = 1.7 // and letters are never taller than this
const GAP = 0.16 // space between letters
const SPACE = 0.5 // width of a space character
// Letters stand on a curve that follows the platform's front edge, like the reference.
const TEXT_RADIUS = PLATFORM.radius - 0.75
const DROP_HEIGHT = 3.5 // how high above the platform letters start falling
const DROP_DURATION = 0.9 // seconds each letter takes to land
const STAGGER = 0.09 // delay between one letter and the next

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
        depth: 0.42,
        curveSegments: 6,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.015,
        bevelSegments: 2,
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

/** One physical letter. Grab it with the mouse, drag it around, let go to throw it. */
function Letter({ glyph, index, color }: { glyph: Glyph; index: number; color: string }) {
  const body = useRef<RapierRigidBody>(null)
  const dragging = useRef(false)
  const grabOffset = useRef(new Vector3())
  const dragPlane = useMemo(() => new Plane(), [])
  const hit = useMemo(() => new Vector3(), [])
  const camDir = useMemo(() => new Vector3(), [])
  const { camera, gl } = useThree()

  // Where the letter stands when it is at rest (on the curve, turned to face outwards),
  // and where its drop starts.
  const rest: [number, number, number] = [
    TEXT_RADIUS * Math.sin(glyph.angle),
    glyph.half[1] + 0.002,
    TEXT_RADIUS * Math.cos(glyph.angle),
  ]
  const facing = useMemo(() => new Quaternion().setFromEuler(new Euler(0, glyph.angle, 0)), [glyph.angle])
  const start: [number, number, number] = [rest[0], rest[1] + DROP_HEIGHT, rest[2]]

  // Letters start "frozen" (kinematic): they follow a scripted drop and then stand perfectly still.
  // They only switch to real physics when someone grabs them or a thrown letter hits them.
  const frozen = useRef(true)
  const dropTime = useRef(-index * STAGGER) // negative = still waiting for its turn

  const wake = () => {
    if (!body.current || !frozen.current) return
    frozen.current = false
    body.current.setBodyType(DYNAMIC, true)
  }

  const freezeAndDrop = () => {
    if (!body.current) return
    frozen.current = true
    dropTime.current = 0
    body.current.setBodyType(KINEMATIC, true)
    body.current.setLinvel({ x: 0, y: 0, z: 0 }, false)
    body.current.setAngvel({ x: 0, y: 0, z: 0 }, false)
    body.current.setRotation(facing, false)
    body.current.setTranslation({ x: start[0], y: start[1], z: start[2] }, false)
  }

  const setCursor = (c: string) => (gl.domElement.style.cursor = c)

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (!body.current) return
    e.stopPropagation()
    ;(e.target as Element).setPointerCapture(e.pointerId)
    wake()
    dragging.current = true
    // Drag along a plane that faces the camera and passes through where we grabbed.
    camera.getWorldDirection(camDir).negate()
    dragPlane.setFromNormalAndCoplanarPoint(camDir, e.point)
    const p = body.current.translation()
    grabOffset.current.set(e.point.x - p.x, e.point.y - p.y, e.point.z - p.z)
    body.current.wakeUp()
    setCursor('grabbing')
  }

  const onUp = (e: ThreeEvent<PointerEvent>) => {
    if (!dragging.current) return
    ;(e.target as Element).releasePointerCapture(e.pointerId)
    dragging.current = false
    setCursor('grab')
  }

  useFrame(({ raycaster, pointer }, delta) => {
    if (!body.current) return

    // Scripted drop: fall, a small bounce, then stand still.
    if (frozen.current) {
      if (dropTime.current >= DROP_DURATION) return
      dropTime.current += Math.min(delta, 0.05)
      const t = Math.min(1, Math.max(0, dropTime.current / DROP_DURATION))
      const y = rest[1] + DROP_HEIGHT * (1 - easeOutBounce(t))
      body.current.setNextKinematicTranslation({ x: rest[0], y, z: rest[2] })
      return
    }

    // Fell off the platform? Drop it back into its spot and freeze it again.
    if (!dragging.current && body.current.translation().y < -1.5) {
      freezeAndDrop()
      return
    }

    if (!dragging.current) return
    raycaster.setFromCamera(pointer, camera)
    if (!raycaster.ray.intersectPlane(dragPlane, hit)) return
    hit.sub(grabOffset.current)
    hit.y = Math.max(hit.y, glyph.half[1]) // don't drag through the platform
    const p = body.current.translation()
    // Pull the letter towards the cursor. On release it keeps this velocity, which throws it.
    const v = new Vector3(hit.x - p.x, hit.y - p.y, hit.z - p.z).multiplyScalar(14)
    v.clampLength(0, 30)
    body.current.setLinvel(v, true)
    const a = body.current.angvel()
    body.current.setAngvel({ x: a.x * 0.9, y: a.y * 0.9, z: a.z * 0.9 }, true)
  })

  return (
    <RigidBody
      ref={body}
      type="kinematicPosition"
      colliders={false}
      position={start}
      rotation={[0, glyph.angle, 0]}
      onCollisionEnter={({ other }) => {
        // A flying letter crashed into this one: let it fall over for real.
        if (other.rigidBody?.bodyType() === DYNAMIC) wake()
      }}
      friction={0.9}
      restitution={0.15}
      angularDamping={0.6}
      linearDamping={0.2}
      ccd
    >
      <CuboidCollider args={glyph.half} />
      <mesh
        geometry={glyph.geometry}
        castShadow
        receiveShadow
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerOver={() => !dragging.current && setCursor('grab')}
        onPointerOut={() => !dragging.current && setCursor('auto')}
      >
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.05} />
      </mesh>
    </RigidBody>
  )
}

export function Letters({ word, color }: { word: string; color: string }) {
  const glyphs = useGlyphs(word)
  return (
    <>
      {glyphs.map((g, i) => (
        <Letter key={`${word}-${i}`} glyph={g} index={i} color={color} />
      ))}
    </>
  )
}
