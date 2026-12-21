import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, Color, Group, NormalBlending, ShaderMaterial, Vector3 } from 'three'
import { buildJourney, LANDMARKS, landmarkPositions, ME_ALONG } from './journeyShape'

/**
 * TRIAL: the JOURNEY slide's dotted scene, a mix of a map route and a mountain with a flag.
 * A round topographic map lies on the platform behind the letters; its back rises into mountains.
 * The route climbs from the start, past a checkpoint, to "You are here" (first year, low on the
 * mountain): that walked part is orange, with a glow that keeps walking up it into a pulsing "me".
 * Beyond, the route goes on as a faint dotted line to a white flag on the summit, not reached yet,
 * and a soft shimmer keeps running ahead up that path. Gathers like the portrait, and blows apart when you leave.
 */

const COUNT = 52000
const ACCENT = '#ff5b1f'

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform float uExplode;
  uniform float uMe;       // how far along the route "me" is (0..1)
  attribute float aSeed;
  attribute vec3 aDir;
  attribute float aShade;
  attribute float aKind;   // 0 terrain, 1 route, 2 pin, 3 flag cloth, 4 flag pole, 5 me, 6 me ripple
  attribute float aAlong;  // route: 0..1 from Ludhiana to the summit; flag: 0 at the pole, 1 at the end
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

    // Me: a ball that breathes, with a ring of light that keeps spreading from it
    float isMe = step(4.5, aKind) * step(aKind, 5.5);
    float meBeat = 0.5 + 0.5 * sin(uTime * 3.2);
    float isRing = step(5.5, aKind);
    float ringT = fract(uTime * 0.55 + aSeed * 0.04);
    float ang = aAlong * 6.2832;
    p.xz += isRing * vec2(cos(ang), sin(ang)) * (0.12 + ringT * 0.7);

    // Pins breathe
    float isPin = step(1.5, aKind) * step(aKind, 2.5);
    float breathe = isPin * (0.5 + 0.5 * sin(uTime * 2.4 + position.x * 3.0));

    // Explode, like the portrait
    float e = uExplode * uExplode;
    p += aDir * e * (2.5 + aSeed * 6.0);
    float a = e * (aSeed - 0.5) * 2.0;
    p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float big = aKind > 0.5 ? 1.35 : 1.0;
    big *= 1.0 - ahead * 0.15;          // the path ahead is a little finer
    big *= 1.0 + isMe * (0.4 + meBeat * 0.5);
    gl_PointSize = uSize * big * (0.55 + aSeed * 0.9) * (1.0 + pulse * 1.4 + lure * 0.8) / -mv.z;

    float sparkle = step(0.985, fract(aSeed * 91.7 + floor(uTime * 1.5) * 0.13));
    // Orange: the walked route, the pins and me. White: the path ahead and the flag (not reached yet).
    vAccent = (isRoute * walked + isPin + isMe + isRing) > 0.5 ? 1.0 : 0.0;
    vAccent = max(vAccent, ahead * 0.6); // the path ahead: a pale orange, the same route but not walked yet
    float base = 0.12 + aShade * 1.1 + sparkle * 0.5;                                  // terrain
    if (aKind > 0.5) base = 0.9 + pulse * 2.0 + breathe * 0.6;                         // route, pins, flag
    base = mix(base, 0.85 + lure * 1.8, ahead);                                        // the path ahead, faint
    base = mix(base, 1.6 + meBeat * 1.2, isMe);                                        // me
    base = mix(base, (1.0 - ringT) * 1.2, isRing);                                     // the spreading ring
    vAlpha = base * (1.0 - uExplode);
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
  const marks = useMemo(() => landmarkPositions(), [])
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
          uExplode: { value: 1 },
          uMe: { value: ME_ALONG },
          uColor: { value: new Color(color) },
          uAccent: { value: new Color(ACCENT) },
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  // Labels: plain DOM pills over the canvas, moved to their 3D spot every frame.
  const labels = useRef<{ el: HTMLDivElement; anchor: Vector3 }[]>([])
  useEffect(() => {
    const host = gl.domElement.parentElement
    if (!host) return
    const items = [
      { ...LANDMARKS.start, anchor: marks.start, flag: false },
      { ...LANDMARKS.checkpoint, anchor: marks.checkpoint, flag: false },
      { ...LANDMARKS.me, anchor: marks.me, flag: true },
      { ...LANDMARKS.peak, anchor: marks.peak, flag: false },
    ]
    labels.current = items.map((item) => {
      const el = document.createElement('div')
      el.className =
        'pointer-events-none absolute top-0 left-0 whitespace-nowrap rounded-full border bg-[#0b0b0c]/80 px-2 py-0.5 font-mono text-[10px] text-[#f2f2f0] opacity-0 backdrop-blur-sm transition-opacity duration-700 ' +
        (item.flag ? 'border-accent/50' : 'border-[#f2f2f0]/15')
      el.innerHTML = item.note ? `${item.title} <span class="text-accent">· ${item.note}</span>` : item.title
      host.appendChild(el)
      return { el, anchor: item.anchor }
    })
    return () => labels.current.forEach(({ el }) => el.remove())
  }, [gl, marks])

  const tmp = useMemo(() => new Vector3(), [])
  const shownRef = useRef(false)

  useFrame(({ clock, pointer, size, camera }, dt) => {
    const u = material.uniforms
    u.uTime.value = clock.elapsedTime
    u.uSize.value = 26 * gl.getPixelRatio() * (size.height / 800)
    u.uExplode.value = damp(u.uExplode.value, visible ? 0 : 1, visible ? 1.4 : 2.4, dt)
    ;(u.uColor.value as Color).lerp(new Color(color), 1 - Math.exp(-6 * dt))
    material.blending = dark ? AdditiveBlending : NormalBlending
    // The map turns gently towards the cursor
    const g = group.current
    if (g) g.rotation.y = damp(g.rotation.y, pointer.x * 0.18, 2.5, dt)

    // Labels follow their spot; they fade in once the dots have gathered, and out straight away on leaving.
    const show = visible && u.uExplode.value < 0.08
    for (const { el, anchor } of labels.current) {
      tmp.copy(anchor)
      if (g) g.localToWorld(tmp)
      tmp.project(camera)
      const x = ((tmp.x + 1) / 2) * size.width
      const y = ((1 - tmp.y) / 2) * size.height
      el.style.transform = `translate(${x}px, ${y - 6}px) translate(-50%, -100%)`
      if (show !== shownRef.current) el.style.opacity = show ? '1' : '0'
    }
    shownRef.current = show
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
