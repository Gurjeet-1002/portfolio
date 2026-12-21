import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'motion/react'
import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react'
import type { Stop } from '../content'
import { playMapStep } from '../sound/sound'
import { CONTENT_AT, EASE, PopPanel, Rise } from './PopPanel'

/**
 * The journey as a little map: a tall board lying tilted like a map on a table, with a path that
 * zigzags down it (left, right, left, right...) and a stop at every corner.
 * - On the JOURNEY slide it sits on the right as a card; its whole path draws itself when the slide opens.
 * - Click it and it opens in a panel on the left. There only the starting point is shown at first;
 *   every scroll (or arrow key, or swipe) sends the orange line down to the next stop, which then
 *   appears, lights up and tells its story, with a note one step higher each stop.
 */

// The board is 310 × 470. The stops zigzag down it, labels on the outer side of each dot.
const W = 310
const H = 470
const LEFT_X = 108
const RIGHT_X = 200
const POINTS: [number, number][] = Array.from({ length: 8 }, (_, i) => [i % 2 === 0 ? LEFT_X : RIGHT_X, 45 + i * 52])
// After the last stop the road carries on downwards, still to be walked
const OPEN_END: [number, number] = [LEFT_X + 10, H - 22]

/** Distance along the path to each stop. */
const ALONG = POINTS.reduce<number[]>((acc, p, i) => {
  if (i === 0) return [0]
  const [x0, y0] = POINTS[i - 1]
  return [...acc, acc[i - 1] + Math.hypot(p[0] - x0, p[1] - y0)]
}, [])
const TOTAL = ALONG[ALONG.length - 1]
const PATH = 'M ' + POINTS.map(([x, y]) => `${x} ${y}`).join(' L ')
const LAST = POINTS.length - 1

const isLeft = (i: number) => POINTS[i][0] === LEFT_X

function MapBoard({
  stops,
  reached,
  big,
  reveal,
  onPick,
  layer,
  className = 'block h-auto w-full',
}: {
  stops: Stop[]
  /** The last stop reached (the line is drawn up to it); -1 = nothing yet */
  reached: number
  big?: boolean
  /** Hide what hasn't been reached yet: only the stops walked so far, and a hint of the road ahead */
  reveal?: boolean
  onPick?: (i: number) => void
  /** The board and roads lie flat; the stops are drawn in their own layer that floats above it */
  layer: 'base' | 'stops'
  className?: string
}) {
  const drawn = reached < 0 ? 0 : ALONG[Math.min(reached, LAST)]
  const titleSize = big ? 13 : 11
  const noteSize = big ? 9.5 : 8.5
  const id = big ? 'big' : 'small'
  // In reveal mode a stop appears once the line has nearly reached it
  const shown = (i: number) => !reveal || i <= reached
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`overflow-visible ${className}`}
      style={{ pointerEvents: layer === 'base' ? 'none' : undefined }}
    >
      {layer === 'base' && (
      <>
      {/* The board: a faint grid in a frame, like the room around it */}
      <defs>
        <pattern id={`grid-${id}`} width="15" height="15" patternUnits="userSpaceOnUse">
          <path d="M 15 0 L 0 0 0 15" fill="none" stroke="rgba(242,242,240,0.07)" strokeWidth="0.6" />
        </pattern>
        <filter id={`glow-${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="8" fill="rgba(11,11,12,0.85)" stroke="rgba(242,242,240,0.18)" />
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="8" fill={`url(#grid-${id})`} />

      {/* The road, faint and dotted. In reveal mode only the next stretch shows: a hint of where it goes. */}
      {POINTS.slice(0, -1).map(([x, y], i) => (
        <path
          key={i}
          d={`M ${x} ${y} L ${POINTS[i + 1][0]} ${POINTS[i + 1][1]}`}
          fill="none"
          stroke="rgba(242,242,240,0.25)"
          strokeWidth="1.2"
          strokeDasharray="2 4"
          strokeLinecap="round"
          opacity={!reveal || i <= reached ? 1 : 0}
          style={{ transition: 'opacity 0.6s ease 0.5s' }}
        />
      ))}
      {/* ...and on past the last stop: still being written */}
      <g opacity={!reveal || reached >= LAST ? 1 : 0} style={{ transition: 'opacity 0.6s ease 0.6s' }}>
        <path
          d={`M ${POINTS[LAST].join(' ')} L ${OPEN_END.join(' ')}`}
          fill="none"
          stroke="rgba(255,91,31,0.5)"
          strokeWidth="1.2"
          strokeDasharray="2 4"
        />
        <text x={OPEN_END[0] + 5} y={OPEN_END[1] + 4} fontSize="12" fill="#ff5b1f">
          …
        </text>
      </g>

      {/* The walked road: orange, growing stop by stop. A blurred copy under it makes it glow. */}
      {[true, false].map((isGlow) => (
        <path
          key={String(isGlow)}
          d={PATH}
          fill="none"
          stroke="#ff5b1f"
          strokeWidth={isGlow ? 4 : 1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={isGlow ? 0.55 : 1}
          filter={isGlow ? `url(#glow-${id})` : undefined}
          strokeDasharray={TOTAL}
          strokeDashoffset={TOTAL - drawn}
          style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      ))}

      {/* Where each pin stands: a soft orange footprint on the board under the floating stop */}
      {POINTS.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r="5"
          fill="#ff5b1f"
          filter={`url(#glow-${id})`}
          opacity={shown(i) ? (i <= reached ? 0.6 : 0.25) : 0}
          style={{ transition: 'opacity 0.5s ease 0.35s' }}
        />
      ))}
      </>
      )}

      {/* The stops (floating layer) */}
      {layer === 'stops' && POINTS.map(([x, y], i) => {
        const done = i <= reached
        const here = i === reached
        const left = isLeft(i)
        const lx = left ? x - 14 : x + 14
        const visible = shown(i)
        return (
          <g
            key={i}
            onClick={onPick && visible ? () => onPick(i) : undefined}
            opacity={visible ? 1 : 0}
            style={{
              cursor: onPick && visible ? 'pointer' : undefined,
              transition: 'opacity 0.5s ease 0.45s',
            }}
          >
            {/* the current stop pulses */}
            {here && (
              <circle cx={x} cy={y} r="5" fill="none" stroke="#ff5b1f" strokeWidth="1">
                <animate attributeName="r" from="5" to="16" dur="1.6s" repeatCount="indefinite" />
                <animate attributeName="opacity" from="0.9" to="0" dur="1.6s" repeatCount="indefinite" />
              </circle>
            )}
            {/* a bigger invisible target, easier to click */}
            {onPick && <circle cx={x} cy={y} r="16" fill="transparent" />}
            <circle
              cx={x}
              cy={y}
              r={here ? 6 : 4.5}
              fill={done ? '#ff5b1f' : '#0b0b0c'}
              stroke={done ? '#ff5b1f' : 'rgba(242,242,240,0.55)'}
              strokeWidth="1.2"
              style={{ transition: 'all 0.5s ease' }}
            />
            <text
              x={lx}
              y={y - 1}
              textAnchor={left ? 'end' : 'start'}
              fontSize={titleSize}
              fill={done ? '#f2f2f0' : 'rgba(242,242,240,0.45)'}
              fontFamily="Inter Tight Variable, system-ui, sans-serif"
              fontWeight={here ? 600 : 500}
              style={{ transition: 'fill 0.5s ease' }}
            >
              {stops[i]?.title}
            </text>
            <text
              x={lx}
              y={y + noteSize + 2}
              textAnchor={left ? 'end' : 'start'}
              fontSize={noteSize}
              fill={done ? '#ff5b1f' : 'rgba(242,242,240,0.3)'}
              fontFamily="JetBrains Mono Variable, monospace"
              style={{ transition: 'fill 0.5s ease' }}
            >
              {stops[i]?.note}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/** How many thin slices make up the board's thickness */
const SLICES = 10

type Tilt = { x: number; z: number; y: number }

/**
 * The map as a real 3D object: a thick board in perspective, the road printed on it, and every stop
 * a glowing pin standing up off the surface on a little stem. It leans towards the cursor, a light
 * sheen follows the cursor across it, and its shadow floats underneath. Pins grow up out of the
 * board as they are revealed.
 */
function Board3D({
  stops,
  reached,
  big,
  reveal,
  onPick,
  base,
  hover: hoverTilt,
  fit,
}: {
  stops: Stop[]
  reached: number
  big?: boolean
  reveal?: boolean
  onPick?: (i: number) => void
  /** Resting angle */
  base: Tilt
  /** Angle while hovered (optional) */
  hover?: Tilt
  /** Size by the container's width (card) or height (panel) */
  fit: 'width' | 'height'
}) {
  const [hovered, setHovered] = useState(false)
  const tilt = hovered && hoverTilt ? hoverTilt : base

  // Cursor position over the map, -0.5..0.5, eased with a spring
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 140, damping: 18 })
  const sy = useSpring(my, { stiffness: 140, damping: 18 })
  // The resting angle eases too, so hovering the card lifts it smoothly
  const bx = useSpring(base.x, { stiffness: 90, damping: 16 })
  const bz = useSpring(base.z, { stiffness: 90, damping: 16 })
  const by = useSpring(base.y, { stiffness: 90, damping: 16 })
  useEffect(() => {
    bx.set(tilt.x)
    bz.set(tilt.z)
    by.set(tilt.y)
  }, [tilt.x, tilt.z, tilt.y, bx, bz, by])

  const rotateX = useTransform([bx, sy], ([b, v]: number[]) => b - v * 20)
  const rotateY = useTransform(sx, (v) => v * 26)
  const gx = useTransform(sx, (v) => (v + 0.5) * 100)
  const gy = useTransform(sy, (v) => (v + 0.5) * 100)
  const glare = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.13), rgba(255,91,31,0.05) 30%, transparent 60%)`

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    mx.set((e.clientX - r.left) / r.width - 0.5)
    my.set((e.clientY - r.top) / r.height - 0.5)
  }
  const onLeave = () => {
    mx.set(0)
    my.set(0)
    setHovered(false)
  }

  const shown = (i: number) => !reveal || i <= reached
  // How high the stops float above the board, in px
  const LIFT = big ? 38 : 22
  const sizing = fit === 'width' ? 'w-full' : 'mx-auto h-full w-fit'

  return (
    <div
      className={`[perspective:1100px] ${fit === 'height' ? 'h-full' : ''}`}
      onPointerMove={onMove}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={onLeave}
    >
      <motion.div
        className={`relative origin-bottom ${sizing}`}
        style={{ rotateX, rotateY, rotateZ: bz, y: by, transformStyle: 'preserve-3d' }}
      >
        {/* Its shadow on the "table", floating below */}
        <div
          className={`pointer-events-none absolute inset-3 rounded-2xl blur-2xl transition-colors duration-700 ${hovered ? 'bg-accent/25' : 'bg-black/80'}`}
          style={{ transform: 'translateZ(-40px)' }}
        />
        {/* Thickness: thin slices stacked under the board, the edge lit orange at the bottom */}
        {Array.from({ length: SLICES }, (_, k) => (
          <div
            key={k}
            className="pointer-events-none absolute inset-0 rounded-lg border"
            style={{
              transform: `translateZ(${-(k + 1) * 1.8}px)`,
              background: '#121213',
              borderColor: k === SLICES - 1 ? 'rgba(255,91,31,0.55)' : 'rgba(242,242,240,0.12)',
            }}
          />
        ))}

        {/* The board surface with the road on it */}
        <MapBoard
          stops={stops}
          reached={reached}
          big={big}
          reveal={reveal}
          layer="base"
          className={fit === 'width' ? 'relative block h-auto w-full' : 'relative block h-full w-auto'}
        />

        {/* Stems: each stop stands up off the board on a thin glowing line */}
        {POINTS.map(([x, y], i) => (
          <div
            key={i}
            className="pointer-events-none absolute"
            style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, transformStyle: 'preserve-3d' }}
          >
            <div
              style={{
                position: 'absolute',
                left: -1,
                top: 0,
                width: 2,
                boxShadow: '0 0 6px rgba(255,91,31,0.8)',
                height: LIFT,
                background: 'linear-gradient(rgba(255,91,31,0.15), #ff5b1f)',
                transformOrigin: 'top',
                transform: `rotateX(90deg) scaleY(${shown(i) ? 1 : 0})`,
                transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.35s',
              }}
            />
          </div>
        ))}

        {/* The stops, floating above the board */}
        <div className="absolute inset-0" style={{ transform: `translateZ(${LIFT}px)` }}>
          <MapBoard
            stops={stops}
            reached={reached}
            big={big}
            reveal={reveal}
            onPick={onPick}
            layer="stops"
            className="block h-full w-full"
          />
        </div>

        {/* Light sheen that follows the cursor across the board */}
        <motion.div
          className="pointer-events-none absolute inset-0 rounded-lg mix-blend-screen"
          style={{ background: glare, transform: 'translateZ(1px)' }}
        />
      </motion.div>
    </div>
  )
}

/** The small tilted map on the right of the JOURNEY slide. Click to open it. */
export function JourneyMapCard({ stops, onOpen }: { stops: Stop[]; onOpen: () => void }) {
  // The path draws itself once the slide has come in
  const [reached, setReached] = useState(-1)
  useEffect(() => {
    const t = window.setTimeout(() => setReached(stops.length - 1), 700)
    return () => clearTimeout(t)
  }, [stops.length])

  return (
    <button
      onClick={onOpen}
      aria-label="Open the journey map"
      className="group block w-full cursor-pointer text-left"
    >
      <div className="mb-2 flex items-center justify-between font-mono text-[10px]">
        <span className="text-muted">Journey map</span>
        <span className="text-accent opacity-70 transition-opacity group-hover:opacity-100">Click to explore ↗</span>
      </div>
      {/* Lying tilted like a map on a table; it sits up a little and follows the cursor when you hover it */}
      <Board3D
        stops={stops}
        reached={reached}
        base={{ x: 38, z: -6, y: 0 }}
        hover={{ x: 18, z: -2, y: -8 }}
        fit="width"
      />
    </button>
  )
}

/**
 * The open journey map, in a panel on the left (the small map stays visible on the right).
 * Scroll, arrow keys or swipe to walk the path one stop at a time; click a stop to jump to it.
 */
export function JourneyMapPanel({ open, onClose, stops }: { open: boolean; onClose: () => void; stops: Stop[] }) {
  const [step, setStep] = useState(0)
  const last = stops.length - 1
  const ready = useRef(false) // no walking until the panel has opened
  const lastMove = useRef(0)
  const wheel = useRef(0)

  // Each time it opens: back to the start, and the first stop lights up once the panel is in
  useEffect(() => {
    if (!open) return
    ready.current = false
    setStep(-1)
    const t = window.setTimeout(() => {
      ready.current = true
      setStep(0)
    }, CONTENT_AT * 1000)
    return () => clearTimeout(t)
  }, [open])

  const stepRef = useRef(step)
  stepRef.current = step
  const go = (to: number) => {
    if (!ready.current) return
    const cur = stepRef.current
    const next = Math.max(0, Math.min(last, to))
    if (next === cur) return
    playMapStep(next, next > cur ? 1 : -1)
    stepRef.current = next
    setStep(next)
  }

  // Scroll: one stop per flick (a short pause between steps, so one scroll doesn't skip several)
  const onWheel = (e: WheelEvent) => {
    const now = performance.now()
    if (now - lastMove.current < 550) return
    wheel.current += e.deltaY
    if (Math.abs(wheel.current) < 40) return
    lastMove.current = now
    go(stepRef.current + (wheel.current > 0 ? 1 : -1))
    wheel.current = 0
  }

  // Keys and swipes
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowRight', ' ', 'PageDown'].includes(e.key)) {
        e.preventDefault()
        go(stepRef.current + 1)
      }
      if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) {
        e.preventDefault()
        go(stepRef.current - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const touchY = useRef(0)

  const stop = stops[Math.max(0, step)]

  return (
    <PopPanel
      open={open}
      onClose={onClose}
      label="Journey map"
      className="top-[9vh] right-3 bottom-[11vh] left-3 md:left-6 md:right-[max(23rem,27vw)]"
    >
      <div
        className="relative flex h-full flex-col px-6 py-7 md:px-10 md:py-8"
        onWheel={onWheel}
        onTouchStart={(e) => (touchY.current = e.touches[0].clientY)}
        onTouchEnd={(e) => {
          const dy = touchY.current - e.changedTouches[0].clientY
          if (Math.abs(dy) > 40) go(stepRef.current + (dy > 0 ? 1 : -1))
        }}
      >
        <Rise i={0}>
          <p className="font-mono text-[10px] tracking-[0.25em] text-accent uppercase">Journey map</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
            2008 <span className="text-accent">—</span> now<span className="text-accent">…</span>
          </h2>
          <p className="mt-2 font-mono text-[11px] text-[#f2f2f0]/50">Scroll to walk the path · or use ← → · click a stop</p>
        </Rise>

        <div className="mt-4 grid min-h-0 flex-1 items-center gap-10 lg:grid-cols-[auto_1fr]">
          {/* The big map, gently tilted, rising a little on hover */}
          <Rise i={1} className="h-full min-h-0">
            {/* Only the start shows at first; each step reveals the next stop, its pin growing up off the board */}
            <Board3D stops={stops} reached={step} big reveal onPick={go} base={{ x: 34, z: -3, y: 0 }} fit="height" />
          </Rise>

          {/* The story of the stop you're on */}
          <Rise i={2}>
            <div className="min-h-[11rem]">
              <AnimatePresence mode="wait">
                {step >= 0 && (
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.5, ease: EASE } }}
                    exit={{ opacity: 0, y: -12, filter: 'blur(4px)', transition: { duration: 0.2 } }}
                  >
                    <p className="font-mono text-[11px] text-[#f2f2f0]/45">
                      <span className="text-accent">{String(step + 1).padStart(2, '0')}</span> / {String(stops.length).padStart(2, '0')}
                    </p>
                    <p className="mt-2 text-2xl font-semibold tracking-tight">{stop.title}</p>
                    <p className="mt-1 font-mono text-xs text-accent">{stop.note}</p>
                    <p className="mt-3 text-sm leading-relaxed text-[#f2f2f0]/75">{stop.detail}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Progress: one bar per stop */}
            <div className="mt-6 flex gap-1.5">
              {stops.map((s, i) => (
                <button
                  key={s.title}
                  onClick={() => go(i)}
                  aria-label={`Go to ${s.title}`}
                  className={`h-1 flex-1 cursor-pointer rounded-full transition-colors duration-500 ${i <= step ? 'bg-accent' : 'bg-[#f2f2f0]/15 hover:bg-[#f2f2f0]/35'}`}
                />
              ))}
            </div>
            <p className="mt-3 font-mono text-[10px] text-[#f2f2f0]/40">
              {step >= last ? 'You’re up to date. The road keeps going…' : 'Scroll ↓ for the next stop'}
            </p>
          </Rise>
        </div>
      </div>
    </PopPanel>
  )
}
