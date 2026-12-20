import { motion, useMotionValue, useSpring } from 'motion/react'
import { useEffect, useState } from 'react'
import { useLetterStore } from '../scene/letterStore'

/**
 * The ring used both by the real custom cursor and by the ghost cursor in the drag demo.
 * mix-blend-difference keeps it readable on the dark and the light theme, and on top of white letters.
 */
export function CursorRing({ label, small = false }: { label: string; small?: boolean }) {
  return (
    <div
      className={`flex items-center justify-center rounded-full border-[1.5px] border-white mix-blend-difference transition-[width,height] duration-300 ${
        small ? 'size-12 bg-white/15' : 'size-16'
      }`}
    >
      <span className="font-mono text-[9px] tracking-[0.2em] text-white uppercase">{label}</span>
    </div>
  )
}

/**
 * Follows the mouse with a little spring lag. Invisible until the cursor is over a letter:
 * then it grows into a "DRAG" ring, and while a letter is held it tightens into "THROW".
 * Not shown on touch screens, which have no cursor.
 */
export function CustomCursor() {
  const mode = useLetterStore((s) => s.cursor)
  const [fine, setFine] = useState(false)
  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const sx = useSpring(x, { stiffness: 600, damping: 40, mass: 0.4 })
  const sy = useSpring(y, { stiffness: 600, damping: 40, mass: 0.4 })

  useEffect(() => {
    setFine(window.matchMedia('(pointer: fine)').matches)
    const move = (e: PointerEvent) => {
      x.set(e.clientX)
      y.set(e.clientY)
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [x, y])

  if (!fine) return null

  return (
    <motion.div
      className="pointer-events-none fixed top-0 left-0 z-50"
      style={{ x: sx, y: sy, translateX: '-50%', translateY: '-50%' }}
      animate={{ scale: mode === 'none' ? 0 : 1, opacity: mode === 'none' ? 0 : 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
    >
      <CursorRing label={mode === 'throw' ? 'Throw' : 'Drag'} small={mode === 'throw'} />
    </motion.div>
  )
}
