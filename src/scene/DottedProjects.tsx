import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, Color, Group, NormalBlending, Ray, ShaderMaterial, Vector2, Vector3 } from 'three'
import { playRipple } from '../sound/sound'
import type { ChipBox } from './terminalShape'
import { buildProjects, CARD, GLOBE, orbitCard, PK, rayHitsProjects } from './projectsShape'

/**
 * The PROJECTS slide's dotted scene: a digital globe, spinning, with orange "deploy" arcs whose
 * packets of light travel between glowing server nodes, two dashed rings turning round it,
 * four dotted browser windows (a dashboard, code, a graph, a web page) orbiting further out,
 * and columns of data streaming up from the floor.
 *
 * The digital touches:
 * - a scan band sweeps up the globe, lighting the dots it passes;
 * - every few seconds a glitch: a slice of the scene jumps sideways for a moment, with an orange
 *   split, like a signal dropping;
 * - the back of the globe is dimmer than the front, so it always reads as a solid 3D sphere.
 *
 * Like the other dotted scenes: dots near the cursor glow, a tap sends a wave of light with the
 * water-drop sound, it gathers from dust when the slide comes on screen and blows apart as you leave.
 */

const ACCENT = '#ff5b1f'
const GLOW_RADIUS = 0.2
const WAVES = 3
const WAVE_SPEED = 0.75
const WAVE_LIFE = 2.2
const Z = -2.4
const TILT = -0.06
const CARDS = 4

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uSpin;
  uniform float uGlitch;     // 0..1 while a glitch is happening
  uniform float uGlitchY;    // where the glitch slice is
  uniform float uSize;
  uniform float uExplode;
  uniform float uAspect;
  uniform vec2 uMouse;
  uniform float uMouseOn;
  uniform vec3 uWaves[${WAVES}];
  uniform vec3 uCardPos[${CARDS}];
  attribute float aKind;
  attribute float aParam;
  attribute float aGroup;
  attribute float aTint;
  attribute float aSeed;
  attribute vec3 aDir;
  varying float vAlpha;
  varying float vAccent;

  #define IS(k) (1.0 - step(0.5, abs(aKind - float(k))))

  mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
  mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
  mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }

  void main() {
    float isGlobe = IS(${PK.globe});
    float isGrid = IS(${PK.grid});
    float isNode = IS(${PK.node});
    float isArc = IS(${PK.arc});
    float isRing = IS(${PK.ring});
    float isCardEdge = IS(${PK.cardEdge});
    float isCardBody = IS(${PK.cardBody});
    float isCardInk = IS(${PK.cardInk});
    float isStream = IS(${PK.stream});
    float onGlobe = isGlobe + isGrid + isNode + isArc;
    float isCard = isCardEdge + isCardBody + isCardInk;

    vec3 center = vec3(0.0, ${GLOBE.y.toFixed(2)}, 0.0);
    vec3 p = position;
    float alpha = 0.0;
    float size = 1.0;
    float acc = aTint;

    // The globe, its nodes and arcs: spun, and tipped a little towards the camera
    mat3 globeRot = rotX(0.32) * rotZ(-0.18) * rotY(uSpin);
    vec3 local = onGlobe > 0.5 ? globeRot * p : p;
    float facing = smoothstep(-${GLOBE.r.toFixed(2)}, ${GLOBE.r.toFixed(2)}, local.z); // 0 back .. 1 front
    if (onGlobe > 0.5) p = center + local;

    // a scan band sweeping up the globe
    float scanY = ${(GLOBE.y - GLOBE.r - 0.4).toFixed(2)} + fract(uTime * 0.11) * ${(GLOBE.r * 2 + 0.8).toFixed(2)};
    float scan = exp(-pow((p.y - scanY) / 0.16, 2.0)) * onGlobe;

    if (isGlobe > 0.5) {
      alpha = mix(0.1, 0.72, facing);
      size = 0.85;
    }
    if (isGrid > 0.5) {
      alpha = mix(0.05, 0.42, facing);
      size = 0.65;
    }
    if (isNode > 0.5) {
      float pulse = 0.5 + 0.5 * sin(uTime * 3.0 + aGroup * 1.7);
      alpha = mix(0.25, 1.4, facing) * (0.7 + pulse * 0.6);
      size = 1.25 + pulse * 0.4;
    }
    if (isArc > 0.5) {
      // packets of light travelling along each arc
      float head = fract(uTime * (0.32 + mod(aGroup, 3.0) * 0.06) + aGroup * 0.37);
      float d = aParam - head;
      float packet = exp(-d * d / 0.0016) + 0.5 * exp(-pow(max(-d, 0.0) / 0.12, 2.0)) * step(d, 0.0);
      alpha = mix(0.12, 0.45, facing) * (0.35 + packet * 2.6);
      size = 0.8 + packet * 1.0;
      acc = mix(0.25, 1.0, min(packet, 1.0));
    }
    if (isRing > 0.5) {
      // dashed rings, turning; each tipped its own way
      float a = aParam + uTime * (aGroup < 0.5 ? 0.22 : -0.15);
      float rr = length(position.xz);
      vec3 q = vec3(cos(a) * rr, 0.0, sin(a) * rr);
      q = aGroup < 0.5 ? rotZ(0.38) * rotX(0.22) * q : rotZ(-0.3) * rotX(-0.12) * q;
      p = center + q;
      float dash = step(0.35, fract(aParam * (aGroup < 0.5 ? 9.0 : 14.0) / 6.2832));
      float front = smoothstep(-3.5, 1.5, q.z);
      alpha = dash * mix(0.1, 0.8, front);
      size = 0.95;
      acc = aGroup < 0.5 ? 0.0 : 0.15;
      // a little satellite on each ring
      float sat = exp(-pow(mod(aParam - 0.0, 6.2832) - 0.0, 2.0) / 0.003);
      alpha += sat * 1.4;
      acc = max(acc, sat);
    }
    float behind = 1.0;
    if (isCard > 0.5) {
      vec3 cp = vec3(0.0);
      for (int i = 0; i < ${CARDS}; i++) cp += uCardPos[i] * (1.0 - step(0.5, abs(aGroup - float(i))));
      p = cp + position;
      behind = mix(0.22, 1.0, smoothstep(-1.8, 1.2, cp.z));
      alpha = (isCardEdge * 0.85 + isCardBody * 0.1 + isCardInk * 1.05) * behind;
      size = 1.0 - isCardBody * 0.3;
      // the windows' content shimmers in and out a little, like it's live
      alpha *= 1.0 - isCardInk * 0.25 * step(0.92, fract(aSeed * 13.0 + uTime * 0.7));
    }
    if (isStream > 0.5) {
      float f = fract(uTime * (0.12 + mod(aGroup, 4.0) * 0.02) + aParam);
      p.y = 1.3 + f * 6.2;
      alpha = 0.85 * smoothstep(0.0, 0.12, f) * (1.0 - smoothstep(0.6, 1.0, f)) * smoothstep(-2.5, 0.5, p.z);
      size = 1.0;
    }

    // Glitch: a slice jumps sideways, with an orange split
    float slice = step(abs(p.y - uGlitchY), 0.22) * uGlitch;
    p.x += slice * (0.35 * sin(uTime * 90.0) + (aSeed - 0.5) * 0.25);
    acc = max(acc, slice * step(0.5, aSeed));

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

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * size * (0.55 + aSeed * 0.9) * (1.0 + glow * 1.1 + wave * 1.2 + scan * 0.8) / -mv.z;
    vAccent = acc;
    vAlpha = (alpha + scan * 0.9 + (glow * 1.4 + min(wave, 1.0) * 1.8) * step(0.01, alpha) + slice * 0.3) * (1.0 - uExplode);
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

export function DottedProjects({ visible, color, dark }: { visible: boolean; color: string; dark: boolean }) {
  const group = useRef<Group>(null)
  const inner = useRef<Group>(null)
  const { gl, camera, raycaster } = useThree()
  const shape = useMemo(() => buildProjects(), [])
  const liveCards = useRef<ChipBox[]>([])

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uSpin: { value: 0 },
          uGlitch: { value: 0 },
          uGlitchY: { value: 4 },
          uSize: { value: 60 },
          uExplode: { value: 1 },
          uAspect: { value: 1 },
          uMouse: { value: new Vector2(9, 9) },
          uMouseOn: { value: 0 },
          uWaves: { value: Array.from({ length: WAVES }, () => new Vector3(0, 0, 99)) },
          uCardPos: { value: Array.from({ length: CARDS }, () => new Vector3()) },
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
    return rayHitsProjects(tmp.ray.origin, tmp.ray.direction, liveCards.current)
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
  const glitch = useRef({ next: 3, until: 0 })

  useFrame(({ clock, pointer, size }, dt) => {
    const u = material.uniforms
    const t = clock.elapsedTime
    u.uTime.value = t
    u.uSpin.value = t * 0.16
    u.uSize.value = 26 * gl.getPixelRatio() * (size.height / 800)
    u.uAspect.value = size.width / size.height
    u.uExplode.value = damp(u.uExplode.value, visible ? 0 : 1, visible ? 1.4 : 2.4, dt)
    ;(u.uColor.value as Color).lerp(new Color(color), 1 - Math.exp(-6 * dt))
    for (const w of u.uWaves.value as Vector3[]) w.z += dt
    material.blending = dark ? AdditiveBlending : NormalBlending

    const g = group.current
    if (g) g.rotation.y = damp(g.rotation.y, pointer.x * 0.18, 2.5, dt)

    // a glitch every few seconds, for a fraction of a second
    const G = glitch.current
    if (t > G.next) {
      G.until = t + 0.12 + Math.random() * 0.12
      G.next = t + 2.8 + Math.random() * 3.5
      u.uGlitchY.value = GLOBE.y + (Math.random() * 2 - 1) * 2.2
    }
    u.uGlitch.value = t < G.until ? 1 : 0

    // the windows round their orbit
    const pos = u.uCardPos.value as Vector3[]
    liveCards.current = Array.from({ length: CARDS }, (_, i) => {
      const o = orbitCard(i, CARDS, t)
      pos[i].set(o.x, o.y, o.z)
      return { name: String(i), x: o.x, y: o.y, z: o.z, w: CARD.w, h: CARD.h }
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
        <points material={material} frustumCulled={false} renderOrder={-1}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[shape.positions, 3]} />
            <bufferAttribute attach="attributes-aKind" args={[shape.kind, 1]} />
            <bufferAttribute attach="attributes-aParam" args={[shape.param, 1]} />
            <bufferAttribute attach="attributes-aGroup" args={[shape.group, 1]} />
            <bufferAttribute attach="attributes-aTint" args={[shape.tint, 1]} />
            <bufferAttribute attach="attributes-aSeed" args={[shape.seeds, 1]} />
            <bufferAttribute attach="attributes-aDir" args={[shape.dirs, 3]} />
          </bufferGeometry>
        </points>
      </group>
    </group>
  )
}
