import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AdditiveBlending, Color, Group, NormalBlending, Ray, ShaderMaterial, Vector2, Vector3 } from 'three'
import { playClockTick, playRipple, playSubmit } from '../sound/sound'
import { buildHackathon, DIGIT_MASK, HK, rayHitsHackathon, type HackathonShape } from './hackathonShape'
import { orbitChip, type ChipBox } from './terminalShape'

/**
 * The HACKATHONS slide's dotted scene. A loop in four acts:
 *
 * 1. A hackathon clock counts down from 24:00:00, the hours flying by.
 * 2. The last ten seconds tick for real, in orange, each with a "tock".
 * 3. At 00:00:00 the clock bursts, and its dots swirl into a laptop on a podium (with a small trophy,
 *    a steaming coffee and falling confetti). On its screen a git commit graph draws itself and ends
 *    in "submitted ✓", with a chime.
 * 4. After a while the dots swirl back into the clock, and it starts again.
 *
 * Tags orbit the whole time. It reacts like the other dotted scenes: dots near the cursor glow,
 * a tap sends a wave of light with the water-drop sound, it gathers from dust when the slide comes
 * on screen and blows apart when you leave (or a pop-up opens).
 */

const ACCENT = '#ff5b1f'
const GLOW_RADIUS = 0.2
const WAVES = 3
const WAVE_SPEED = 0.75
const WAVE_LIFE = 2.2
const Z = -2.4
const TILT = -0.08
const MAX_TAGS = 12

/** The loop (seconds) */
const FAST = 4.5 // 24 hours fly by
const FINAL = 3.6 // the last ten seconds
const ZERO = 0.6 // 00:00:00 flashes
const MORPH = 1.9 // clock ↔ laptop
const SHOW = 8.5 // the laptop, graph and confetti
const T_FINAL = FAST
const T_ZERO = T_FINAL + FINAL
const T_TO_B = T_ZERO + ZERO
const T_B = T_TO_B + MORPH
const T_TO_A = T_B + SHOW
const LOOP = T_TO_A + MORPH

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uMorph;      // 0 = clock, 1 = laptop
  uniform float uDigits[6];  // seven-segment masks for HH MM SS
  uniform float uUrgent;     // 0..1: the last ten seconds (orange)
  uniform float uZero;       // 0..1: 00:00:00 flash
  uniform float uProgress;   // 0..1 of the 24 hours used
  uniform float uColon;      // colons on/off
  uniform float uBClock;     // seconds since the laptop formed
  uniform float uSize;
  uniform float uExplode;
  uniform float uAspect;
  uniform vec2 uMouse;
  uniform float uMouseOn;
  uniform vec3 uWaves[${WAVES}];
  uniform vec3 uChipPos[${MAX_TAGS}];
  attribute vec3 aPosB;
  attribute float aKindA;
  attribute float aKindB;
  attribute float aParam;
  attribute float aAppear;
  attribute vec2 aTint;
  attribute float aSeed;
  attribute vec3 aDir;
  attribute float aChip;
  attribute vec3 aCenter;
  varying float vAlpha;
  varying float vAccent;

  #define IS(v, k) (1.0 - step(0.5, abs(v - float(k))))

  // How bright, how big and how orange a dot is in the clock
  vec3 lookA(float k, out float zLift) {
    zLift = 0.0;
    if (k < 0.5) return vec3(0.0, 1.0, 0.0);
    float alpha = 0.0; float size = 1.0; float acc = 0.0;
    alpha += IS(k, ${HK.panelEdge}) * 0.75;
    alpha += IS(k, ${HK.panelFace}) * 0.08;
    alpha += IS(k, ${HK.label}) * 0.8;
    alpha += IS(k, ${HK.crown}) * 0.6;
    if (IS(k, ${HK.seg}) > 0.5) {
      float d = floor(aParam / 8.0 + 0.01);
      float s = aParam - d * 8.0;
      float mask = 0.0;
      for (int i = 0; i < 6; i++) mask += uDigits[i] * (1.0 - step(0.5, abs(d - float(i))));
      float on = mod(floor(mask / pow(2.0, s) + 0.01), 2.0);
      alpha = mix(0.06, 1.35 + uZero * 1.5, on);
      size = mix(0.7, 1.25, on);
      acc = on * max(uUrgent, uZero);
      zLift = on * 0.06;
    }
    if (IS(k, ${HK.colon}) > 0.5) {
      alpha = 0.25 + uColon * 1.1;
      size = 1.2;
      acc = max(aTint.x, uUrgent);
    }
    if (IS(k, ${HK.bar}) > 0.5) {
      float used = step(aParam, uProgress);
      alpha = mix(0.15, 1.1, used);
      size = mix(0.8, 1.15, used);
      acc = used;
    }
    return vec3(alpha, size, max(acc, aTint.x));
  }

  // ... and on the desk
  vec3 lookB(float k, inout vec3 p) {
    if (k < 0.5) return vec3(0.0, 1.0, 0.0);
    float alpha = 0.0; float size = 1.0; float acc = aTint.y;
    alpha += IS(k, ${HK.podiumEdge}) * 0.7;
    alpha += IS(k, ${HK.podiumFace}) * 0.09;
    alpha += IS(k, ${HK.laptopEdge}) * 0.9;
    alpha += IS(k, ${HK.laptopFace}) * 0.12;
    alpha += IS(k, ${HK.key}) * 0.45;
    alpha += IS(k, ${HK.screen}) * 0.14;
    alpha += IS(k, ${HK.trophy}) * 0.75;
    alpha += IS(k, ${HK.mug}) * 0.6;
    if (IS(k, ${HK.graph}) + IS(k, ${HK.screenText}) > 0.5) {
      float shown = aAppear < 0.0 ? 1.0 : step(aAppear, uBClock);
      float since = uBClock - aAppear;
      float flash = exp(-max(since, 0.0) * 4.0) * step(0.0, since);
      alpha = shown * (1.1 + flash * 2.0) * (IS(k, ${HK.screenText}) > 0.5 && aTint.y < 0.5 ? 0.55 : 1.0);
      size = 1.1 + flash * 1.2;
    }
    if (IS(k, ${HK.steam}) > 0.5) {
      float life = fract(uTime * (0.25 + aSeed * 0.2) + aSeed * 7.0);
      p.y += life * 1.1;
      p.x += sin(life * 6.0 + aSeed * 20.0) * 0.08 * life;
      alpha = 0.45 * sin(life * 3.14159);
    }
    if (IS(k, ${HK.confetti}) > 0.5) {
      float fall = fract(uTime * (0.06 + aSeed * 0.05) + aSeed * 13.0);
      p.y = 8.6 - fall * 7.4;
      p.x += sin(uTime * (1.0 + aSeed * 2.0) + aSeed * 30.0) * 0.25;
      // they only start falling once the laptop has formed
      alpha = 0.9 * smoothstep(0.0, 1.2, uBClock - aSeed * 1.5) * smoothstep(0.0, 0.08, fall) * (1.0 - smoothstep(0.9, 1.0, fall));
      size = 1.3;
    }
    return vec3(alpha, size, acc);
  }

  void main() {
    float chipped = step(-0.5, aChip);
    vec3 chipPos = vec3(0.0);
    for (int i = 0; i < ${MAX_TAGS}; i++) chipPos += uChipPos[i] * (1.0 - step(0.5, abs(aChip - float(i))));

    // Each dot leaves at its own moment, and arcs out on the way (the swirl)
    float m = clamp((uMorph * 1.45 - aSeed * 0.45), 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 pb = aPosB;
    vec3 la; float zLift;
    la = lookA(aKindA, zLift);
    vec3 lb = lookB(aKindB, pb);
    vec3 pa = position + vec3(0.0, 0.0, zLift);
    vec3 p = mix(pa, pb, m);
    float arc = sin(m * 3.14159);
    p += (aDir * (1.2 + aSeed * 2.2) + vec3(0.0, 0.6, 0.0)) * arc * (1.0 - chipped);

    // tags orbit
    p += chipped * (chipPos - aCenter);
    float behind = mix(0.28, 1.0, smoothstep(-1.6, 0.8, chipPos.z));

    float t = uTime * (0.6 + aSeed * 0.8) + aSeed * 40.0;
    p += vec3(sin(t), cos(t * 1.3), sin(t * 0.7)) * 0.006;

    vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    vec2 screen = clip.xy / clip.w;
    screen.x *= uAspect;
    vec2 mouse = vec2(uMouse.x * uAspect, uMouse.y);
    float glow = smoothstep(${GLOW_RADIUS.toFixed(2)}, 0.0, length(screen - mouse)) * uMouseOn;
    glow *= glow;
    p.z += glow * 0.18;
    float wave = 0.0;
    for (int i = 0; i < ${WAVES}; i++) {
      float age = uWaves[i].z;
      float radius = age * ${WAVE_SPEED.toFixed(2)};
      vec2 at = vec2(uWaves[i].x * uAspect, uWaves[i].y);
      float ring = (length(screen - at) - radius) / 0.06;
      wave += exp(-ring * ring) * (1.0 - smoothstep(0.0, ${WAVE_LIFE.toFixed(2)}, age));
    }
    p.z += wave * 0.3;

    float e = uExplode * uExplode;
    p += aDir * e * (2.5 + aSeed * 6.0);
    float rot = e * (aSeed - 0.5) * 2.0;
    p.xz = mat2(cos(rot), -sin(rot), sin(rot), cos(rot)) * p.xz;

    // chips
    float chipAlpha = IS(aKindA, ${HK.chipEdge}) * 0.8 + IS(aKindA, ${HK.chipBody}) * 0.13 + IS(aKindA, ${HK.chipText}) * 1.15
      + IS(aKindA, ${HK.chipLight}) * (0.9 + 0.8 * (0.5 + 0.5 * sin(uTime * 2.6 + aChip * 3.4)));

    float alpha = mix(mix(la.x, lb.x, m), chipAlpha * behind, chipped);
    float size = mix(la.y, lb.y, m);
    // dots in flight sparkle a little
    float flying = arc * step(0.01, la.x + lb.x) * (1.0 - chipped);
    alpha += flying * 0.35;
    size *= 1.0 + flying * 0.5;
    vAccent = mix(mix(la.z, lb.z, m), IS(aKindA, ${HK.chipLight}), chipped);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    // Capped: bursting dots can fly right up to the camera, and an uncapped size there made
    // thousands of huge glowing dots, a frame heavy enough to crash Safari's graphics (black page).
    gl_PointSize = min(uSize * size * (0.55 + aSeed * 0.9) * (1.0 + glow * 1.1 + wave * 1.2) / max(-mv.z, 2.0), uSize * 0.75);
    // nearly blown away and faded: don't draw these dots at all
    if (uExplode > 0.9) { gl_PointSize = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
    vAlpha = (alpha + (glow * 1.4 + min(wave, 1.0) * 1.8) * step(0.01, alpha)) * (1.0 - uExplode);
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
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x))

/** Seconds left on the hackathon clock at a moment in the loop */
function secondsLeft(t: number) {
  if (t < T_FINAL) return Math.round(10 + (86400 - 10) * Math.pow(1 - t / FAST, 2.4))
  if (t < T_ZERO) return Math.max(0, 10 - Math.floor(((t - T_FINAL) / FINAL) * 10) - 0)
  if (t < T_TO_A) return 0
  return 86400
}

export function DottedHackathon({
  visible,
  color,
  dark,
  tags,
}: {
  visible: boolean
  color: string
  dark: boolean
  tags: string[]
}) {
  const group = useRef<Group>(null)
  const inner = useRef<Group>(null)
  const { gl, camera, raycaster } = useThree()

  const [shape, setShape] = useState<HackathonShape | null>(null)
  const liveChips = useRef<ChipBox[]>([])
  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => {
      if (!live) return
      const n = tags.length
      setShape(
        buildHackathon(tags, (i) => {
          const o = orbitChip(i, n, 0)
          return [o.x, o.y, o.z]
        }),
      )
    })
    return () => {
      live = false
    }
  }, [tags])

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uMorph: { value: 0 },
          uDigits: { value: new Array(6).fill(0) },
          uUrgent: { value: 0 },
          uZero: { value: 0 },
          uProgress: { value: 0 },
          uColon: { value: 1 },
          uBClock: { value: 0 },
          uSize: { value: 60 },
          uExplode: { value: 1 },
          uAspect: { value: 1 },
          uMouse: { value: new Vector2(9, 9) },
          uMouseOn: { value: 0 },
          uWaves: { value: Array.from({ length: WAVES }, () => new Vector3(0, 0, 99)) },
          uChipPos: { value: Array.from({ length: MAX_TAGS }, () => new Vector3()) },
          uColor: { value: new Color(color) },
          uAccent: { value: new Color(ACCENT) },
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const tmp = useMemo(() => ({ ray: new Ray(), ndc: new Vector2() }), [])
  const overScene = (ndc: Vector2) => {
    const g = inner.current
    if (!g) return false
    raycaster.setFromCamera(ndc, camera)
    tmp.ray.copy(raycaster.ray).applyMatrix4(g.matrixWorld.clone().invert())
    return rayHitsHackathon(tmp.ray.origin, tmp.ray.direction, liveChips.current)
  }

  const visibleRef = useRef(visible)
  visibleRef.current = visible
  useEffect(() => {
    const canvas = gl.domElement
    const onDown = (e: PointerEvent) => {
      if (!visibleRef.current) return
      const rect = canvas.getBoundingClientRect()
      const ndc = new Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      if (!overScene(ndc)) return
      const waves = material.uniforms.uWaves.value as Vector3[]
      const oldest = waves.reduce((a, b) => (b.z > a.z ? b : a))
      oldest.set(ndc.x, ndc.y, 0)
      playRipple(ndc.x)
    }
    canvas.addEventListener('pointerdown', onDown)
    return () => canvas.removeEventListener('pointerdown', onDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, camera, raycaster, material])

  const frame = useRef(0)
  const hovering = useRef(false)
  // The loop restarts each time the slide comes on screen. Sounds only on the first pass, so it never nags.
  const loop = useRef({ clock: 0, pass: 0, lastLeft: -1, chimed: false })
  const wasVisible = useRef(false)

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
    // a slow sway, so the 3D always shows
    if (inner.current) inner.current.rotation.y = Math.sin(clock.elapsedTime * 0.35) * 0.14

    if (!shape) return

    const L = loop.current
    if (visible && !wasVisible.current) Object.assign(L, { clock: 0, pass: 0, lastLeft: -1, chimed: false })
    wasVisible.current = visible
    if (visible) {
      L.clock += dt
      if (L.clock > LOOP) {
        L.clock = 0
        L.pass++
        L.chimed = false
      }
    }
    const t = L.clock

    // The clock
    const left = secondsLeft(t)
    const hh = Math.floor(left / 3600) % 100
    const mm = Math.floor(left / 60) % 60
    const ss = left % 60
    const digits = u.uDigits.value as number[]
    ;[Math.floor(hh / 10), hh % 10, Math.floor(mm / 10), mm % 10, Math.floor(ss / 10), ss % 10].forEach((d, i) => (digits[i] = DIGIT_MASK[d]))
    u.uProgress.value = 1 - left / 86400
    u.uUrgent.value = damp(u.uUrgent.value, t >= T_FINAL && t < T_TO_A ? 1 : 0, 6, dt)
    u.uZero.value = t >= T_ZERO && t < T_TO_B ? 0.5 + 0.5 * Math.sin((t - T_ZERO) * 30) : damp(u.uZero.value, 0, 8, dt)
    u.uColon.value = t < T_FINAL ? 1 : (t * 2) % 1 < 0.5 ? 1 : 0.15
    // the last ten seconds tock (first pass only)
    if (visible && t >= T_FINAL && t < T_ZERO + 0.1 && left !== L.lastLeft) {
      if (L.pass === 0 && L.lastLeft !== -1) playClockTick(left)
      L.lastLeft = left
    }
    if (t < T_FINAL) L.lastLeft = -1

    // Clock ↔ laptop
    u.uMorph.value = t < T_TO_B ? 0 : t < T_B ? ease((t - T_TO_B) / MORPH) : t < T_TO_A ? 1 : 1 - ease((t - T_TO_A) / MORPH)
    u.uBClock.value = t >= T_TO_B + MORPH * 0.6 ? t - (T_TO_B + MORPH * 0.6) : 0
    // the chime when "submitted ✓" lands on screen
    if (visible && !L.chimed && u.uBClock.value > 3.7) {
      L.chimed = true
      if (L.pass === 0) playSubmit()
    }

    // Tags round their orbits
    const pos = u.uChipPos.value as Vector3[]
    liveChips.current = shape.chips.map((c, i) => {
      const o = orbitChip(i, shape.chips.length, clock.elapsedTime)
      pos[i].set(o.x, o.y, o.z)
      return { ...c, x: o.x, y: o.y, z: o.z }
    })

    if (visible && frame.current++ % 3 === 0) {
      tmp.ndc.set(pointer.x, pointer.y)
      hovering.current = overScene(tmp.ndc)
    }
    ;(u.uMouse.value as Vector2).lerp(pointer, 1 - Math.exp(-14 * dt))
    u.uMouseOn.value = damp(u.uMouseOn.value, hovering.current && visible ? 1 : 0, 5, dt)
  })

  return (
    <group ref={group}>
      <group ref={inner} position={[0, 0, Z]} rotation={[TILT, 0, 0]}>
        {shape && (
          <points material={material} frustumCulled={false} renderOrder={-1}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[shape.posA, 3]} />
              <bufferAttribute attach="attributes-aPosB" args={[shape.posB, 3]} />
              <bufferAttribute attach="attributes-aKindA" args={[shape.kindA, 1]} />
              <bufferAttribute attach="attributes-aKindB" args={[shape.kindB, 1]} />
              <bufferAttribute attach="attributes-aParam" args={[shape.param, 1]} />
              <bufferAttribute attach="attributes-aAppear" args={[shape.appear, 1]} />
              <bufferAttribute attach="attributes-aTint" args={[shape.tint, 2]} />
              <bufferAttribute attach="attributes-aSeed" args={[shape.seeds, 1]} />
              <bufferAttribute attach="attributes-aDir" args={[shape.dirs, 3]} />
              <bufferAttribute attach="attributes-aChip" args={[shape.chip, 1]} />
              <bufferAttribute attach="attributes-aCenter" args={[shape.center, 3]} />
            </bufferGeometry>
          </points>
        )}
      </group>
    </group>
  )
}
