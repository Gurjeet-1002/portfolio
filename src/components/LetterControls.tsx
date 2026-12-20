import { AnimatePresence, motion } from 'motion/react'
import { letterStore, useLetterStore } from '../scene/letterStore'

/** "Reset letters" button: appears once any letter is out of place. */
export function ResetLetters() {
  const moved = useLetterStore((s) => s.moved)
  return (
    <AnimatePresence>
      {moved > 0 && (
        <motion.button
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          onClick={letterStore.reset}
          className="pointer-events-auto absolute right-5 bottom-[4.75rem] flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-bg/60 px-3 py-1.5 font-mono text-[11px] backdrop-blur transition-colors hover:border-accent hover:text-accent md:right-6"
        >
          <span className="text-sm leading-none">↺</span> Reset letters
        </motion.button>
      )}
    </AnimatePresence>
  )
}
