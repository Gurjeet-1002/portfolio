import { animate, motion, useMotionValue, useSpring } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

const EASE = [0.22, 1, 0.36, 1] as const
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>'

/**
 * Text that scrambles through random characters and settles into the real text, left to right.
 * Runs once when it appears and again on hover.
 */
export function ScrambleText({ text, className }: { text: string; className?: string }) {
  const [shown, setShown] = useState(text)
  const frame = useRef(0)

  const run = () => {
    cancelAnimationFrame(frame.current)
    const start = performance.now()
    const duration = 500 + text.length * 40
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const settled = Math.floor(t * text.length)
      setShown(
        text
          .split('')
          .map((ch, i) => (i < settled || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join(''),
      )
      if (t < 1) frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  useEffect(() => {
    run()
    return () => cancelAnimationFrame(frame.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  return (
    <span className={className} onMouseEnter={run}>
      {shown}
    </span>
  )
}

/** Each line slides up from behind a mask, one after another. */
export function RevealLines({ text, delay = 0, className }: { text: string; delay?: number; className?: string }) {
  return (
    <span className={className}>
      {text.split('\n').map((line, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em]">
          <motion.span
            className="block"
            initial={{ y: '110%' }}
            animate={{ y: 0 }}
            transition={{ duration: 0.9, ease: EASE, delay: delay + i * 0.12 }}
          >
            {/* "|" dividers in the accent colour */}
            {line.split('|').map((part, j, all) => (
              <span key={j}>
                {part}
                {j < all.length - 1 && <span className="text-accent">|</span>}
              </span>
            ))}
          </motion.span>
        </span>
      ))}
    </span>
  )
}

/** Fades and rises in after a delay. */
export function Appear({ delay = 0, children, className }: { delay?: number; children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  )
}

/** A number that counts up from 0 (or, with `plain`, just appears, e.g. a year). */
export function CountUp({ value, delay = 0, plain = false }: { value: number; delay?: number; plain?: boolean }) {
  const [n, setN] = useState(plain ? value : 0)
  useEffect(() => {
    if (plain) return
    const controls = animate(0, value, {
      duration: 1.4,
      delay,
      ease: EASE,
      onUpdate: (v) => setN(Math.round(v)),
    })
    return () => controls.stop()
  }, [value, delay, plain])
  return <>{n}</>
}

/** A button that leans towards the cursor when it comes close, and springs back when it leaves. */
export function MagneticButton({ children, onClick, className }: { children: ReactNode; onClick?: () => void; className?: string }) {
  const ref = useRef<HTMLButtonElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 220, damping: 15 })
  const sy = useSpring(y, { stiffness: 220, damping: 15 })

  const onMove = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    x.set((e.clientX - (r.left + r.width / 2)) * 0.35)
    y.set((e.clientY - (r.top + r.height / 2)) * 0.45)
  }
  const reset = () => {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.button
      ref={ref}
      onClick={onClick}
      onPointerMove={onMove}
      onPointerLeave={reset}
      style={{ x: sx, y: sy }}
      className={className}
    >
      {children}
    </motion.button>
  )
}

/** Renders text where *wrapped words* are highlighted in the accent orange. */
export function Highlighted({ text }: { text: string }) {
  return (
    <>
      {text.split('*').map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="font-medium text-accent">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  )
}
