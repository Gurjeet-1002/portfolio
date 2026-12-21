import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AdditiveBlending, Color, Group, NormalBlending, Ray, ShaderMaterial, Vector2, Vector3 } from 'three'
import type { TechTag, TerminalLine } from '../content'
import { playKeyTick, playRipple } from '../sound/sound'
import { buildTerminal, cursorAt, KIND, orbitChip, rayHitsTerminal, TERM, type ChipBox, type TerminalShape } from './terminalShape'

/**
 * The TECH STACK slide's dotted scene: a 3D terminal window made of dots, floating behind the letters,
 * that types out Gurjeet's stack. The prompt is orange, commands type themselves letter by letter
 * with a block cursor, their output appears, and when the session is done it holds, clears and
 * types again. A soft scan line sweeps down the screen.
 *
 * It reacts exactly like the portrait and the JOURNEY mountain:
 * - Dots near the cursor glow (brighter, bigger, pushed out a little).
 * - A tap on the window sends a wave of light out from that spot, with the same water-drop sound.
 * - Gathers from dust when the slide comes on screen, and blows apart when you leave.
 * While it types (the first time round each visit) each key makes a soft tick.
 */

const ACCENT = '#ff5b1f'
const GLOW_RADIUS = 0.2
const WAVES = 3
const WAVE_SPEED = 0.75
const WAVE_LIFE = 2.2
/** The window leans back a little, like a screen on a desk */
const TILT = -0.1
/** and stands this far behind the letters */
const Z = -2.4
/** Most tags there can be (size of the shader's light-up array) */
const MAX_TAGS = 12

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uClock;      // seconds into the typing loop
  uniform float uClear;      // 0..1: the typed text fading out before the loop starts again
  uniform vec2 uCursor;      // where the cursor block is (window space)
  uniform float uCursorOn;   // 0..1
  uniform float uSize;
  uniform float uExplode;
  uniform float uAspect;
  uniform vec2 uMouse;
  uniform float uMouseOn;
  uniform vec3 uWaves[${WAVES}];
  uniform float uHot[${MAX_TAGS}]; // how lit up each tag is (its command just ran)
  uniform vec3 uChipPos[${MAX_TAGS}]; // where each tag is on its orbit right now
  attribute float aChip;           // which tag this dot belongs to, -1 = the window
  attribute vec3 aCenter;          // where this dot's tag was built
  attribute float aSeed;
  attribute vec3 aDir;
  attribute float aKind;
  attribute float aAppear;
  attribute float aTint;
  varying float vAlpha;
  varying float vAccent;

  void main() {
    vec3 p = position;
    float t = uTime * (0.6 + aSeed * 0.8) + aSeed * 40.0;
    p += vec3(sin(t), cos(t * 1.3), sin(t * 0.7)) * 0.006;

    #define IS(k) (1.0 - step(0.5, abs(aKind - float(k))))
    float isScreen = IS(${KIND.screen});
    float isFrame = IS(${KIND.frame});
    float isBar = IS(${KIND.bar});
    float isLight = IS(${KIND.light});
    float isText = IS(${KIND.text});
    float isCursor = IS(${KIND.cursor});
    float isBack = IS(${KIND.back});
    float isChipEdge = IS(${KIND.chipEdge});
    float isChipBody = IS(${KIND.chipBody});
    float isChipText = IS(${KIND.chipText});
    float isChipLight = IS(${KIND.chipLight});
    float isChipPin = IS(${KIND.chipPin});
    float isChip = step(-0.5, aChip);

    // This dot's tag: how lit up it is, and where it is on its orbit
    float hot = 0.0;
    vec3 chipPos = vec3(0.0);
    for (int i = 0; i < ${MAX_TAGS}; i++) {
      float me = 1.0 - step(0.5, abs(aChip - float(i)));
      hot += uHot[i] * me;
      chipPos += uChipPos[i] * me;
    }
    float ph = aChip * 1.7;

    // Tags orbit the terminal (moved as a whole, still facing the camera), and come forward when their command runs
    p += isChip * (chipPos - aCenter);
    p.z += isChip * hot * 0.4;
    // Going round the back they dim, so they never clutter the screen's text
    float behind = mix(0.28, 1.0, smoothstep(-1.6, 0.8, chipPos.z));

    // Typed text: shown once the loop clock passes its moment; it pops in with a flash
    float typed = aAppear < 0.0 ? 1.0 : step(aAppear, uClock) * (1.0 - uClear);
    float since = uClock - aAppear;
    float flash = aAppear < 0.0 ? 0.0 : exp(-max(since, 0.0) * 5.0) * step(0.0, since);
    p.z += isText * flash * 0.25;

    // The cursor block moves to where the next character goes
    p.xy += isCursor * uCursor;

    // A soft scan line sweeping down the screen
    float scanY = ${(TERM.bottom + TERM.h).toFixed(2)} - fract(uTime * 0.12) * ${(TERM.h + 0.6).toFixed(2)};
    float scan = exp(-pow((position.y - scanY) / 0.18, 2.0)) * (isScreen + isText * 0.6 * typed); // (never shows text that isn't typed yet)

    // The three title-bar lights breathe
    float breathe = isLight * (0.5 + 0.5 * sin(uTime * 2.0 + position.x * 9.0));

    // Where this dot is on screen, for the cursor glow and the tap waves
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

    // Explode, like the portrait
    float e = uExplode * uExplode;
    p += aDir * e * (2.5 + aSeed * 6.0);
    float a = e * (aSeed - 0.5) * 2.0;
    p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float big = 1.0;
    big *= 1.0 - isScreen * 0.3 - isBack * 0.35;
    big *= 1.0 + isText * 0.25 + isCursor * 0.35 + isLight * 0.4 + isFrame * 0.1;
    big *= 1.0 - isChipBody * 0.35 + isChipText * 0.15 + isChipLight * 0.5 + hot * 0.3;
    // Capped: bursting dots can fly right up to the camera, and an uncapped size there made
    // thousands of huge glowing dots, a frame heavy enough to crash Safari's graphics (black page).
    gl_PointSize = min(uSize * big * (0.55 + aSeed * 0.9) * (1.0 + flash * 1.5 + glow * 1.1 + wave * 1.2 + scan * 0.6) / max(-mv.z, 2.0), uSize * 0.75);
    // nearly blown away and faded: don't draw these dots at all
    if (uExplode > 0.9) { gl_PointSize = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }

    // Cursor: solid while typing, blinking while it waits
    float blink = uCursorOn;

    float sparkle = step(0.985, fract(aSeed * 91.7 + floor(uTime * 1.5) * 0.13));
    // Tags turn orange round the edges while their command runs
    vAccent = max(aTint, isChip * hot * (1.0 - isChipText * 0.7) * (1.0 - isChipBody * 0.5));
    float lightBlink = 0.5 + 0.5 * sin(uTime * 2.6 + ph * 2.0);
    float base = 0.0;
    base += isScreen * (0.1 + sparkle * 0.35);
    base += isBack * 0.07;
    base += isFrame * 0.75;
    base += isBar * 0.22;
    base += isLight * (1.0 + breathe * 0.9);
    base += isText * typed * (1.05 + flash * 2.5);
    base += isCursor * blink * 1.8;
    base += isChipEdge * 0.8 + isChipBody * 0.13 + isChipText * 1.15 + isChipPin * 0.45;
    base += isChipLight * (0.9 + lightBlink * 0.8);
    base += isChip * hot * (0.6 + isChipLight * 1.8);
    vAlpha = mix(1.0, behind, isChip) * (base + scan * 0.7 + (glow * 1.4 + min(wave, 1.0) * 1.8) * (1.0 - isCursor * (1.0 - blink)) * (1.0 - isText * (1.0 - typed))) * (1.0 - uExplode);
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

export function DottedTerminal({
  visible,
  color,
  dark,
  lines,
  tags,
}: {
  visible: boolean
  color: string
  dark: boolean
  lines: TerminalLine[]
  tags: TechTag[]
}) {
  const group = useRef<Group>(null)
  const inner = useRef<Group>(null) // the window itself, placed and tilted
  const { gl, camera, raycaster } = useThree()

  // The text is drawn with the site's mono font, so build once the fonts are ready
  const [shape, setShape] = useState<TerminalShape | null>(null)
  // The tags' boxes where they are right now on their orbits (for hover and tap)
  const liveChips = useRef<ChipBox[]>([])
  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => live && setShape(buildTerminal(lines, tags)))
    return () => {
      live = false
    }
  }, [lines, tags])

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uClock: { value: 0 },
          uClear: { value: 0 },
          uCursor: { value: new Vector2() },
          uCursorOn: { value: 0 },
          uSize: { value: 60 },
          uExplode: { value: 1 },
          uAspect: { value: 1 },
          uMouse: { value: new Vector2(9, 9) },
          uMouseOn: { value: 0 },
          uWaves: { value: Array.from({ length: WAVES }, () => new Vector3(0, 0, 99)) },
          uHot: { value: new Array(MAX_TAGS).fill(0) },
          uChipPos: { value: Array.from({ length: MAX_TAGS }, () => new Vector3()) },
          uColor: { value: new Color(color) },
          uAccent: { value: new Color(ACCENT) },
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  /** Is this screen point (-1..1) over the window? */
  const tmp = useMemo(() => ({ ray: new Ray(), ndc: new Vector2() }), [])
  const overWindow = (ndc: Vector2) => {
    const g = inner.current
    if (!g) return false
    raycaster.setFromCamera(ndc, camera)
    tmp.ray.copy(raycaster.ray).applyMatrix4(g.matrixWorld.clone().invert())
    return rayHitsTerminal(tmp.ray.origin, tmp.ray.direction, liveChips.current)
  }

  // Tap on the window → a wave from there and the water-drop sound
  const visibleRef = useRef(visible)
  visibleRef.current = visible
  useEffect(() => {
    const canvas = gl.domElement
    const onDown = (e: PointerEvent) => {
      if (!visibleRef.current) return
      const rect = canvas.getBoundingClientRect()
      const ndc = new Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      if (!overWindow(ndc)) return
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
  // The typing loop: restarts each time the slide comes on screen. Key ticks only on the first pass.
  const loop = useRef({ clock: 0, pass: 0, lastKey: -1 })
  const wasVisible = useRef(false)
  const prevClock = useRef(0)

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

    if (!shape) return

    // Typing
    const L = loop.current
    if (visible && !wasVisible.current) Object.assign(L, { clock: 0, pass: 0, lastKey: -1 })
    wasVisible.current = visible
    if (visible) {
      L.clock += dt
      if (L.clock > shape.loop) {
        L.clock = 0
        L.pass++
      }
    }
    // Move the tags round their orbits
    const pos = u.uChipPos.value as Vector3[]
    liveChips.current = shape.chips.map((c, i) => {
      const o = orbitChip(i, shape.chips.length, clock.elapsedTime)
      pos[i].set(o.x, o.y, o.z)
      return { ...c, x: o.x, y: o.y, z: o.z }
    })

    // Each command lights up its tags as its output appears; the glow fades over a couple of seconds
    const hot = u.uHot.value as number[]
    for (let i = 0; i < hot.length; i++) hot[i] *= Math.exp(-0.9 * dt)
    for (const ev of shape.events) {
      if (prevClock.current < ev.t && L.clock >= ev.t) for (const c of ev.chips) hot[c] = 1
    }
    prevClock.current = L.clock
    u.uClock.value = L.clock
    // the text fades out over the last half second of the hold, then the loop starts again
    u.uClear.value = Math.min(1, Math.max(0, (L.clock - (shape.loop - 0.5)) / 0.5))
    const cur = cursorAt(shape, L.clock)
    ;(u.uCursor.value as Vector2).set(cur.x, cur.y)
    const blinkOn = cur.typing || Math.sin(clock.elapsedTime * 6.5) > -0.2
    u.uCursorOn.value = cur.shown && blinkOn && u.uClear.value < 0.5 ? 1 : 0
    // a soft key tick for each typed character (first pass only, so it never nags)
    if (visible && L.pass === 0 && cur.index !== L.lastKey && cur.typing) {
      if (L.lastKey >= 0) playKeyTick()
      L.lastKey = cur.index
    }

    // Cursor glow, only while the cursor is over the window
    if (visible && frame.current++ % 3 === 0) {
      tmp.ndc.set(pointer.x, pointer.y)
      hovering.current = overWindow(tmp.ndc)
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
              <bufferAttribute attach="attributes-position" args={[shape.positions, 3]} />
              <bufferAttribute attach="attributes-aSeed" args={[shape.seeds, 1]} />
              <bufferAttribute attach="attributes-aDir" args={[shape.dirs, 3]} />
              <bufferAttribute attach="attributes-aKind" args={[shape.kind, 1]} />
              <bufferAttribute attach="attributes-aAppear" args={[shape.appear, 1]} />
              <bufferAttribute attach="attributes-aTint" args={[shape.accent, 1]} />
              <bufferAttribute attach="attributes-aChip" args={[shape.chip, 1]} />
              <bufferAttribute attach="attributes-aCenter" args={[shape.center, 3]} />
            </bufferGeometry>
          </points>
        )}
      </group>
    </group>
  )
}
