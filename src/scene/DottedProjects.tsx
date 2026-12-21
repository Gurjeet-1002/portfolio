import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AdditiveBlending, Color, Group, NormalBlending, Ray, ShaderMaterial, Vector2, Vector3 } from 'three'
import { playMapStep, playRipple, playScrollAir } from '../sound/sound'
import { BOARD, buildProjects, GALLERY, LAYERS, PJ, rayHitsProjects, SCREEN, type ProjectsShape } from './projectsShape'

/**
 * The PROJECTS slide's dotted scene: how a project gets made, as a loop of about 16 s.
 *
 * 1. Blueprint: a dotted grid draws itself across a tilted drafting board, with the flat plans of
 *    an app screen's five layers on it (the first time you arrive).
 * 2. Build: the layers lift off the board one by one, stand up and land in place (orange flash and
 *    a rising note each), until the app screen stands complete.
 * 3. Exploded view: the screen turns to three-quarters and pulls apart into its layers (code at the
 *    back, background, layout grid, images and cards, text and buttons at the front), dotted lines
 *    joining their corners; then it closes up again.
 * 4. Gallery: the ring of project cards round it turns to the next one, and lights up.
 * 5. The screen folds back down into the blueprint, and it builds again.
 *
 * Digital touches: a scan line runs down the screen, and a glitch now and then makes a slice jump
 * sideways with an orange split. Like the other dotted scenes: cursor glow, a tap sends a wave with
 * the water-drop sound, it gathers from dust on arrival and blows apart as you leave.
 */

const ACCENT = '#ff5b1f'
const GLOW_RADIUS = 0.2
const WAVES = 3
const WAVE_SPEED = 0.75
const WAVE_LIFE = 2.2
const Z = -2.4
const TILT = -0.06
const GAP = 0.85 // between layers when pulled apart
/** The whole scene is drawn 20% bigger, keeping the screen's centre where it was */
const SCALE = 1.2

/** The loop (seconds) */
const T = {
  draw: 2.0,
  build: [2.0, 5.2],
  spread: [6.0, 7.3],
  close: [9.8, 11.0],
  gallery: [11.0, 13.2],
  fold: [13.2, 15.0],
  loop: 15.8,
}
/** When layer i lands, as a fraction of the build */
const landAt = (i: number) => i * 0.15 + 0.4

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uDraw;     // 0..1 the blueprint drawing itself
  uniform float uBoard;    // how visible the board is
  uniform float uBuild;    // 0..1 layers lifting off the board and standing up
  uniform float uSpread;   // 0..1 the exploded view
  uniform float uYaw;      // the screen turning
  uniform float uRing;     // the gallery's turn
  uniform float uGallery;  // 0..1 the gallery lit up
  uniform float uGlitch;
  uniform float uGlitchY;
  uniform float uSize;
  uniform float uExplode;
  uniform float uAspect;
  uniform vec2 uMouse;
  uniform float uMouseOn;
  uniform vec3 uWaves[${WAVES}];
  attribute float aKind;
  attribute float aLayer;
  attribute float aTint;
  attribute float aSeed;
  attribute vec3 aDir;
  varying float vAlpha;
  varying float vAccent;

  #define IS(k) (1.0 - step(0.5, abs(aKind - float(k))))

  vec3 board(vec2 uv) {
    return vec3(uv.x, ${BOARD.y.toFixed(3)} + uv.y * ${Math.sin(BOARD.tilt).toFixed(4)}, ${BOARD.z.toFixed(3)} - uv.y * ${Math.cos(BOARD.tilt).toFixed(4)});
  }
  vec3 turn(vec3 v, float a) {
    float c = cos(a), s = sin(a);
    return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z);
  }

  void main() {
    float isBoard = IS(${PJ.board});
    float isLink = IS(${PJ.link});
    float isCard = IS(${PJ.cardEdge}) + IS(${PJ.cardBody}) + IS(${PJ.cardInk});
    float onScreen = 1.0 - isBoard - isLink - isCard;
    vec3 center = vec3(0.0, ${SCREEN.y.toFixed(2)}, 0.0);

    vec3 p = position;
    float alpha = 0.0;
    float size = 1.0;
    float acc = aTint;
    float flash = 0.0;

    // How far the blueprint has drawn at this dot (it sweeps from the far edge towards you)
    float boardV = isBoard > 0.5 ? position.y / ${BOARD.h.toFixed(2)} : position.y * ${BOARD.scale.toFixed(2)} / ${BOARD.h.toFixed(2)};
    float reveal = step(0.5 - boardV, uDraw * 1.02);
    float drawHead = exp(-pow((0.5 - boardV - uDraw) / 0.03, 2.0)) * step(uDraw, 0.999);

    if (isBoard > 0.5) {
      p = board(position.xy);
      alpha = (aLayer > 0.5 ? 0.5 : 0.16) * uBoard * reveal + drawHead * 0.8 * uBoard;
      size = 0.8;
    }

    if (onScreen > 0.5) {
      float L = aLayer;
      // On the board: the layers' plans drawn flat, each a little offset so they read as a stack
      vec3 planned = board(position.xy * ${BOARD.scale.toFixed(2)} + vec2((L - 2.0) * 0.14, (L - 2.0) * 0.1));
      // Standing: in the screen, layers spread apart in the exploded view, the whole screen turned
      vec3 stand = center + turn(vec3(position.xy, (L - 2.0) * ${GAP.toFixed(2)} * uSpread + (L - 2.0) * 0.02), uYaw);
      float m = clamp((uBuild - L * 0.15) / 0.4, 0.0, 1.0);
      m = m * m * (3.0 - 2.0 * m);
      p = mix(planned, stand, m) + vec3(0.0, 0.7, 0.6) * sin(3.14159 * m);
      flash = exp(-pow((uBuild - (L * 0.15 + 0.4)) / 0.03, 2.0));

      // How each part looks when built...
      float a1 = 0.0;
      a1 += IS(${PJ.code}) * 0.85;
      a1 += IS(${PJ.bgEdge}) * 0.85 + IS(${PJ.bgFill}) * 0.07;
      a1 += IS(${PJ.grid}) * 0.35;
      a1 += IS(${PJ.media}) * 0.85 + IS(${PJ.mediaFill}) * 0.16;
      a1 += IS(${PJ.text}) * 1.1 + IS(${PJ.button}) * 0.9;
      // ...and as a plan on the board (faint lines, no fills)
      float a0 = (1.0 - IS(${PJ.bgFill}) - IS(${PJ.mediaFill}) - IS(${PJ.button}) * 0.7) * 0.42 * reveal + drawHead * 0.6;
      alpha = mix(a0 * uBoard, a1, m) + flash * 1.6;
      acc = mix(aTint * 0.6, aTint, m) + flash * 0.8;
      size = (1.0 - (IS(${PJ.bgFill}) + IS(${PJ.mediaFill})) * 0.3) * mix(0.8, 1.0, m) * (1.0 + flash * 0.8);
      // in the exploded view the back layers dim a little, so the depth reads
      alpha *= 1.0 - uSpread * (4.0 - L) * 0.08;
      // a scan line running down the standing screen
      float scanY = ${(SCREEN.y + SCREEN.h / 2).toFixed(2)} - fract(uTime * 0.18) * ${(SCREEN.h + 0.4).toFixed(2)};
      float scan = exp(-pow((p.y - scanY) / 0.12, 2.0)) * m;
      alpha += scan * 0.5 * step(0.01, alpha);
      size *= 1.0 + scan * 0.4;
    }

    if (isLink > 0.5) {
      // dotted lines at the corners, joining the back layer to the front in the exploded view
      float z = mix(-2.0, 2.0, aLayer) * ${GAP.toFixed(2)} * uSpread;
      p = center + turn(vec3(position.xy, z), uYaw);
      alpha = 0.55 * smoothstep(0.15, 0.6, uSpread) * step(0.5, fract(aLayer * 18.0)) * step(0.999, uBuild);
      acc = 0.4;
      size = 0.8;
    }

    if (isCard > 0.5) {
      // the gallery ring: cards round the screen, the near ones hidden behind it
      float a = aLayer * ${((Math.PI * 2) / GALLERY).toFixed(4)} + uRing + 0.39;
      vec3 cp = vec3(sin(a) * 5.15, ${SCREEN.y.toFixed(2)} - 0.25 + sin(a * 2.0 + aLayer) * 0.35, cos(a) * 3.0 - 1.9);
      p = cp + position;
      float near = 1.0 - smoothstep(-0.9, 0.6, cp.z);
      float far = mix(0.35, 1.0, smoothstep(-4.9, -1.5, cp.z));
      float base = IS(${PJ.cardEdge}) * 0.75 + IS(${PJ.cardBody}) * 0.09 + IS(${PJ.cardInk}) * 0.95;
      alpha = base * near * far * mix(0.5, 1.15, uGallery);
      size = 0.9 - IS(${PJ.cardBody}) * 0.25;
    }

    // Glitch: a slice jumps sideways, with an orange split
    float slice = step(abs(p.y - uGlitchY), 0.2) * uGlitch;
    p.x += slice * (0.3 * sin(uTime * 90.0) + (aSeed - 0.5) * 0.25);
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
    // Capped: bursting dots can fly right up to the camera, and an uncapped size there made
    // thousands of huge glowing dots, a frame heavy enough to crash Safari's graphics (black page).
    gl_PointSize = min(uSize * size * (0.55 + aSeed * 0.9) * (1.0 + glow * 1.1 + wave * 1.2) / max(-mv.z, 2.0), uSize * 0.75);
    // nearly blown away and faded: don't draw these dots at all
    if (uExplode > 0.9) { gl_PointSize = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
    vAccent = clamp(acc, 0.0, 1.0);
    vAlpha = (alpha + (glow * 1.4 + min(wave, 1.0) * 1.8) * step(0.01, alpha) + slice * 0.3 * step(0.01, alpha)) * (1.0 - uExplode);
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
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
const span = (t: number, [a, b]: number[]) => ease((t - a) / (b - a))

export function DottedProjects({ visible, color, dark }: { visible: boolean; color: string; dark: boolean }) {
  const group = useRef<Group>(null)
  const inner = useRef<Group>(null)
  const { gl, camera, raycaster } = useThree()
  // The code and heading are drawn with the site's fonts, so build once they're ready
  const [shape, setShape] = useState<ProjectsShape | null>(null)
  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => live && setShape(buildProjects()))
    return () => {
      live = false
    }
  }, [])

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uDraw: { value: 0 },
          uBoard: { value: 1 },
          uBuild: { value: 0 },
          uSpread: { value: 0 },
          uYaw: { value: 0 },
          uRing: { value: 0 },
          uGallery: { value: 0 },
          uGlitch: { value: 0 },
          uGlitchY: { value: 4 },
          uSize: { value: 60 },
          uExplode: { value: 1 },
          uAspect: { value: 1 },
          uMouse: { value: new Vector2(9, 9) },
          uMouseOn: { value: 0 },
          uWaves: {
            value: Array.from({ length: WAVES }, () => new Vector3(0, 0, 99)),
          },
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
    return rayHitsProjects(tmp.ray.origin, tmp.ray.direction)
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
  const glitch = useRef({ next: 4, until: 0 })
  // The loop restarts each time the slide comes on screen; sounds on the first pass only
  const loop = useRef({
    clock: 0,
    pass: 0,
    ring: 0,
    played: new Set<string>(),
  })
  const wasVisible = useRef(false)

  useFrame(({ clock, pointer, size }, dt) => {
    const u = material.uniforms
    const now = clock.elapsedTime
    u.uTime.value = now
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

    const L = loop.current
    if (visible && !wasVisible.current) Object.assign(L, { clock: 0, pass: 0, played: new Set<string>() })
    wasVisible.current = visible
    if (visible) {
      L.clock += dt
      if (L.clock > T.loop) {
        L.clock = 0
        L.pass++
        L.played = new Set<string>()
      }
    }
    const t = L.clock
    const once = (key: string, fn: () => void) => {
      if (!visible || L.played.has(key)) return
      L.played.add(key)
      if (L.pass === 0) fn()
    }

    // 1. blueprint (drawn on the first pass; after that it's already there)
    u.uDraw.value = L.pass === 0 ? ease(t / T.draw) : 1
    // 2. build, and 5. fold back down
    u.uBuild.value = t < T.fold[0] ? span(t, T.build) : 1 - span(t, T.fold)
    u.uBoard.value = 1 - 0.75 * u.uBuild.value
    for (let i = 0; i < LAYERS; i++) {
      const at = T.build[0] + landAt(i) * (T.build[1] - T.build[0]) * 0.92
      if (t > at && t < T.fold[0]) once(`land${i}`, () => playMapStep(i, 1))
    }
    // 3. exploded view
    const open = t < T.close[0] ? span(t, T.spread) : 1 - span(t, T.close)
    u.uSpread.value = open
    u.uYaw.value = open * 0.85 + Math.sin(now * 0.4) * 0.1
    if (t > T.spread[0]) once('open', () => playScrollAir(1))
    if (t > T.close[0]) once('close', () => playScrollAir(-1))
    // 4. gallery: one step round
    const step = span(t, T.gallery)
    u.uRing.value = L.ring + (step * Math.PI * 2) / GALLERY
    u.uGallery.value = Math.sin(step * Math.PI)
    if (t > T.gallery[0]) once('gallery', () => playMapStep(7, 1))
    if (t >= T.gallery[1] && !L.played.has('ringDone')) {
      L.played.add('ringDone')
      L.ring += (Math.PI * 2) / GALLERY
    }

    // a glitch every few seconds
    const G = glitch.current
    if (now > G.next) {
      G.until = now + 0.12 + Math.random() * 0.12
      G.next = now + 3 + Math.random() * 3.5
      u.uGlitchY.value = SCREEN.y + (Math.random() * 2 - 1) * 1.6
    }
    u.uGlitch.value = now < G.until ? 1 : 0

    if (visible && frame.current++ % 3 === 0) {
      tmp.ndc.set(pointer.x, pointer.y)
      hovering.current = overScene(tmp.ndc)
    }
    ;(u.uMouse.value as Vector2).lerp(pointer, 1 - Math.exp(-14 * dt))
    u.uMouseOn.value = damp(u.uMouseOn.value, hovering.current && visible ? 1 : 0, 5, dt)
  })

  return (
    <group ref={group}>
      <group ref={inner} position={[0, SCREEN.y * (1 - SCALE), Z]} rotation={[TILT, 0, 0]} scale={SCALE}>
        {shape && (
          <points material={material} frustumCulled={false} renderOrder={-1}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[shape.positions, 3]} />
              <bufferAttribute attach="attributes-aKind" args={[shape.kind, 1]} />
              <bufferAttribute attach="attributes-aLayer" args={[shape.layer, 1]} />
              <bufferAttribute attach="attributes-aTint" args={[shape.tint, 1]} />
              <bufferAttribute attach="attributes-aSeed" args={[shape.seeds, 1]} />
              <bufferAttribute attach="attributes-aDir" args={[shape.dirs, 3]} />
            </bufferGeometry>
          </points>
        )}
      </group>
    </group>
  )
}
