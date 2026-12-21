import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  type Camera,
  Color,
  Group,
  ImageLoader,
  NormalBlending,
  Plane,
  type Raycaster,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three'
import { playRipple } from '../sound/sound'
import { buildPortrait } from './portraitShape'

/**
 * Gurjeet's portrait as a dotted bust standing on the platform, behind the letters (like a 3D scan made of points).
 * The dots come from public/bust/portrait.png (see scripts/make-portrait.py).
 * - The bust turns to follow the cursor, more than the platform does (the camera only swings a little).
 * - Dots near the cursor glow: they get brighter and bigger, like a torch passing over the portrait.
 * - A click or tap on the portrait sends a circular wave of light out from that spot across the whole image.
 * - The eyes blink every 6 seconds: the dots around them squeeze shut and open again.
 * - Every dot shimmers a little, so it feels alive.
 * - On chapters where it isn't shown, the dots blow outwards and fade; they gather again when it comes back.
 */

const COUNT = 60000
// Stands in the middle of the platform (its top is y = 0), behind the letters.
const SCALE = 1.6
const POSITION: [number, number, number] = [0, -0.75 * SCALE, -0.8]
const GLOW_RADIUS = 0.75 // in bust units
const NECK = 2.4 // the head turns around this height
const FOLLOW_YAW = 0.28 // how far (radians) the bust turns left/right towards the cursor
const FOLLOW_PITCH = 0.14 // and up/down
// Tap wave
const WAVES = 3 // up to 3 waves at once
const WAVE_SPEED = 3.2 // bust units per second (the portrait is 4.7 wide)
const WAVE_LIFE = 2.2 // seconds
// Blink. Eye centres and size in bust units, measured from public/bust/portrait.png
// (pupils at pixels 150,188 and 209,188 of the 400 px map; 1 px = 4.7 / 400 units).
const EYES = [
  [-0.588, 3.241],
  [0.106, 3.241],
] as const
const EYE_HALF_WIDTH = 0.2
const EYE_OPENING = 0.075 // half height of the open eye (pupil and whites)
const LID_DROP = 0.15 // how far the upper eyelid slides down to close the eye
const BLINK_EVERY = 6 // seconds
const BLINK_TIME = 0.28 // one blink: close quickly, hold a moment, open a bit slower

/** How closed the eyes are (0 open – 1 shut) at time t. */
function blinkAt(t: number) {
  const k = (t % BLINK_EVERY) - (BLINK_EVERY - BLINK_TIME) // the blink happens at the end of each cycle
  if (k < 0) return 0
  if (k < 0.09) return (k / 0.09) ** 2 // lids come down
  if (k < 0.13) return 1 // shut
  const o = (k - 0.13) / 0.15 // lids go up
  return 1 - o * o * (3 - 2 * o)
}

// Where the portrait is, in bust units (see portraitShape.ts): taps outside it don't make a wave.
const BOUNDS = { x: 2.35, bottom: 0.75, top: 5.45 }


const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform float uExplode;
  uniform vec3 uMouse;      // cursor position in the bust's own space
  uniform float uMouseOn;   // 0..1, fades the glow in and out
  uniform vec3 uWaves[${WAVES}];
  uniform float uBlink;     // 0 = eyes open, 1 = shut    // tap waves: x, y where tapped, z = age in seconds (large = finished)
  attribute float aSeed;
  attribute vec3 aDir;
  attribute float aShade;
  attribute vec3 aNormal;
  varying float vAlpha;

  void main() {
    vec3 p = position;

    // Blink, like a real eyelid: the bright skin dots of the upper lid slide down over the eye,
    // and the dark dots of the eye itself (pupil, lashes) fade out underneath. Then it all goes back.
    vec2 eyes[2];
    eyes[0] = vec2(${EYES[0][0]}, ${EYES[0][1]});
    eyes[1] = vec2(${EYES[1][0]}, ${EYES[1][1]});
    float covered = 0.0;
    for (int i = 0; i < 2; i++) {
      vec2 e = p.xy - eyes[i];
      float across = 1.0 - smoothstep(0.6, 1.0, abs(e.x) / ${EYE_HALF_WIDTH.toFixed(3)});
      // The eye opening: hidden as the lid closes
      float opening = across * (1.0 - smoothstep(0.7, 1.0, abs(e.y) / ${EYE_OPENING.toFixed(3)}));
      covered = max(covered, opening);
      // The upper lid (from the top of the eye up towards the brow) slides down, most at its lower edge
      float lid = across * smoothstep(-0.02, 0.04, e.y) * (1.0 - smoothstep(0.08, 0.24, e.y));
      p.y -= lid * uBlink * ${LID_DROP.toFixed(3)};
    }

    // Shimmer: each dot wobbles a tiny bit on its own rhythm.
    float t = uTime * (0.6 + aSeed * 0.8) + aSeed * 40.0;
    p += vec3(sin(t), cos(t * 1.3), sin(t * 0.7)) * 0.008;

    // Cursor glow: dots near the cursor light up, grow and lift slightly towards the viewer.
    float glow = smoothstep(${GLOW_RADIUS.toFixed(2)}, 0.0, length(p.xy - uMouse.xy)) * uMouseOn;
    glow *= glow;
    p.z += glow * 0.12;

    // Tap waves: a bright ring that grows from where you tapped and fades as it crosses the image.
    float wave = 0.0;
    for (int i = 0; i < ${WAVES}; i++) {
      float age = uWaves[i].z;
      float radius = age * ${WAVE_SPEED.toFixed(2)};
      float ring = (length(p.xy - uWaves[i].xy) - radius) / 0.26;
      wave += exp(-ring * ring) * (1.0 - smoothstep(0.0, ${WAVE_LIFE.toFixed(2)}, age));
    }
    p.z += wave * 0.25;

    // Explode: fly outwards along each dot's own direction, with a little swirl.
    float e = uExplode * uExplode;
    p += aDir * e * (2.5 + aSeed * 6.0);
    float a = e * (aSeed - 0.5) * 2.0;
    p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    // Capped: bursting dots can fly right up to the camera, and an uncapped size there made
    // thousands of huge glowing dots, a frame heavy enough to crash Safari's graphics (black page).
    gl_PointSize = min(uSize * (0.55 + aSeed * 0.9) * (1.0 + glow * 1.1 + wave * 1.2) / max(-mv.z, 2.0), uSize * 0.75);
    // nearly blown away and faded: don't draw these dots at all
    if (uExplode > 0.9) { gl_PointSize = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }

    // Lit dots are brighter; a few random dots sparkle.
    float sparkle = step(0.985, fract(aSeed * 91.7 + floor(uTime * 1.5) * 0.13));
    // Strong contrast between lit and shaded sides, so the face reads as 3D and not a flat silhouette.
    float lit = pow(aShade, 1.25);
    // Dots on the far side of the bust are hidden, like a real point-cloud scan.
    float facing = smoothstep(-0.15, 0.35, (normalMatrix * aNormal).z);
    float eyeHide = 1.0 - covered * uBlink;
    vAlpha = eyeHide * (0.16 + lit * 1.45 + sparkle * 0.6 + glow * 1.4 + min(wave, 1.0) * 1.8) * facing * (1.0 - uExplode);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;
  void main() {
    // Round, soft-edged dot.
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float edge = smoothstep(0.5, 0.25, d);
    gl_FragColor = vec4(uColor, vAlpha * edge * uOpacity);
  }
`

const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt))

export function ParticleBust({ visible, color, dark }: { visible: boolean; color: string; dark: boolean }) {
  const group = useRef<Group>(null)
  const head = useRef<Group>(null)
  const image = useLoader(ImageLoader, `${import.meta.env.BASE_URL}bust/portrait.png`)
  const bust = useMemo(() => buildPortrait(image, COUNT), [image])
  const { gl } = useThree()

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: 60 },
          uExplode: { value: 1 }, // starts blown apart, gathers on load
          uMouse: { value: new Vector3(99, 99, 0) },
          uMouseOn: { value: 0 },
          uBlink: { value: 0 },
          uWaves: { value: Array.from({ length: WAVES }, () => new Vector3(0, 0, 99)) },
          uColor: { value: new Color(color) },
          uOpacity: { value: 1 },
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const tmp = useMemo(
    () => ({ plane: new Plane(new Vector3(0, 0, 1), 0), hit: new Vector3(), local: new Vector3(), ndc: new Vector2() }),
    [],
  )

  /** Screen position (-1..1) → point on the portrait in its own space, or null if the ray misses. */
  const toBust = (ndc: Vector2, camera: Camera, raycaster: Raycaster) => {
    const g = head.current
    if (!g) return null
    raycaster.setFromCamera(ndc, camera)
    tmp.plane.constant = -(POSITION[2] + 1.4) // a plane through the face
    if (!raycaster.ray.intersectPlane(tmp.plane, tmp.hit)) return null
    tmp.local.copy(tmp.hit)
    g.worldToLocal(tmp.local)
    tmp.local.y += NECK // the dots sit NECK lower inside the head group
    return tmp.local
  }

  // Tap / click on the portrait → start a wave there (reusing the oldest wave slot).
  const { camera, raycaster } = useThree()
  const visibleRef = useRef(visible)
  visibleRef.current = visible
  useEffect(() => {
    const canvas = gl.domElement
    const onDown = (e: PointerEvent) => {
      if (!visibleRef.current) return
      const rect = canvas.getBoundingClientRect()
      const ndc = new Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      const at = toBust(ndc, camera, raycaster)
      if (!at || Math.abs(at.x) > BOUNDS.x || at.y < BOUNDS.bottom || at.y > BOUNDS.top) return
      const waves = material.uniforms.uWaves.value as Vector3[]
      const oldest = waves.reduce((a, b) => (b.z > a.z ? b : a))
      oldest.set(at.x, at.y, 0)
      playRipple(ndc.x) // water-drop sound, from the side of the screen you tapped
    }
    canvas.addEventListener('pointerdown', onDown)
    return () => canvas.removeEventListener('pointerdown', onDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, camera, raycaster, material])

  useFrame(({ clock, pointer, size }, dt) => {
    const u = material.uniforms
    u.uTime.value = clock.elapsedTime
    u.uSize.value = 28 * gl.getPixelRatio() * (size.height / 800)
    u.uExplode.value = damp(u.uExplode.value, visible ? 0 : 1, visible ? 1.6 : 2.4, dt)
    // fully blown away: stop drawing it at all, so hidden slides cost the graphics card nothing
    if (group.current) group.current.visible = u.uExplode.value < 0.995
    ;(u.uColor.value as Color).lerp(new Color(color), 1 - Math.exp(-6 * dt))
    u.uOpacity.value = damp(u.uOpacity.value, 1, 6, dt)
    for (const w of u.uWaves.value as Vector3[]) w.z += dt
    u.uBlink.value = blinkAt(clock.elapsedTime)
    material.blending = dark ? AdditiveBlending : NormalBlending

    const g = head.current
    if (!g) return
    // The bust turns towards the cursor (a little lazily), much more than the camera swings.
    g.rotation.y = damp(g.rotation.y, pointer.x * FOLLOW_YAW, 3, dt)
    g.rotation.x = damp(g.rotation.x, -pointer.y * FOLLOW_PITCH, 3, dt)

    // Where the cursor is on the portrait, for the glow.
    tmp.ndc.set(pointer.x, pointer.y)
    const at = toBust(tmp.ndc, camera, raycaster)
    if (at) (u.uMouse.value as Vector3).lerp(at, 1 - Math.exp(-14 * dt))
    u.uMouseOn.value = damp(u.uMouseOn.value, at && visible ? 1 : 0, 5, dt)
  })

  return (
    <group ref={group} position={POSITION} scale={SCALE}>
      {/* The head turns around the neck, not the middle of the chest */}
      <group position={[0, NECK, 0]}>
        <group ref={head}>
          <points material={material} position={[0, -NECK, 0]} frustumCulled={false} renderOrder={-1}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[bust.positions, 3]} />
              <bufferAttribute attach="attributes-aSeed" args={[bust.seeds, 1]} />
              <bufferAttribute attach="attributes-aDir" args={[bust.dirs, 3]} />
              <bufferAttribute attach="attributes-aShade" args={[bust.shade, 1]} />
              <bufferAttribute attach="attributes-aNormal" args={[bust.normals, 3]} />
            </bufferGeometry>
          </points>
        </group>
      </group>
    </group>
  )
}
