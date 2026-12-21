import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, Color, Group, NormalBlending, Ray, ShaderMaterial, Vector2, Vector3 } from 'three'
import { playRipple } from '../sound/sound'
import { buildJourney, ME_ALONG, rayHitsMap } from './journeyShape'

/**
 * TRIAL: the JOURNEY slide's dotted scene, a mix of a map route and a mountain with a flag.
 * A round topographic map lies on the platform behind the letters; its back rises into mountains.
 * The route climbs from a glowing start dot, past two glowing checkpoint dots, to a bigger, brighter
 * pulsing dot: where Gurjeet is now (first year, low on the mountain). That walked part is orange,
 * with a glow that keeps walking up it. Beyond, a faint trail goes on to a white flag on the summit,
 * not reached yet. No labels: the dots tell it.
 *
 * It reacts like the portrait on the hero:
 * - Dots near the cursor glow (brighter, bigger, lifted), like a torch passing over the map.
 * - A tap on the mountain sends a wave of light out from that spot across the whole scene,
 *   with the same water-drop sound.
 * Gathers from dust when the slide comes on screen, and blows apart when you leave.
 */

const COUNT = 52000
const ACCENT = '#ff5b1f'
// Hover and tap, measured on screen (1 = half the screen height), so they feel like the portrait's
const GLOW_RADIUS = 0.2
const WAVES = 3
const WAVE_SPEED = 0.75 // per second
const WAVE_LIFE = 2.2 // seconds

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform float uExplode;
  uniform float uMe;        // how far along the route "me" is (0..1)
  uniform float uAspect;
  uniform vec2 uMouse;      // cursor on screen (-1..1)
  uniform float uMouseOn;   // 0..1, fades the glow in and out
  uniform vec3 uWaves[${WAVES}]; // tap waves: x, y on screen, z = age in seconds (large = finished)
  attribute float aSeed;
  attribute vec3 aDir;
  attribute float aShade;
  attribute float aKind;   // 0 terrain, 1 route, 2 checkpoint dot, 3 flag cloth, 4 flag pole, 5 me, 6 me ripple
  attribute float aAlong;  // route: 0..1 from the start to the summit; flag: 0 at the pole, 1 at the end
  varying float vAlpha;
  varying float vAccent;

  void main() {
    vec3 p = position;
    float t = uTime * (0.6 + aSeed * 0.8) + aSeed * 40.0;
    p += vec3(sin(t), cos(t * 1.3), sin(t * 0.7)) * 0.006;

    // The flag waves: a ripple running from the pole to the free end
    float isFlag = step(2.5, aKind) * step(aKind, 3.5);
    float w = sin(aAlong * 7.0 - uTime * 4.0) * aAlong;
    p.z += isFlag * w * 0.16;
    p.y += isFlag * w * 0.03;

    // The walked part: a glow keeps walking from the start up to "me"
    float isRoute = step(0.5, aKind) * step(aKind, 1.5);
    float walked = step(aAlong, uMe);
    float head = fract(uTime * 0.22) * uMe * 1.08;
    float trail = clamp(1.0 - (head - aAlong) / 0.1, 0.0, 1.0) * step(aAlong, head);
    float pulse = isRoute * walked * trail * trail;
    // The path ahead: a soft shimmer running on towards the peak
    float ahead = isRoute * (1.0 - walked);
    float head2 = uMe + fract(uTime * 0.09) * (1.0 - uMe);
    float lure = ahead * exp(-pow((aAlong - head2) / 0.05, 2.0));

    // Checkpoint dots breathe gently
    float isPoint = step(1.5, aKind) * step(aKind, 2.5);
    float breathe = isPoint * (0.5 + 0.5 * sin(uTime * 2.0 + position.x * 3.0));

    // Me: a bigger ball that beats, with a ring of light that keeps spreading from it
    float isMe = step(4.5, aKind) * step(aKind, 5.5);
    float meBeat = 0.5 + 0.5 * sin(uTime * 3.2);
    float isRing = step(5.5, aKind);
    float ringT = fract(uTime * 0.55 + aSeed * 0.04);
    float ang = aAlong * 6.2832;
    p.xz += isRing * vec2(cos(ang), sin(ang)) * (0.16 + ringT * 0.8);

    // Where this dot is on screen (before the effects below), for the cursor glow and the tap waves
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    vec2 screen = clip.xy / clip.w;
    screen.x *= uAspect;

    // Cursor glow: dots near the cursor light up, grow and lift slightly
    vec2 mouse = vec2(uMouse.x * uAspect, uMouse.y);
    float glow = smoothstep(${GLOW_RADIUS.toFixed(2)}, 0.0, length(screen - mouse)) * uMouseOn;
    glow *= glow;
    p.y += glow * 0.1;

    // Tap waves: a bright ring that grows from where you tapped and fades as it crosses the scene
    float wave = 0.0;
    for (int i = 0; i < ${WAVES}; i++) {
      float age = uWaves[i].z;
      float radius = age * ${WAVE_SPEED.toFixed(2)};
      vec2 at = vec2(uWaves[i].x * uAspect, uWaves[i].y);
      float ring = (length(screen - at) - radius) / 0.06;
      wave += exp(-ring * ring) * (1.0 - smoothstep(0.0, ${WAVE_LIFE.toFixed(2)}, age));
    }
    p.y += wave * 0.15;

    // Explode, like the portrait
    float e = uExplode * uExplode;
    p += aDir * e * (2.5 + aSeed * 6.0);
    float a = e * (aSeed - 0.5) * 2.0;
    p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float big = aKind > 0.5 ? 1.35 : 1.0;
    big *= 1.0 - ahead * 0.15;                  // the path ahead is a little finer
    big *= 1.0 + isPoint * 0.4;                 // checkpoint dots
    big *= 1.0 + isMe * (0.9 + meBeat * 0.7);   // me: the biggest
    // Capped: bursting dots can fly right up to the camera, and an uncapped size there made
    // thousands of huge glowing dots, a frame heavy enough to crash Safari's graphics (black page).
    gl_PointSize = min(uSize * big * (0.55 + aSeed * 0.9) * (1.0 + pulse * 1.4 + lure * 0.8 + glow * 1.1 + wave * 1.2) / max(-mv.z, 2.0), uSize * 0.75);
    // nearly blown away and faded: don't draw these dots at all
    if (uExplode > 0.9) { gl_PointSize = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }

    float sparkle = step(0.985, fract(aSeed * 91.7 + floor(uTime * 1.5) * 0.13));
    // Orange: the walked route, the checkpoints and me. Pale orange: the path ahead. White: terrain and the flag.
    vAccent = (isRoute * walked + isPoint + isMe + isRing) > 0.5 ? 1.0 : 0.0;
    vAccent = max(vAccent, ahead * 0.6);
    float base = 0.12 + aShade * 1.1 + sparkle * 0.5;                          // terrain
    if (aKind > 0.5) base = 0.9 + pulse * 2.0;                                  // route and flag
    base = mix(base, 0.85 + lure * 1.8, ahead);                                 // the path ahead, faint
    base = mix(base, 1.4 + breathe * 0.9, isPoint);                             // checkpoint dots
    base = mix(base, 2.2 + meBeat * 1.6, isMe);                                 // me: the brightest
    base = mix(base, (1.0 - ringT) * 1.3, isRing);                              // the spreading ring
    vAlpha = (base + glow * 1.4 + min(wave, 1.0) * 1.8) * (1.0 - uExplode);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uAccent;
  varying float vAlpha;
  varying float vAccent;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float edge = smoothstep(0.5, 0.25, d);
    gl_FragColor = vec4(mix(uColor, uAccent, vAccent), vAlpha * edge);
  }
`

const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt))

export function JourneyMountain({ visible, color, dark }: { visible: boolean; color: string; dark: boolean }) {
  const group = useRef<Group>(null)
  const shape = useMemo(() => buildJourney(COUNT), [])
  const { gl, camera, raycaster } = useThree()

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
          uExplode: { value: 1 },
          uMe: { value: ME_ALONG },
          uAspect: { value: 1 },
          uMouse: { value: new Vector2(9, 9) },
          uMouseOn: { value: 0 },
          uWaves: { value: Array.from({ length: WAVES }, () => new Vector3(0, 0, 99)) },
          uColor: { value: new Color(color) },
          uAccent: { value: new Color(ACCENT) },
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  /** Is this screen point (-1..1) over the map or the mountains? */
  const tmp = useMemo(() => ({ ray: new Ray(), ndc: new Vector2() }), [])
  const overMap = (ndc: Vector2) => {
    const g = group.current
    if (!g) return false
    raycaster.setFromCamera(ndc, camera)
    // into the map's own space (it turns a little with the cursor)
    tmp.ray.copy(raycaster.ray).applyMatrix4(g.matrixWorld.clone().invert())
    return rayHitsMap(tmp.ray.origin, tmp.ray.direction)
  }

  // Tap / click on the mountain → a wave from there (reusing the oldest wave slot) and the water-drop sound
  const visibleRef = useRef(visible)
  visibleRef.current = visible
  useEffect(() => {
    const canvas = gl.domElement
    const onDown = (e: PointerEvent) => {
      if (!visibleRef.current) return
      const rect = canvas.getBoundingClientRect()
      const ndc = new Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      if (!overMap(ndc)) return
      const waves = material.uniforms.uWaves.value as Vector3[]
      const oldest = waves.reduce((a, b) => (b.z > a.z ? b : a))
      oldest.set(ndc.x, ndc.y, 0)
      playRipple(ndc.x)
    }
    canvas.addEventListener('pointerdown', onDown)
    return () => canvas.removeEventListener('pointerdown', onDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, camera, raycaster, material])

  // Hover test every few frames is plenty
  const frame = useRef(0)
  const hovering = useRef(false)

  useFrame(({ clock, pointer, size }, dt) => {
    const u = material.uniforms
    u.uTime.value = clock.elapsedTime
    u.uSize.value = 26 * gl.getPixelRatio() * (size.height / 800)
    u.uAspect.value = size.width / size.height
    u.uExplode.value = damp(u.uExplode.value, visible ? 0 : 1, visible ? 1.4 : 2.4, dt)
    // fully blown away: stop drawing it at all, so hidden slides cost the graphics card nothing
    if (group.current) group.current.visible = u.uExplode.value < 0.995
    ;(u.uColor.value as Color).lerp(new Color(color), 1 - Math.exp(-6 * dt))
    for (const w of u.uWaves.value as Vector3[]) w.z += dt
    material.blending = dark ? AdditiveBlending : NormalBlending

    const g = group.current
    if (g) g.rotation.y = damp(g.rotation.y, pointer.x * 0.18, 2.5, dt)

    // Cursor glow, only while the cursor is over the map
    if (visible && frame.current++ % 3 === 0) {
      tmp.ndc.set(pointer.x, pointer.y)
      hovering.current = overMap(tmp.ndc)
    }
    ;(u.uMouse.value as Vector2).lerp(pointer, 1 - Math.exp(-14 * dt))
    u.uMouseOn.value = damp(u.uMouseOn.value, hovering.current && visible ? 1 : 0, 5, dt)
  })

  return (
    <group ref={group}>
      <points material={material} frustumCulled={false} renderOrder={-1}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[shape.positions, 3]} />
          <bufferAttribute attach="attributes-aSeed" args={[shape.seeds, 1]} />
          <bufferAttribute attach="attributes-aDir" args={[shape.dirs, 3]} />
          <bufferAttribute attach="attributes-aShade" args={[shape.shade, 1]} />
          <bufferAttribute attach="attributes-aKind" args={[shape.kind, 1]} />
          <bufferAttribute attach="attributes-aAlong" args={[shape.along, 1]} />
        </bufferGeometry>
      </points>
    </group>
  )
}
