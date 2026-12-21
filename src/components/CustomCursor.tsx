import { motion, useMotionValue, useSpring } from 'motion/react'
import { useEffect, useState } from 'react'
import { useLetterStore } from '../scene/letterStore'

/**
 * A ring that says DRAG. mix-blend-difference keeps it readable on the dark and the light theme,
 * and on top of white or black letters.
 */
function CursorRing() {
  return (
    <div className="flex size-16 items-center justify-center rounded-full border-[1.5px] border-white mix-blend-difference">
      <span className="font-mono text-[9px] tracking-[0.2em] text-white uppercase">Drag</span>
    </div>
  )
}

/**
 * First-time hint: when the cursor moves onto a letter, it turns into a "DRAG" ring that follows
 * the mouse with a little spring lag. Once the visitor has dragged a letter it never shows again.
 * Not shown on touch screens, which have no cursor.
 */
export function CustomCursor() {
  const mode = useLetterStore((s) => s.cursor)
  const [fine, setFine] = useState(false)
  // Only over the 3D scene itself: a panel or text on top of a letter must not keep the ring showing
  const [overScene, setOverScene] = useState(true)
  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const sx = useSpring(x, { stiffness: 600, damping: 40, mass: 0.4 })
  const sy = useSpring(y, { stiffness: 600, damping: 40, mass: 0.4 })

  useEffect(() => {
    setFine(window.matchMedia('(pointer: fine)').matches)
    const move = (e: PointerEvent) => {
      x.set(e.clientX)
      y.set(e.clientY)
      setOverScene((e.target as Element | null)?.tagName === 'CANVAS')
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [x, y])

  if (!fine) return null

  return (
    <motion.div
      className="pointer-events-none fixed top-0 left-0 z-50"
      style={{ x: sx, y: sy, translateX: '-50%', translateY: '-50%' }}
      animate={{ scale: mode === 'none' || !overScene ? 0 : 1, opacity: mode === 'none' || !overScene ? 0 : 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
    >
      <CursorRing />
    </motion.div>
  )
}
