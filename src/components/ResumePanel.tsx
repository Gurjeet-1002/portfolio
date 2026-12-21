import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { resume, site } from '../content'
import { playPanelClose, playPanelOpen } from '../sound/sound'
import { Highlighted, ScrambleText } from './HeroBits'

const EASE = [0.22, 1, 0.36, 1] as const
/** When the panel's content starts coming in (after the panel has opened). */
const CONTENT_AT = 1.0

/**
 * The resume, in a panel that opens in front of the dotted portrait and covers about half the page.
 * Opening: the portrait blasts apart (handled in ParticleBust), an orange line flashes across the middle,
 * splits open into the panel, a scan line sweeps down and the sections rise in one by one.
 * Closing (✕, Esc or a click outside) plays it backwards and the portrait gathers again.
 */
export function ResumePanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  // The opening and closing sounds (silent if the visitor entered without sound).
  // Only on a real change, never on the first render.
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
            exit={{ opacity: 0, transition: { duration: 0.5, delay: 0.3 } }}
          />

          <motion.aside
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-label="Resume"
            style={{ colorScheme: 'dark' }}
            className="pointer-events-auto fixed top-[9vh] right-3 bottom-[11vh] left-3 z-40 overflow-hidden border border-[#f2f2f0]/15 bg-[#0b0b0c]/95 text-[#f2f2f0] shadow-[0_0_80px_rgba(255,91,31,0.12)] md:right-6 md:left-[max(31rem,36vw)]"
            initial={{ clipPath: 'inset(50% 50% 50% 50%)' }}
            animate={{
              // a dot → a full-width line → the whole panel
              clipPath: ['inset(50% 50% 50% 50%)', 'inset(49.7% 0% 49.7% 0%)', 'inset(0% 0% 0% 0%)'],
              transition: { duration: 1, times: [0, 0.38, 1], ease: EASE, delay: 0.15 },
            }}
            exit={{
              clipPath: ['inset(0% 0% 0% 0%)', 'inset(49.7% 0% 49.7% 0%)', 'inset(50% 50% 50% 50%)'],
              transition: { duration: 0.75, times: [0, 0.6, 1], ease: [0.7, 0, 0.84, 0] },
            }}
          >
            {/* Orange flash: the panel is orange while it is a line, then cools down to black. */}
            <motion.div
              className="pointer-events-none absolute inset-0 z-10 bg-accent"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0, transition: { duration: 0.5, delay: 0.55, ease: 'easeOut' } }}
              exit={{ opacity: [0, 0, 1], transition: { duration: 0.75, times: [0, 0.4, 0.7] } }}
            />

            {/* Dotted texture, a nod to the portrait */}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(242,242,240,0.07)_1px,transparent_1px)] bg-[size:14px_14px]" />

            {/* Scan line sweeping down once */}
            <motion.div
              className="pointer-events-none absolute inset-x-0 z-10 h-24 bg-gradient-to-b from-transparent via-accent/25 to-transparent"
              initial={{ top: '-15%' }}
              animate={{ top: '115%', transition: { duration: 1.1, delay: 0.85, ease: 'easeInOut' } }}
            />

            <Corners />

            <button
              onClick={onClose}
              aria-label="Close resume"
              className="group absolute top-4 right-4 z-20 flex size-10 cursor-pointer items-center justify-center rounded-full border border-[#f2f2f0]/25 transition-colors hover:border-accent hover:bg-accent"
            >
              <motion.span
                className="text-lg leading-none transition-transform duration-500 group-hover:rotate-180"
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0, transition: { delay: 0.9, duration: 0.6, ease: EASE } }}
              >
                ✕
              </motion.span>
            </button>

            {/* The content scrolls inside the panel, never the page behind it */}
            <div className="relative h-full overflow-y-auto overscroll-contain px-6 py-7 md:px-10 md:py-9">
              <Rise i={0}>
                <p className="font-mono text-[10px] tracking-[0.25em] text-accent uppercase">Resume</p>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight md:text-[2.6rem]">
                  <ScrambleText text={resume.name} />
                </h2>
                <p className="mt-2 text-sm text-[#f2f2f0]/70">
                  {resume.role.split('|').map((part, j, all) => (
                    <span key={j}>
                      {part}
                      {j < all.length - 1 && <span className="text-accent">|</span>}
                    </span>
                  ))}
                </p>
                <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-[#f2f2f0]/55">
                  <span>📍 {resume.location}</span>
                  {site.links.map((l) => (
                    <a key={l.label} href={l.url} target="_blank" rel="noreferrer" className="underline-offset-4 hover:text-accent hover:underline">
                      {l.label} ↗
                    </a>
                  ))}
                </p>
              </Rise>

              <div className="mt-8 grid gap-x-10 gap-y-8 lg:grid-cols-2">
                <div className="space-y-8">
                  <Section i={1} title="Education">
                    <ul className="space-y-3">
                      {resume.education.map((e) => (
                        <li key={e.title} className="flex items-baseline justify-between gap-4">
                          <div>
                            <p className="text-sm font-medium">{e.title}</p>
                            <p className="text-xs text-[#f2f2f0]/55">{e.place}</p>
                          </div>
                          <p className="shrink-0 font-mono text-sm text-accent">{e.detail}</p>
                        </li>
                      ))}
                    </ul>
                  </Section>

                  <Section i={2} title="Achievements">
                    <ul className="space-y-2">
                      {resume.achievements.map((a) => (
                        <li key={a} className="flex gap-3 text-sm text-[#f2f2f0]/80">
                          <span className="text-accent">▸</span>
                          <span>
                            <Highlighted text={a} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Section>

                  <Section i={3} title="Projects">
                    {resume.projects.map((p) => (
                      <div key={p.name}>
                        <p className="text-sm font-medium">{p.name}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-accent">{p.stack}</p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#f2f2f0]/65">{p.about}</p>
                      </div>
                    ))}
                  </Section>
                </div>

                <div className="space-y-8">
                  <Section i={4} title="Skills">
                    <div className="space-y-3">
                      {resume.skills.map((g) => (
                        <div key={g.group}>
                          <p className="mb-1.5 font-mono text-[10px] text-[#f2f2f0]/45 uppercase">{g.group}</p>
                          <div className="flex flex-wrap gap-1.5">
                            {g.items.map((s) => (
                              <span
                                key={s}
                                className="rounded-full border border-[#f2f2f0]/20 px-2.5 py-1 text-xs transition-colors hover:border-accent hover:text-accent"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Section>

                  <Section i={5} title="Certificates">
                    <ul className="space-y-1.5 text-sm text-[#f2f2f0]/80">
                      {resume.certificates.map((c) => (
                        <li key={c} className="flex gap-3">
                          <span className="text-accent">▸</span>
                          {c}
                        </li>
                      ))}
                    </ul>
                  </Section>

                  <Section i={6} title="Interests">
                    <p className="text-sm text-[#f2f2f0]/80">{resume.interests.join(' · ')}</p>
                  </Section>
                </div>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

/** Each block rises out of a blur, one after another, once the panel is open. */
function Rise({ i, children }: { i: number; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28, filter: 'blur(8px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.7, ease: EASE, delay: CONTENT_AT + i * 0.09 } }}
      exit={{ opacity: 0, y: -12, filter: 'blur(6px)', transition: { duration: 0.25 } }}
    >
      {children}
    </motion.div>
  )
}

function Section({ i, title, children }: { i: number; title: string; children: ReactNode }) {
  return (
    <Rise i={i}>
      <div className="mb-3 flex items-center gap-3">
        <p className="font-mono text-[10px] tracking-[0.2em] text-[#f2f2f0]/45 uppercase">{title}</p>
        <motion.span
          className="h-px flex-1 origin-left bg-[#f2f2f0]/15"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1, transition: { duration: 0.9, ease: EASE, delay: CONTENT_AT + 0.2 + i * 0.09 } }}
        />
      </div>
      {children}
    </Rise>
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
