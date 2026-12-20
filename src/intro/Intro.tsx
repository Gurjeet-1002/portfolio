import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createWind, type Wind } from './wind'

/**
 * The opening of the site:
 * 1. "Welcome to MYVERSE" reveals over slowly drifting particles.
 * 2. The visitor presses Enter (needed anyway: browsers only allow sound after a click).
 * 3. We fly through the particles at warp speed, with rushing wind that follows the speed.
 * 4. We slow down, the overlay fades, and the site starts (`onArrive`).
 */

const WORD = 'MYVERSE'
const STARS = 1600
const WARP = 3.4 // seconds, the whole trip
const ARRIVE_AT = 2.3 // seconds into the trip when the site starts appearing behind the fading particles
const ACCENT = '#ff5b1f'

const easeIn = (t: number) => t * t * t
const easeOut = (t: number) => 1 - (1 - t) ** 3
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))

/** Travel speed (0–1) at time t of the trip: speed up, cruise, slow down into the room. */
function speedAt(t: number) {
  if (t < 1.4) return easeIn(t / 1.4)
  if (t < 2.0) return 1
  return 1 - easeOut(clamp01((t - 2.0) / 1.2)) * 0.9
}

type Phase = 'welcome' | 'warp' | 'gone'

export function Intro({ onArrive }: { onArrive: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [phase, setPhase] = useState<Phase>('welcome')
  const [canEnter, setCanEnter] = useState(false)
  const phaseRef = useRef<Phase>('welcome')
  const warpStart = useRef(0)
  const wind = useRef<Wind | null>(null)
  const arrived = useRef(false)
  const overlay = useRef<HTMLDivElement>(null)

  // The Enter button shows once the welcome text has revealed.
  useEffect(() => {
    const id = setTimeout(() => setCanEnter(true), 1900)
    return () => clearTimeout(id)
  }, [])

  const enter = useCallback(
    (withSound: boolean) => {
      if (phaseRef.current !== 'welcome') return
      if (withSound) {
        wind.current = createWind()
        wind.current?.setSpeed(0)
      }
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      phaseRef.current = 'warp'
      warpStart.current = performance.now() - (reduced ? ARRIVE_AT * 1000 : 0)
      setPhase('warp')
    },
    [],
  )

  // Enter key works too
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && canEnter) enter(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canEnter, enter])

  // No scrolling the page underneath while the intro is up.
  useEffect(() => {
    if (phase === 'gone') return
    const html = document.documentElement
    html.style.overflow = 'hidden'
    return () => {
      html.style.overflow = ''
    }
  }, [phase])

  // The particle field, drawn on a 2D canvas.
  useEffect(() => {
    const el = canvas.current!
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

  // If the visitor leaves before the trip ends, silence the wind.
  useEffect(() => () => wind.current?.stop(0.1), [])

  if (phase === 'gone') return null

  return (
    <div ref={overlay} className="fixed inset-0 z-[100] bg-[#0b0b0c] text-[#f2f2f0]" style={{ colorScheme: 'dark' }}>
      <canvas ref={canvas} className="absolute inset-0 size-full" />

      <AnimatePresence>
        {phase === 'welcome' && (
          <motion.div
            key="welcome"
            className="absolute inset-0 flex flex-col items-center justify-center"
            // Leaving = we fly through the words: they grow, blur and fade.
            exit={{ scale: 2.6, opacity: 0, filter: 'blur(8px)' }}
            transition={{ duration: 0.9, ease: [0.55, 0, 0.75, 0.2] }}
          >
            <motion.p
              className="font-mono text-[11px] tracking-[0.4em] text-[#f2f2f0]/70 uppercase"
              initial={{ opacity: 0, letterSpacing: '0.9em' }}
              animate={{ opacity: 1, letterSpacing: '0.4em' }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
            >
              Welcome to
            </motion.p>

            <h1 className="mt-4 flex overflow-hidden text-[clamp(3.5rem,13vw,11rem)] leading-[0.9] font-semibold tracking-tight">
              {WORD.split('').map((ch, i) => (
                <motion.span
                  key={i}
                  className="inline-block"
                  initial={{ y: '105%', opacity: 0, filter: 'blur(6px)' }}
                  animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.55 + i * 0.08 }}
                >
                  {ch}
                </motion.span>
              ))}
            </h1>

            <motion.p
              className="mt-5 font-mono text-[10px] tracking-[0.3em] text-[#f2f2f0]/45 uppercase"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 1.4 }}
            >
              Gurjeet · Portfolio · {new Date().getFullYear()}
            </motion.p>

            <div className="mt-14 h-24">
              <AnimatePresence>
                {canEnter && (
                  <motion.div
                    className="flex flex-col items-center gap-4"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <button
                      onClick={() => enter(true)}
                      className="group relative flex size-16 cursor-pointer items-center justify-center rounded-full border border-[#f2f2f0]/60 font-mono text-[10px] tracking-[0.2em] uppercase transition-colors hover:bg-[#f2f2f0] hover:text-[#0b0b0c]"
                    >
                      <span className="absolute inset-0 animate-ping rounded-full border border-[#f2f2f0]/30 [animation-duration:2.2s]" />
                      Enter
                    </button>
                    <button
                      onClick={() => enter(false)}
                      className="cursor-pointer font-mono text-[10px] tracking-wide text-[#f2f2f0]/45 transition-colors hover:text-[#f2f2f0]"
                    >
                      Enter without sound
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {phase === 'welcome' && canEnter && (
        <p className="absolute bottom-6 left-1/2 -translate-x-1/2 font-mono text-[10px] text-[#f2f2f0]/35">
          Best with sound on 🎧
        </p>
      )}
    </div>
  )
}
