import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type WheelEvent } from 'react'
import type { Stop } from '../content'
import { playMapStep } from '../sound/sound'
import { CONTENT_AT, EASE, PopPanel, Rise } from './PopPanel'

/**
 * The journey as a little map: a square board lying tilted like a map on a table, with a path that
 * zigzags across it (left to right, down, right to left, down...) and a stop at every corner.
 * - On the JOURNEY slide it sits on the right as a small card; its path draws itself when the slide opens.
 * - Click it and it opens in a panel on the left. There, every scroll (or arrow key, or swipe) walks
 *   the path to the next stop: the orange line grows to it, the stop lights up, its story appears,
 *   and a note plays, one step higher each stop.
 */

// The board is 300 × 210. The stops, in order, snake across it.
const W = 300
const H = 210
const POINTS: [number, number][] = [
  [40, 40],
  [150, 40],
  [260, 40],
  [260, 105],
  [150, 105],
  [40, 105],
  [40, 170],
  [150, 170],
]
// After the last stop the road carries on, still to be walked
const OPEN_END: [number, number] = [272, 170]

/** Distance along the path to each stop. */
const ALONG = POINTS.reduce<number[]>((acc, p, i) => {
  if (i === 0) return [0]
  const [x0, y0] = POINTS[i - 1]
  return [...acc, acc[i - 1] + Math.hypot(p[0] - x0, p[1] - y0)]
}, [])
const TOTAL = ALONG[ALONG.length - 1]
const PATH = 'M ' + POINTS.map(([x, y]) => `${x} ${y}`).join(' L ')

/** Labels sit above the stops on the top row and below them on the others, so they never cross the path. */
const labelBelow = (i: number) => POINTS[i][1] > 40

function MapBoard({
  stops,
  reached,
  big,
  onPick,
}: {
  stops: Stop[]
  /** The last stop reached (the line is drawn up to it); -1 = nothing yet */
  reached: number
  big?: boolean
  onPick?: (i: number) => void
}) {
  const drawn = reached < 0 ? 0 : ALONG[Math.min(reached, POINTS.length - 1)]
  const titleSize = big ? 11 : 9.5
  const noteSize = big ? 9 : 8
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible">
      {/* The board: a faint grid in a frame, like the room around it */}
      <defs>
        <pattern id={big ? 'grid-big' : 'grid'} width="15" height="15" patternUnits="userSpaceOnUse">
          <path d="M 15 0 L 0 0 0 15" fill="none" stroke="rgba(242,242,240,0.07)" strokeWidth="0.6" />
        </pattern>
        <filter id={big ? 'glow-big' : 'glow'} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="6" fill="rgba(11,11,12,0.85)" stroke="rgba(242,242,240,0.18)" />
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="6" fill={`url(#${big ? 'grid-big' : 'grid'})`} />
      {/* The whole road, faint and dotted: the way the path goes */}
      <path d={PATH} fill="none" stroke="rgba(242,242,240,0.22)" strokeWidth="1.2" strokeDasharray="2 4" strokeLinecap="round" />
      {/* ...and on past the last stop: still being written */}
      <path
        d={`M ${POINTS[POINTS.length - 1].join(' ')} L ${OPEN_END.join(' ')}`}
        fill="none"
        stroke="rgba(255,91,31,0.45)"
        strokeWidth="1.2"
        strokeDasharray="2 4"
      />
      <text x={OPEN_END[0] + 4} y={OPEN_END[1] + 3} fontSize="10" fill="#ff5b1f">
        …
      </text>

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
          filter={isGlow ? `url(#${big ? 'glow-big' : 'glow'})` : undefined}
          strokeDasharray={TOTAL}
          strokeDashoffset={TOTAL - drawn}
          style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      ))}

      {/* The stops */}
      {POINTS.map(([x, y], i) => {
        const done = i <= reached
        const here = i === reached
        const below = labelBelow(i)
        return (
          <g
            key={i}
            onClick={onPick ? () => onPick(i) : undefined}
            style={{ cursor: onPick ? 'pointer' : undefined }}
          >
            {/* the current stop pulses */}
            {here && (
              <circle cx={x} cy={y} r="5" fill="none" stroke="#ff5b1f" strokeWidth="1">
                <animate attributeName="r" from="5" to="15" dur="1.6s" repeatCount="indefinite" />
                <animate attributeName="opacity" from="0.9" to="0" dur="1.6s" repeatCount="indefinite" />
              </circle>
            )}
            {/* a bigger invisible target, easier to click */}
            {onPick && <circle cx={x} cy={y} r="14" fill="transparent" />}
            <circle
              cx={x}
              cy={y}
              r={here ? 5.5 : 4}
              fill={done ? '#ff5b1f' : '#0b0b0c'}
              stroke={done ? '#ff5b1f' : 'rgba(242,242,240,0.55)'}
              strokeWidth="1.2"
              style={{ transition: 'all 0.5s ease' }}
            />
            <text
              x={x}
              y={below ? y + 17 : y - 15}
              textAnchor="middle"
              fontSize={titleSize}
              fill={done ? '#f2f2f0' : 'rgba(242,242,240,0.45)'}
              fontFamily="Inter Tight Variable, system-ui, sans-serif"
              fontWeight={here ? 600 : 500}
              style={{ transition: 'fill 0.5s ease' }}
            >
              {stops[i]?.title}
            </text>
            <text
              x={x}
              y={below ? y + 17 + noteSize + 2 : y - 15 + noteSize + 2}
              textAnchor="middle"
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
      className="group block w-full cursor-pointer text-left [perspective:900px]"
    >
      <div className="mb-2 flex items-center justify-between font-mono text-[10px]">
        <span className="text-muted">Journey map</span>
        <span className="text-accent opacity-70 transition-opacity group-hover:opacity-100">Click to explore ↗</span>
      </div>
      {/* Lying tilted like a map on a table; it sits up a little when you hover it */}
      <div className="origin-bottom transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] [transform:rotateX(38deg)_rotateZ(-6deg)] group-hover:[transform:rotateX(16deg)_rotateZ(-2deg)_translateY(-6px)]">
        <div className="rounded-md shadow-[0_24px_40px_rgba(0,0,0,0.55)] transition-shadow duration-700 group-hover:shadow-[0_0_40px_rgba(255,91,31,0.18)]">
          <MapBoard stops={stops} reached={reached} />
        </div>
      </div>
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

        <div className="mt-4 grid min-h-0 flex-1 items-center gap-8 lg:grid-cols-[1.5fr_1fr]">
          {/* The big map, gently tilted, rising a little on hover */}
          <Rise i={1} className="[perspective:1200px]">
            <div className="origin-bottom [transform:rotateX(22deg)_rotateZ(-3deg)]">
              <div className="mx-auto max-w-[36rem] rounded-lg shadow-[0_30px_60px_rgba(0,0,0,0.6)]">
                <MapBoard stops={stops} reached={step} big onPick={go} />
              </div>
            </div>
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
