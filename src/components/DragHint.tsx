import { motion } from 'motion/react'

/**
 * A pretend cursor that "grabs" the letter and pulls it up, over and over,
 * so visitors know the letters can be dragged. Hidden after the first real drag.
 */
export function DragHint() {
  return (
    <motion.div
      className="flex flex-col items-center gap-1 select-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1.6, duration: 0.6 }}
    >
      <motion.div
        animate={{ y: [14, 14, -10, -10, 14], scale: [1, 0.85, 0.85, 1, 1] }}
        transition={{ duration: 2.2, times: [0, 0.15, 0.55, 0.7, 1], repeat: Infinity, ease: 'easeInOut' }}
      >
        <HandIcon />
      </motion.div>
      <span className="rounded-full bg-black/70 px-2 py-0.5 font-mono text-[10px] whitespace-nowrap text-white">
        Drag &amp; throw me
      </span>
    </motion.div>
  )
}

function HandIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="white" stroke="black" strokeWidth="1.4" strokeLinejoin="round" style={{ filter: "drop-shadow(0 2px 4px rgb(0 0 0 / 0.6))" }}>
      <path d="M8.5 11V5.5a1.5 1.5 0 0 1 3 0V10l.1-1.6a1.5 1.5 0 0 1 3 .1V10.5l.1-.8a1.5 1.5 0 0 1 3 .2v1.6l.2-.5a1.4 1.4 0 0 1 2.7.6v3.4c0 3.6-2.6 6.5-6.2 6.5h-1.3c-2.1 0-3.6-.8-4.9-2.4l-3.6-4.6a1.5 1.5 0 0 1 2.2-2l1.7 1.6Z" />
    </svg>
  )
}
