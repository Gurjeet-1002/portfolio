import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { playPanelClose, playPanelOpen } from '../sound/sound'

export const EASE = [0.22, 1, 0.36, 1] as const
/** When a panel's content starts coming in (after the panel has opened). */
export const CONTENT_AT = 0.3

/**
 * The pop-up panel used by the resume and the journey map. Opening: an orange line flashes across
 * the middle, splits open into the panel and cools to black, corner brackets snap in, a scan line
 * sweeps down. Closing (✕, Esc or a click outside) plays it backwards. Each comes with its sound
 * (silent if the visitor entered without sound). The page behind can't scroll while it is open.
 * `className` places it (which side, how wide).
 */
export function PopPanel({
  open,
  onClose,
  label,
  className,
  children,
}: {
  open: boolean
  onClose: () => void
  label: string
  className: string
  children: ReactNode
}) {
  // Sounds only on a real change, never on the first render.
  const wasOpen = useRef(open)
  useEffect(() => {
    if (open === wasOpen.current) return
    wasOpen.current = open
    if (open) playPanelOpen()
    else playPanelClose()
  }, [open])

  // While open: no page scrolling behind it, and Esc closes it.
  useEffect(() => {
    if (!open) return
    const html = document.documentElement
    const before = html.style.overflow
    html.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      html.style.overflow = before
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Click outside the panel to close. Light dim only, so the page stays readable. */}
          <motion.div
            key="backdrop"
            className="pointer-events-auto fixed inset-0 z-30 bg-black/35"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.4 } }}
            exit={{ opacity: 0, transition: { duration: 0.35, delay: 0.2 } }}
          />

          <motion.aside
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-label={label}
            style={{ colorScheme: 'dark' }}
            className={`pointer-events-auto fixed z-40 overflow-hidden border border-[#f2f2f0]/15 bg-[#0b0b0c]/[0.985] text-[#f2f2f0] shadow-[0_0_80px_rgba(255,91,31,0.12)] ${className}`}
            initial={{ clipPath: 'inset(50% 50% 50% 50%)' }}
            animate={{
              // a dot → a full-width line → the whole panel
              clipPath: ['inset(50% 50% 50% 50%)', 'inset(49.7% 0% 49.7% 0%)', 'inset(0% 0% 0% 0%)'],
              transition: { duration: 0.55, times: [0, 0.38, 1], ease: EASE, delay: 0.05 },
            }}
            exit={{
              clipPath: ['inset(0% 0% 0% 0%)', 'inset(49.7% 0% 49.7% 0%)', 'inset(50% 50% 50% 50%)'],
              transition: { duration: 0.5, times: [0, 0.6, 1], ease: [0.7, 0, 0.84, 0] },
            }}
          >
            {/* Orange flash: the panel is orange while it is a line, then cools down to black. */}
            <motion.div
              className="pointer-events-none absolute inset-0 z-10 bg-accent"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0, transition: { duration: 0.3, delay: 0.25, ease: 'easeOut' } }}
              exit={{ opacity: [0, 0, 1], transition: { duration: 0.5, times: [0, 0.4, 0.7] } }}
            />

            {/* Dotted texture, a nod to the portrait */}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(242,242,240,0.07)_1px,transparent_1px)] bg-[size:14px_14px]" />

            {/* Scan line sweeping down once */}
            <motion.div
              className="pointer-events-none absolute inset-x-0 z-10 h-24 bg-gradient-to-b from-transparent via-accent/25 to-transparent"
              initial={{ top: '-15%' }}
              animate={{ top: '115%', transition: { duration: 0.9, delay: 0.35, ease: 'easeInOut' } }}
            />

            <Corners />

            <button
              onClick={onClose}
              aria-label={`Close ${label.toLowerCase()}`}
              className="group absolute top-4 right-4 z-20 flex size-10 cursor-pointer items-center justify-center rounded-full border border-[#f2f2f0]/25 transition-colors hover:border-accent hover:bg-accent"
            >
              <motion.span
                className="text-lg leading-none transition-transform duration-500 group-hover:rotate-180"
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0, transition: { delay: 0.4, duration: 0.5, ease: EASE } }}
              >
                ✕
              </motion.span>
            </button>

            {children}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

/**
 * Each block rises and fades in, one after another, as the panel opens.
 * (No blur: blurring a big certificate image every frame was very slow, so the panel sat black
 * for a second or more before the certificate showed.)
 */
export function Rise({ i, children, className }: { i: number; children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE, delay: CONTENT_AT + i * 0.06 } }}
      exit={{ opacity: 0, y: -10, transition: { duration: 0.2 } }}
    >
      {children}
    </motion.div>
  )
}

/** Orange corner brackets that snap outwards as the panel opens. */
function Corners() {
  const corners = [
    'top-2 left-2 border-t-2 border-l-2',
    'top-2 right-2 border-t-2 border-r-2',
    'bottom-2 left-2 border-b-2 border-l-2',
    'bottom-2 right-2 border-b-2 border-r-2',
  ]
  return (
    <>
      {corners.map((c, i) => (
        <motion.span
          key={c}
          className={`pointer-events-none absolute z-10 size-4 border-accent ${c}`}
          initial={{ opacity: 0, scale: 2.2 }}
          animate={{ opacity: 1, scale: 1, transition: { delay: 0.75 + i * 0.05, duration: 0.45, ease: EASE } }}
        />
      ))}
    </>
  )
}
