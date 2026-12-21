import { Html } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, CanvasTexture, Color, Group, NormalBlending, ShaderMaterial, Sprite, SpriteMaterial, Vector2, Vector3 } from 'three'
import { SocialIcon } from '../components/SocialIcon'
import type { Contact } from '../content'
import { playMapStep, playRipple } from '../sound/sound'

/**
 * The CONTACT slide's dotted scene: a burst of light that connects to every way to reach Gurjeet.
 *
 * - A dotted core (a small turning globe) sits in the middle, and beats every few seconds.
 * - Dots stream out of it along rays in every direction, and each beat sends out a brighter ring.
 * - Two tilted dotted orbits circle it, and the app icons (GitHub, LinkedIn, Instagram, email,
 *   student email, WhatsApp, phone) ride round them. A dotted line joins each icon to the core,
 *   and an orange pulse runs along it, like a message being sent.
 * - Hover an icon to bring it forward and show its handle; click it to open the link.
 *
 * Like the other dotted scenes: dots near the cursor glow, a tap on the burst sends a wave with the
 * water-drop sound, it gathers from dust when the slide comes on screen and blows apart when you leave.
 */

const ACCENT = '#ff5b1f'
const Z = -2.4
const TILT = -0.06
/** The burst's centre (scene space) */
const C = new Vector3(0, 4.45, 0.4)
const CORE_R = 1.3
const RAY_MAX = 4.0
const GLOW_RADIUS = 0.2
const WAVES = 3
const WAVE_SPEED = 0.75
const WAVE_LIFE = 2.2
const MAX_ICONS = 8
/** Seconds between beats of the core */
const BEAT = 3.2

/** Where icon i of n is on its orbit at time t (alternating between the two orbits) */
function iconOrbit(i: number, n: number, t: number) {
  const inner = i % 2 === 1
  const rx = inner ? 3.7 : 5.0
  const rz = inner ? 2.1 : 2.7
  const speed = inner ? -0.16 : 0.12
  const onRing = inner ? Math.floor(n / 2) : Math.ceil(n / 2)
  const rank = Math.floor(i / 2)
  const a = (rank / onRing) * Math.PI * 2 + (inner ? 0.5 : 0) + t * speed
  const p = new Vector3(
    C.x + Math.sin(a) * rx,
    C.y - Math.cos(a) * (inner ? 0.55 : 0.85) + Math.sin(t * 0.8 + i * 1.9) * 0.12,
    C.z + Math.cos(a) * rz,
  )
  return { p, a }
}

/** A soft round glow, for the halo behind the core */
function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,140,90,0.9)')
  r.addColorStop(0.25, 'rgba(255,91,31,0.35)')
  r.addColorStop(1, 'rgba(255,91,31,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  return new CanvasTexture(c)
}

const K = { core: 0, ray: 1, ring: 2, link: 3, dust: 4, atom: 5 }
/** Three tilted rings close round the core, like an atom's, each with a bright spark racing round */
const ATOM = [
  { tiltX: 1.15, turn: 0.0, speed: 1.6 },
  { tiltX: 1.15, turn: 2.09, speed: -1.25 },
  { tiltX: 1.15, turn: 4.19, speed: 1.05 },
]

function buildBurst(links: number) {
  const dots: { p: [number, number, number]; k: number; param: number; dir: [number, number, number]; link: number; tint: number }[] = []
  // the core: a Fibonacci sphere
  const CORE = 2600
  for (let i = 0; i < CORE; i++) {
    const y = 1 - (i / (CORE - 1)) * 2
    const r = Math.sqrt(1 - y * y)
    const a = i * 2.39996
    const d: [number, number, number] = [Math.cos(a) * r, y, Math.sin(a) * r]
    dots.push({ p: [d[0] * CORE_R, d[1] * CORE_R, d[2] * CORE_R], k: K.core, param: 0, dir: d, link: -1, tint: Math.random() < 0.14 ? 1 : 0 })
  }
  // rays: dots stream out along them
  const RAYS = 230
  const PER_RAY = 14
  for (let r = 0; r < RAYS; r++) {
    const y = 1 - ((r + 0.5) / RAYS) * 2
    const rr = Math.sqrt(1 - y * y)
    const a = r * 2.39996 + 0.7
    const dir: [number, number, number] = [Math.cos(a) * rr, y * 0.85, Math.sin(a) * rr]
    const tint = Math.random() < 0.22 ? 1 : 0
    for (let j = 0; j < PER_RAY; j++) dots.push({ p: [0, 0, 0], k: K.ray, param: j / PER_RAY + Math.random() * 0.03, dir, link: -1, tint })
  }
  // two tilted orbits (the icons ride round these)
  for (let ring = 0; ring < 2; ring++) {
    const rx = ring ? 3.7 : 5.0
    const rz = ring ? 2.1 : 2.7
    const dip = ring ? 0.55 : 0.85
    const n = ring ? 260 : 340
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      dots.push({ p: [Math.sin(a) * rx, -Math.cos(a) * dip, Math.cos(a) * rz], k: K.ring, param: ring, dir: [Math.sin(a), 0, Math.cos(a)], link: -1, tint: 0 })
    }
  }
  // the dotted lines from the core to each icon (placed by the shader, as the icons move)
  const PER_LINK = 70
  for (let l = 0; l < links; l++)
    for (let j = 0; j < PER_LINK; j++) dots.push({ p: [0, 0, 0], k: K.link, param: j / (PER_LINK - 1), dir: [0, 1, 0], link: l, tint: 0 })
  // the atom's rings: param = ring index + where round the ring (0..1)
  for (let r = 0; r < ATOM.length; r++)
    for (let i = 0; i < 200; i++) dots.push({ p: [0, 0, 0], k: K.atom, param: r + i / 200, dir: [0, 1, 0], link: -1, tint: 0 })
  // dust round it, twinkling
  for (let i = 0; i < 500; i++) {
    const u = Math.random() * 2 - 1
    const a = Math.random() * Math.PI * 2
    const rad = 2.2 + Math.random() * 4.5
    const s = Math.sqrt(1 - u * u)
    dots.push({ p: [Math.cos(a) * s * rad, u * rad * 0.6, Math.sin(a) * s * rad * 0.6], k: K.dust, param: Math.random(), dir: [Math.cos(a) * s, u, Math.sin(a) * s], link: -1, tint: Math.random() < 0.2 ? 1 : 0 })
  }

  const n = dots.length
  const pos = new Float32Array(n * 3)
  const kind = new Float32Array(n)
  const param = new Float32Array(n)
  const dir = new Float32Array(n * 3)
  const link = new Float32Array(n)
  const tint = new Float32Array(n)
  const seed = new Float32Array(n)
  dots.forEach((d, i) => {
    pos.set(d.p, i * 3)
    dir.set(d.dir, i * 3)
    kind[i] = d.k
    param[i] = d.param
    link[i] = d.link
    tint[i] = d.tint
    seed[i] = Math.random()
  })
  return { pos, kind, param, dir, link, tint, seed }
}

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uBeat;     // 1 right at a beat, fading to 0
  uniform float uBeatAge;  // seconds since the last beat
  uniform float uSize;
  uniform float uExplode;
  uniform float uAspect;
  uniform vec2 uMouse;
  uniform float uMouseOn;
  uniform vec3 uWaves[${WAVES}];
  uniform vec3 uIcons[${MAX_ICONS}];
  uniform float uHot[${MAX_ICONS}];   // 0..1 the icon under the cursor
  uniform float uLinks;
  attribute float aKind;
  attribute float aParam;
  attribute vec3 aDir;
  attribute float aLink;
  attribute float aTint;
  attribute float aSeed;
  varying float vAlpha;
  varying float vAccent;

  #define IS(v, k) (1.0 - step(0.5, abs(v - float(k))))
  const vec3 C = vec3(${C.x.toFixed(2)}, ${C.y.toFixed(2)}, ${C.z.toFixed(2)});

  mat2 rot(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }

  void main() {
    vec3 p = C;
    float alpha = 0.0;
    float size = 1.0;
    float acc = aTint;

    if (IS(aKind, ${K.core}) > 0.5) {
      // a turning globe that swells on each beat
      vec3 q = position * (1.0 + uBeat * 0.14);
      q.xz = rot(uTime * 0.35) * q.xz;
      p = C + q;
      float front = smoothstep(-0.9, 0.9, q.z);
      alpha = 0.45 + front * 0.75 + uBeat * 0.9;
      size = 0.9 + front * 0.35;
      acc = max(aTint, uBeat * 0.7);
    }
    if (IS(aKind, ${K.ray}) > 0.5) {
      // streaming outwards; each beat sends a brighter ring out along every ray
      float f = fract(uTime * 0.22 + aParam + aSeed * 0.02);
      float r = mix(${(CORE_R + 0.1).toFixed(2)}, ${RAY_MAX.toFixed(2)}, f);
      p = C + aDir * r;
      float ringAt = ${(CORE_R + 0.1).toFixed(2)} + uBeatAge * 2.4;
      float ring = exp(-pow((r - ringAt) / 0.22, 2.0)) * (1.0 - smoothstep(0.6, 1.4, uBeatAge));
      alpha = (1.05 * (1.0 - f) * smoothstep(0.0, 0.08, f)) + ring * 1.8;
      size = mix(1.15, 0.55, f) + ring * 0.7;
      acc = max(aTint, ring);
    }
    if (IS(aKind, ${K.ring}) > 0.5) {
      // the orbits turn slowly the same way as their icons
      vec3 q = position;
      float spin = aParam > 0.5 ? -0.16 : 0.12;
      float a = uTime * spin;
      // turn the point along its ellipse (re-solve the angle so the ellipse keeps its shape)
      float ang = atan(q.x / (aParam > 0.5 ? 3.7 : 5.0), q.z / (aParam > 0.5 ? 2.1 : 2.7)) + a;
      float rx = aParam > 0.5 ? 3.7 : 5.0;
      float rz = aParam > 0.5 ? 2.1 : 2.7;
      float dip = aParam > 0.5 ? 0.55 : 0.85;
      q = vec3(sin(ang) * rx, -cos(ang) * dip, cos(ang) * rz);
      p = C + q;
      float front = smoothstep(-2.5, 2.5, q.z);
      alpha = 0.18 + front * 0.4;
      size = 0.75;
      acc = 0.0;
    }
    if (IS(aKind, ${K.link}) > 0.5) {
      vec3 icon = vec3(0.0);
      float hot = 0.0;
      for (int i = 0; i < ${MAX_ICONS}; i++) {
        float on = 1.0 - step(0.5, abs(aLink - float(i)));
        icon += uIcons[i] * on;
        hot += uHot[i] * on;
      }
      vec3 from = C + normalize(icon - C) * ${(CORE_R + 0.05).toFixed(2)};
      // a slight bow, so the lines read as arcs
      p = mix(from, icon, aParam) + vec3(0.0, sin(aParam * 3.14159) * 0.35, 0.0);
      // a pulse runs out to the icon (faster and brighter when hovered)
      float head = fract(uTime * (0.45 + hot * 0.6) + aLink * 0.37);
      float d = aParam - head;
      float pulse = exp(-d * d / 0.004);
      float behind = smoothstep(-3.0, 1.5, icon.z - C.z);
      alpha = (0.22 + pulse * 1.6 + hot * 0.5) * mix(0.35, 1.0, behind) * smoothstep(0.0, 0.04, aParam) * (1.0 - smoothstep(0.93, 1.0, aParam));
      size = 0.8 + pulse * 0.9;
      acc = max(pulse, hot);
    }
    if (IS(aKind, ${K.atom}) > 0.5) {
      float ri = floor(aParam + 0.0001);
      float f = aParam - ri;
      float speed = ri < 0.5 ? ${ATOM[0].speed.toFixed(2)} : ri < 1.5 ? ${ATOM[1].speed.toFixed(2)} : ${ATOM[2].speed.toFixed(2)};
      float turn = ri < 0.5 ? ${ATOM[0].turn.toFixed(2)} : ri < 1.5 ? ${ATOM[1].turn.toFixed(2)} : ${ATOM[2].turn.toFixed(2)};
      float ang = f * 6.28318;
      float R = ${(CORE_R * 1.42).toFixed(2)} * (1.0 + uBeat * 0.08);
      vec3 q = vec3(cos(ang) * R, sin(ang) * R, 0.0);
      q.yz = rot(${ATOM[0].tiltX.toFixed(2)}) * q.yz;
      q.xz = rot(turn + uTime * 0.2) * q.xz;
      p = C + q;
      // the spark: a bright head with a fading tail behind it
      float head = fract(uTime * speed * 0.16);
      float behind = fract((speed > 0.0 ? head - f : f - head) + 1.0);
      float spark = exp(-behind * 9.0);
      float front = smoothstep(-1.6, 1.6, q.z);
      alpha = (0.12 + spark * 1.7) * (0.45 + front * 0.55);
      size = 0.7 + spark * 1.3;
      acc = spark;
    }
    if (IS(aKind, ${K.dust}) > 0.5) {
      vec3 q = position;
      q.xz = rot(uTime * 0.05) * q.xz;
      p = C + q;
      alpha = 0.25 * (0.5 + 0.5 * sin(uTime * (1.0 + aSeed * 2.0) + aSeed * 40.0));
      size = 0.8;
    }

    float t = uTime * (0.6 + aSeed * 0.8) + aSeed * 40.0;
    p += vec3(sin(t), cos(t * 1.3), sin(t * 0.7)) * 0.006;

    vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    vec2 screen = clip.xy / clip.w;
    screen.x *= uAspect;
    vec2 mouse = vec2(uMouse.x * uAspect, uMouse.y);
    float glow = smoothstep(${GLOW_RADIUS.toFixed(2)}, 0.0, length(screen - mouse)) * uMouseOn;
    glow *= glow;
    p += normalize(p - C + vec3(0.0, 0.0, 0.001)) * glow * 0.15;
    float wave = 0.0;
    for (int i = 0; i < ${WAVES}; i++) {
      float age = uWaves[i].z;
      float radius = age * ${WAVE_SPEED.toFixed(2)};
      vec2 at = vec2(uWaves[i].x * uAspect, uWaves[i].y);
      float ring = (length(screen - at) - radius) / 0.06;
      wave += exp(-ring * ring) * (1.0 - smoothstep(0.0, ${WAVE_LIFE.toFixed(2)}, age));
    }
    p.z += wave * 0.3;

    // blow apart (leaving) / gather from dust (arriving)
    float e = uExplode * uExplode;
    vec3 out_ = normalize(p - C + aDir * 0.3 + vec3(0.0, 0.0, 0.001));
    p += out_ * e * (2.5 + aSeed * 6.0);

    vAccent = clamp(acc, 0.0, 1.0);
    // depth: dots further back are dimmer, so the burst reads as round
    alpha *= mix(0.55, 1.15, smoothstep(-3.5, 3.0, p.z - C.z));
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

export function DottedConnect({
  visible,
  color,
  dark,
  contacts,
}: {
  visible: boolean
  color: string
  dark: boolean
  contacts: Contact[]
}) {
  const group = useRef<Group>(null)
  const inner = useRef<Group>(null)
  const { gl, camera } = useThree()
  const shape = useMemo(() => buildBurst(contacts.length), [contacts.length])
  const halo = useRef<Sprite>(null)
  const haloMat = useMemo(
    () => new SpriteMaterial({ map: glowTexture(), blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }),
    [],
  )

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uBeat: { value: 0 },
          uBeatAge: { value: 9 },
          uSize: { value: 60 },
          uExplode: { value: 1 },
          uAspect: { value: 1 },
          uMouse: { value: new Vector2(9, 9) },
          uMouseOn: { value: 0 },
          uWaves: { value: Array.from({ length: WAVES }, () => new Vector3(0, 0, 99)) },
          uIcons: { value: Array.from({ length: MAX_ICONS }, () => new Vector3()) },
          uHot: { value: new Array(MAX_ICONS).fill(0) },
          uLinks: { value: contacts.length },
          uColor: { value: new Color(color) },
          uAccent: { value: new Color(ACCENT) },
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  // The burst's centre on screen, for the hover glow and the tap wave
  const centre = useRef(new Vector2(9, 9))
  const centreR = useRef(0.4)
  const visibleRef = useRef(visible)
  visibleRef.current = visible
  useEffect(() => {
    const canvas = gl.domElement
    const onDown = (e: PointerEvent) => {
      if (!visibleRef.current) return
      const rect = canvas.getBoundingClientRect()
      const ndc = new Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      if (ndc.distanceTo(centre.current) > centreR.current) return
      const waves = material.uniforms.uWaves.value as Vector3[]
      const oldest = waves.reduce((a, b) => (b.z > a.z ? b : a))
      oldest.set(ndc.x, ndc.y, 0)
      playRipple(ndc.x)
    }
    canvas.addEventListener('pointerdown', onDown)
    return () => canvas.removeEventListener('pointerdown', onDown)
  }, [gl, material])

  // The icons: each is a 3D anchor (moved every frame) holding an HTML link
  const anchors = useRef<(Group | null)[]>([])
  const cards = useRef<(HTMLAnchorElement | null)[]>([])
  const hot = useRef(-1)
  const tmp = useMemo(() => ({ w: new Vector3(), c: new Vector3() }), [])
  const beat = useRef({ clock: 0 })

  useFrame(({ clock, pointer, size }, dt) => {
    const u = material.uniforms
    const t = clock.elapsedTime
    u.uTime.value = t
    u.uSize.value = 26 * gl.getPixelRatio() * (size.height / 800)
    u.uAspect.value = size.width / size.height
    u.uExplode.value = damp(u.uExplode.value, visible ? 0 : 1, visible ? 1.4 : 2.4, dt)
    // fully blown away: stop drawing it at all, so hidden slides cost the graphics card nothing
    if (group.current) group.current.visible = u.uExplode.value < 0.995
    ;(u.uColor.value as Color).lerp(new Color(color), 1 - Math.exp(-6 * dt))
    for (const w of u.uWaves.value as Vector3[]) w.z += dt
    material.blending = dark ? AdditiveBlending : NormalBlending

    // the core beats
    const b = beat.current
    b.clock = (b.clock + dt) % BEAT
    u.uBeatAge.value = b.clock
    u.uBeat.value = Math.exp(-b.clock * 3.5)

    const g = group.current
    // the burst leans towards the cursor (both ways), and sways slowly so the 3D always shows
    if (g) {
      g.rotation.y = damp(g.rotation.y, pointer.x * 0.3, 2.5, dt)
      g.rotation.x = damp(g.rotation.x, -pointer.y * 0.12, 2.5, dt)
    }
    if (inner.current) inner.current.rotation.y = Math.sin(t * 0.3) * 0.12
    // the halo behind the core swells on each beat
    if (halo.current) {
      const k = 3.6 + u.uBeat.value * 1.4
      halo.current.scale.set(k, k, 1)
      haloMat.opacity = (dark ? 0.16 + u.uBeat.value * 0.3 : 0) * (1 - u.uExplode.value)
    }

    // the icons ride their orbits (they slow down while one is hovered)
    const icons = u.uIcons.value as Vector3[]
    const hots = u.uHot.value as number[]
    // on phones the slide lists every app as an icon grid, so the orbiting ones step aside
    const shown = (1 - u.uExplode.value) * (size.width < 640 ? 0 : 1)
    contacts.forEach((_, i) => {
      const { p: o, a: ang } = iconOrbit(i, contacts.length, t)
      icons[i].copy(o)
      hots[i] = damp(hots[i], hot.current === i ? 1 : 0, 8, dt)
      const a = anchors.current[i]
      if (a) a.position.copy(o)
      const card = cards.current[i]
      if (card) {
        // nearer icons are bigger and brighter; ones behind the burst fade back
        const depth = (o.z - C.z + 2.7) / 5.4
        const scale = (0.7 + depth * 0.45) * (1 + hots[i] * 0.25)
        // they turn as they go round, like cards on a carousel (face on at the front)
        const turn = hot.current === i ? 0 : Math.sin(ang) * 38
        card.style.transform = `perspective(500px) rotateY(${turn.toFixed(1)}deg) scale(${scale.toFixed(3)})`
        card.style.opacity = ((0.35 + depth * 0.65) * shown).toFixed(3)
        card.style.zIndex = String(Math.round(depth * 10) + (hot.current === i ? 20 : 0))
        card.style.pointerEvents = shown > 0.6 ? 'auto' : 'none'
      }
    })

    // where the burst is on screen
    if (inner.current) {
      tmp.w.copy(C)
      inner.current.localToWorld(tmp.w)
      tmp.w.project(camera)
      centre.current.set(tmp.w.x, tmp.w.y)
      tmp.c.copy(C).add(new Vector3(RAY_MAX, 0, 0))
      inner.current.localToWorld(tmp.c)
      tmp.c.project(camera)
      centreR.current = Math.abs(tmp.c.x - tmp.w.x) * 1.05
    }
    const near = pointer.distanceTo(centre.current) < centreR.current
    ;(u.uMouse.value as Vector2).lerp(pointer, 1 - Math.exp(-14 * dt))
    u.uMouseOn.value = damp(u.uMouseOn.value, near && visible ? 1 : 0, 5, dt)
  })

  return (
    <group ref={group}>
      <group ref={inner} position={[0, 0, Z]} rotation={[TILT, 0, 0]}>
        <sprite ref={halo} material={haloMat} position={C} renderOrder={-2} />
        <points material={material} frustumCulled={false} renderOrder={-1}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[shape.pos, 3]} />
            <bufferAttribute attach="attributes-aKind" args={[shape.kind, 1]} />
            <bufferAttribute attach="attributes-aParam" args={[shape.param, 1]} />
            <bufferAttribute attach="attributes-aDir" args={[shape.dir, 3]} />
            <bufferAttribute attach="attributes-aLink" args={[shape.link, 1]} />
            <bufferAttribute attach="attributes-aTint" args={[shape.tint, 1]} />
            <bufferAttribute attach="attributes-aSeed" args={[shape.seed, 1]} />
          </bufferGeometry>
        </points>

        {contacts.map((c, i) => (
          <group key={c.id} ref={(el) => void (anchors.current[i] = el)}>
            <Html center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
              <a
                ref={(el) => void (cards.current[i] = el)}
                href={c.url}
                target={c.url.startsWith('http') ? '_blank' : undefined}
                rel="noreferrer"
                aria-label={`${c.label}: ${c.value}`}
                onPointerEnter={() => {
                  hot.current = i
                  playMapStep(i, 1)
                }}
                onPointerLeave={() => {
                  if (hot.current === i) hot.current = -1
                }}
                className="group relative block cursor-pointer opacity-0"
                style={{ transition: 'transform 0.25s cubic-bezier(.22,1,.36,1)' }}
              >
                {/* a thick, glossy tile: stacked shadows give it an edge, a sheen sits on top */}
                <span className="relative block size-11 rounded-[11px] shadow-[0_1px_0_#3a3a3a,0_2px_0_#2c2c2c,0_3px_0_#222,0_4px_0_#1a1a1a,0_14px_26px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,255,255,0.12)] transition-shadow group-hover:shadow-[0_1px_0_#ff7a45,0_2px_0_#e3501a,0_3px_0_#c24414,0_4px_0_#9c3610,0_0_30px_rgba(255,91,31,0.75),0_0_0_1.5px_#ff5b1f]">
                  <span className="block size-full overflow-hidden rounded-[11px]">
                    <SocialIcon id={c.id} className="block size-full" />
                  </span>
                  <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[11px] bg-[linear-gradient(160deg,rgba(255,255,255,0.38)_0%,rgba(255,255,255,0.08)_38%,transparent_52%)]" />
                </span>
                {/* the name, and on hover the handle */}
                <span className="absolute top-full left-1/2 mt-1.5 -translate-x-1/2 font-mono text-[9px] whitespace-nowrap text-fg/70 transition-colors group-hover:text-accent">
                  {c.label}
                </span>
                <span className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 translate-y-1 rounded-sm border border-accent/60 bg-bg/90 px-1.5 py-0.5 font-mono text-[9px] whitespace-nowrap text-fg opacity-0 transition-all group-hover:translate-y-0 group-hover:opacity-100">
                  {c.value} ↗
                </span>
              </a>
            </Html>
          </group>
        ))}
      </group>
    </group>
  )
}
