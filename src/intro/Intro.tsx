import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { setSoundEnabled, unlockSound } from '../sound/sound'
import { loadVisit } from '../visit'
import { createClacker } from './clack'
import { createWind, type Wind } from './wind'

/**
 * The opening of the site:
 * 1. Gate: a dark screen with drifting particles and an Enter button. One click is needed first,
 *    because browsers only allow sound after the visitor clicks.
 * 2. Welcome: "WELCOME TO" and then "MYVERSE" drop from above, one letter at a time, left to right,
 *    bouncing like the 3D letters, each landing with a plastic clack.
 * 3. Warp: we fly through the particles, with rushing wind that follows the speed.
 * 4. We slow down, the overlay fades, and the site starts (`onArrive`).
 */

const SMALL = 'WELCOME TO'
const BIG = 'MYVERSE!'
const STARS = 1600
const WARP = 3.4 // seconds, the whole trip
const ARRIVE_AT = 2.3 // seconds into the trip when the site starts appearing behind the fading particles
const ACCENT = '#ff5b1f'

// Letter drop timing (seconds)
const DROP = 0.95 // one letter's fall + bounces
const SMALL_START = 0.15
const SMALL_STAGGER = 0.055
const BIG_START = 0.8
const BIG_STAGGER = 0.12
// Keyframes of a drop: fall, land, bounce up, land, small bounce, land.
const TIMES = [0, 0.52, 0.68, 0.8, 0.9, 1]
const EASES = ['easeIn', 'easeOut', 'easeIn', 'easeOut', 'easeIn'] as const
const IMPACTS = [
  { at: 0.52, strength: 1 },
  { at: 0.8, strength: 0.32 },
  { at: 1, strength: 0.1 },
]
/** When the last big letter has settled, wait this long, then warp. */
const HOLD = 0.75
const WARP_AFTER = BIG_START + (BIG.length - 1) * BIG_STAGGER + DROP + HOLD

const easeIn = (t: number) => t * t * t
const easeOut = (t: number) => 1 - (1 - t) ** 3
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))

/** Travel speed (0–1) at time t of the trip: speed up, cruise, slow down into the room. */
function speedAt(t: number) {
  if (t < 1.4) return easeIn(t / 1.4)
  if (t < 2.0) return 1
  return 1 - easeOut(clamp01((t - 2.0) / 1.2)) * 0.9
}

/** Delay before each letter starts falling, left to right (spaces count as a beat). */
const smallDelay = (i: number) => SMALL_START + i * SMALL_STAGGER
const bigDelay = (i: number) => BIG_START + i * BIG_STAGGER

type Phase = 'gate' | 'welcome' | 'warp' | 'gone'

/** One letter falling from above the screen and bouncing to rest. */
function DroppingLetter({ ch, delay, bounce, className }: { ch: string; delay: number; bounce: number; className?: string }) {
  const [from] = useState(() => ({ y: -window.innerHeight * 0.9, rotate: (Math.random() * 2 - 1) * 14 }))
  if (ch === ' ') return <span className="inline-block w-[0.45em]" />
  return (
    <motion.span
      className={`inline-block ${className ?? ''}`}
      initial={{ y: from.y, rotate: from.rotate, opacity: 0 }}
      animate={{
        y: [from.y, 0, -bounce, 0, -bounce * 0.3, 0],
        rotate: [from.rotate, 0, from.rotate * -0.15, 0, 0, 0],
        opacity: [0, 1, 1, 1, 1, 1],
      }}
      transition={{ duration: DROP, delay, times: TIMES, ease: [...EASES] }}
    >
      {ch}
    </motion.span>
  )
}

/** Close the intro's audio once, quietly (skip and the arrival can both try to close it). */
function closeAudio(ctx: AudioContext) {
  if (ctx.state !== 'closed') ctx.close().catch(() => {})
}

export function Intro({ onArrive }: { onArrive: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  // Coming back in the same tab (from a link, Back, or a reload): no intro, straight into the site.
  const [returning] = useState(() => loadVisit())
  const [phase, setPhase] = useState<Phase>(returning ? 'gone' : 'gate')
  const phaseRef = useRef<Phase>(returning ? 'gone' : 'gate')
  const warpStart = useRef(0)
  const audio = useRef<AudioContext | null>(null)
  const wind = useRef<Wind | null>(null)
  const arrived = useRef(false)
  const overlay = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])

  const startWarp = useCallback(() => {
    if (phaseRef.current === 'warp' || phaseRef.current === 'gone') return
    if (audio.current) {
      wind.current = createWind(audio.current)
      wind.current.setSpeed(0)
    }
    phaseRef.current = 'warp'
    warpStart.current = performance.now()
    setPhase('warp')
  }, [])

  const enter = useCallback(
    (withSound: boolean) => {
      if (phaseRef.current !== 'gate') return
      setSoundEnabled(withSound) // remembered for the rest of the visit (e.g. the portrait's tap sound)
      // Start the site's own sounds now, inside this click: the portrait forming and the letters
      // dropping play a few seconds later, when the browser would no longer allow sound to start.
      if (withSound) unlockSound()
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (reduced) {
        // Straight to the arrival, no drops, no warp.
        phaseRef.current = 'warp'
        warpStart.current = performance.now() - ARRIVE_AT * 1000
        setPhase('warp')
        return
      }

      if (withSound) {
        const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (Ctx) {
          const ctx = new Ctx()
          void ctx.resume()
          audio.current = ctx
          // Schedule a clack (and two softer bounce clacks) for every letter, timed to its landings.
          const clack = createClacker(ctx)
          const schedule = (text: string, delayOf: (i: number) => number, size: 'big' | 'small') =>
            text.split('').forEach((ch, i) => {
              if (ch === ' ') return
              for (const hit of IMPACTS) clack(delayOf(i) + DROP * hit.at, hit.strength, size)
            })
          schedule(SMALL, smallDelay, 'small')
          schedule(BIG, bigDelay, 'big')
        }
      }

      phaseRef.current = 'welcome'
      setPhase('welcome')
      timers.current.push(window.setTimeout(startWarp, WARP_AFTER * 1000))
    },
    [startWarp],
  )

  /** Skip: jump straight to the arrival (the particles just fade out). Works at any point of the intro. */
  const skip = useCallback(() => {
    if (phaseRef.current === 'gone' || arrived.current) return
    timers.current.forEach(clearTimeout)
    wind.current?.stop(0.3)
    if (audio.current && audio.current.state !== 'closed') {
      const ctx = audio.current
      setTimeout(() => closeAudio(ctx), 600)
    }
    phaseRef.current = 'warp'
    warpStart.current = performance.now() - ARRIVE_AT * 1000
    setPhase('warp')
  }, [])

  // Enter key works too
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') enter(true)
      if (e.key === 'Escape') skip()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enter, skip])

  // No scrolling the page underneath while the intro is up.
  useEffect(() => {
    if (phase === 'gone') return
    const html = document.documentElement
    html.style.overflow = 'hidden'
    return () => {
      html.style.overflow = ''
    }
  }, [phase])

  useEffect(() => {
    if (!returning) return
    setSoundEnabled(returning.sound)
    arrived.current = true
    onArrive()
  }, [returning, onArrive])

  // The particle field, drawn on a 2D canvas.
  useEffect(() => {
    const el = canvas.current
    if (!el) return // returning visitor: there is no intro to draw
    const ctx = el.getContext('2d')!
    let w = 0
    let h = 0
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      w = window.innerWidth
      h = window.innerHeight
      el.width = w * dpr
      el.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const xs = new Float32Array(STARS)
    const ys = new Float32Array(STARS)
    const zs = new Float32Array(STARS)
    const accent = new Uint8Array(STARS)
    const spawn = (i: number, z: number) => {
      xs[i] = (Math.random() * 2 - 1) * 1.6
      ys[i] = (Math.random() * 2 - 1) * 1.6
      zs[i] = z
      accent[i] = Math.random() < 0.04 ? 1 : 0
    }
    for (let i = 0; i < STARS; i++) spawn(i, 0.05 + Math.random() * 0.95)

    let frame = 0
    let prev = performance.now()
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000)
      prev = now

      let speed = 0
      let fade = 1
      if (phaseRef.current === 'warp') {
        const t = (now - warpStart.current) / 1000
        speed = speedAt(t)
        wind.current?.setSpeed(speed)
        if (t >= ARRIVE_AT && !arrived.current) {
          arrived.current = true
          onArrive()
          wind.current?.stop(1.4)
          const ctx = audio.current
          if (ctx) setTimeout(() => closeAudio(ctx), 2500) // after the wind has faded
        }
        fade = 1 - clamp01((t - ARRIVE_AT) / (WARP - ARRIVE_AT))
        if (overlay.current) overlay.current.style.opacity = String(fade)
        if (t >= WARP) {
          phaseRef.current = 'gone'
          setPhase('gone')
          return
        }
      }

      // Streaks get longer with speed: leave a fading trail by painting the background semi-transparently.
      ctx.fillStyle = `rgba(11, 11, 12, ${0.55 - speed * 0.35})`
      ctx.fillRect(0, 0, w, h)

      const cx = w / 2
      const cy = h / 2
      const f = Math.max(w, h) * 0.5
      const move = (0.035 + speed * 1.9) * dt
      ctx.lineCap = 'round'
      for (let i = 0; i < STARS; i++) {
        const z0 = zs[i]
        const z1 = z0 - move
        if (z1 <= 0.02) {
          spawn(i, 1)
          continue
        }
        zs[i] = z1
        const x0 = cx + (xs[i] / z0) * f
        const y0 = cy + (ys[i] / z0) * f
        const x1 = cx + (xs[i] / z1) * f
        const y1 = cy + (ys[i] / z1) * f
        if (x1 < -50 || x1 > w + 50 || y1 < -50 || y1 > h + 50) {
          spawn(i, 1)
          continue
        }
        const near = 1 - z1
        ctx.strokeStyle = accent[i] ? ACCENT : `rgba(242, 242, 240, ${0.15 + near * 0.85})`
        ctx.lineWidth = 0.4 + near * 2.2
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(x1, y1)
        ctx.stroke()
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [onArrive])

  // If the visitor leaves mid-way, stop timers and sound.
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout)
      wind.current?.stop(0.1)
      if (audio.current) closeAudio(audio.current)
    },
    [],
  )

  if (phase === 'gone') return null

  return (
    <div ref={overlay} className="fixed inset-0 z-[100] bg-[#0b0b0c] text-[#f2f2f0]" style={{ colorScheme: 'dark' }}>
      <canvas ref={canvas} className="absolute inset-0 size-full" />

      {/* 1. Gate */}
      <AnimatePresence>
        {phase === 'gate' && (
          <motion.div
            key="gate"
            className="absolute inset-0 flex flex-col items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="mb-10 font-mono text-xs tracking-[0.35em] text-[#f2f2f0]/55 uppercase">
              Gurjeet Portfolio
            </p>
            <button
              onClick={() => enter(true)}
              className="group relative flex size-36 cursor-pointer items-center justify-center rounded-full border-2 border-[#f2f2f0]/70 font-mono text-base font-semibold tracking-[0.3em] uppercase shadow-[0_0_60px_rgba(255,91,31,0.18)] transition-all duration-300 hover:scale-105 hover:border-accent hover:bg-accent hover:text-[#0b0b0c] hover:shadow-[0_0_80px_rgba(255,91,31,0.55)] md:size-44 md:text-lg"
            >
              {/* The pulsing ring grows past the button, so it must not catch clicks meant for other buttons */}
              <span className="pointer-events-none absolute inset-0 animate-ping rounded-full border border-[#f2f2f0]/30 [animation-duration:2.2s]" />
              Enter
            </button>
            <button
              onClick={() => enter(false)}
              className="mt-16 flex cursor-pointer items-center gap-2 rounded-full border border-[#f2f2f0]/15 px-3 py-1.5 font-mono text-[10px] tracking-wide text-[#f2f2f0]/50 transition-colors hover:border-[#f2f2f0]/40 hover:text-[#f2f2f0]"
            >
              <span aria-hidden>🔇</span>
              Enter without sound
            </button>
            <p className="absolute bottom-6 font-mono text-[10px] text-[#f2f2f0]/35">Best with sound on 🎧</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Skip, available the whole time (Esc works too) */}
      {phase !== 'warp' && (
        <button
          onClick={skip}
          className="group absolute right-6 bottom-6 z-10 flex cursor-pointer items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-[#f2f2f0]/50 uppercase transition-colors hover:text-[#f2f2f0]"
        >
          Skip intro
          <span className="transition-transform group-hover:translate-x-1">→</span>
        </button>
      )}

      {/* 2. Welcome: letters drop in, then we fly through them when the warp starts */}
      <AnimatePresence>
        {phase === 'welcome' && (
          <motion.div
            key="welcome"
            className="absolute inset-0 flex flex-col items-center justify-center"
            exit={{ scale: 2.6, opacity: 0, filter: 'blur(8px)' }}
            transition={{ duration: 0.9, ease: [0.55, 0, 0.75, 0.2] }}
          >
            <p className="font-mono text-[clamp(1rem,2vw,1.6rem)] tracking-[0.35em] text-[#f2f2f0]/80 uppercase">
              {SMALL.split('').map((ch, i) => (
                <DroppingLetter key={i} ch={ch} delay={smallDelay(i)} bounce={10} />
              ))}
            </p>
            <h1 className="mt-3 flex text-[clamp(3rem,8vw,7rem)] leading-[0.95] font-semibold tracking-tight">
              {BIG.split('').map((ch, i) => (
                // "MY" and the "!" in the accent orange (the same colour as the + in the hero stats)
                <DroppingLetter
                  key={i}
                  ch={ch}
                  delay={bigDelay(i)}
                  bounce={20}
                  className={i < 2 || ch === '!' ? 'text-accent' : undefined}
                />
              ))}
            </h1>
            <motion.p
              className="mt-6 font-mono text-[10px] tracking-[0.3em] text-[#f2f2f0]/45 uppercase"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: WARP_AFTER - HOLD - 0.1 }}
            >
              Gurjeet Portfolio
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
