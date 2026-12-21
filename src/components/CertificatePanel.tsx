import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type WheelEvent } from 'react'
import type { Certificate } from '../content'
import { playMapStep } from '../sound/sound'
import { EASE, PopPanel, Rise } from './PopPanel'

/**
 * A certificate as proof, in the same pop-up as the resume and the journey map (orange line,
 * scan, corners, sounds; ✕, Esc or a click outside closes it). Opens on the left, so the slide's
 * right column stays in view.
 *
 * A certificate can have several pages (the certificate, then its scorecard). It opens on the first;
 * scroll down, press ↓, swipe up or click the arrow to go to the next, and back the same way.
 * The pages slide up and down like a stack of paper, with a soft note each turn.
 */
export function CertificatePanel({ cert, onClose }: { cert: Certificate | null; onClose: () => void }) {
  const [page, setPage] = useState(0)
  const dir = useRef(1)
  const lastTurn = useRef(0)
  const wheel = useRef(0)
  const touchY = useRef(0)
  const pages = cert?.pages ?? []
  const last = pages.length - 1

  // Every time it opens: start on the certificate
  useEffect(() => {
    if (cert) setPage(0)
  }, [cert])

  const pageRef = useRef(page)
  pageRef.current = page
  const go = (to: number) => {
    const cur = pageRef.current
    const next = Math.max(0, Math.min(last, to))
    if (next === cur) return
    dir.current = next > cur ? 1 : -1
    playMapStep(next * 3, dir.current as 1 | -1)
    pageRef.current = next
    setPage(next)
  }

  // Scroll: one page per flick
  const onWheel = (e: WheelEvent) => {
    const now = performance.now()
    if (now - lastTurn.current < 650) return
    wheel.current += e.deltaY
    if (Math.abs(wheel.current) < 40) return
    lastTurn.current = now
    go(pageRef.current + (wheel.current > 0 ? 1 : -1))
    wheel.current = 0
  }

  // Arrow keys
  useEffect(() => {
    if (!cert) return
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key)) {
        e.preventDefault()
        go(pageRef.current + 1)
      }
      if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) {
        e.preventDefault()
        go(pageRef.current - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cert])

  const current = pages[page]

  // Loading state of the page on show, so there is never just a black box: a loader while it
  // downloads, an automatic retry if it fails or stalls (up to 3 tries), then a link to open it.
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  const imgRef = useRef<HTMLImageElement | null>(null)
  useEffect(() => {
    setStatus('loading')
    setAttempt(0)
  }, [current?.image])
  useEffect(() => {
    if (!current || status !== 'loading') return
    // already there (from the cache): no need to wait for an event
    const el = imgRef.current
    if (el && el.complete && el.naturalWidth > 0) {
      setStatus('ok')
      return
    }
    // stalled: try again after 6 s
    const t = window.setTimeout(() => retry(), 6000)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.image, status, attempt])
  const retry = () => {
    if (attempt >= 2) setStatus('error')
    else window.setTimeout(() => setAttempt((a) => a + 1), 400)
  }
  const src = current ? (attempt > 0 ? `${current.image}?try=${attempt}` : current.image) : ''

  return (
    <PopPanel
      open={!!cert}
      onClose={onClose}
      label="Certificate"
      className="top-[9vh] right-3 bottom-[11vh] left-3 md:left-6 md:right-[max(23rem,27vw)]"
    >
      {cert && (
        <div
          className="relative flex h-full flex-col gap-6 px-6 py-7 md:flex-row md:px-10 md:py-8"
          onWheel={onWheel}
          onTouchStart={(e) => (touchY.current = e.touches[0].clientY)}
          onTouchEnd={(e) => {
            const dy = touchY.current - e.changedTouches[0].clientY
            if (Math.abs(dy) > 40) go(pageRef.current + (dy > 0 ? 1 : -1))
          }}
        >
          <Rise i={0} className="md:w-[15rem] md:shrink-0">
            <p className="font-mono text-[10px] tracking-[0.25em] text-accent uppercase">Certificate</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">{cert.name}</h2>
            <p className="mt-3 text-sm text-[#f2f2f0]/75">{cert.issuer}</p>
            <p className="mt-1 font-mono text-xs text-accent">{cert.detail}</p>

            {/* Pages: which one you're on, click to jump */}
            {pages.length > 1 && (
              <ol className="mt-7 space-y-2">
                {pages.map((p, i) => (
                  <li key={p.label}>
                    <button
                      onClick={() => go(i)}
                      className={`group flex cursor-pointer items-center gap-3 font-mono text-[11px] transition-colors ${i === page ? 'text-[#f2f2f0]' : 'text-[#f2f2f0]/40 hover:text-[#f2f2f0]/75'}`}
                    >
                      <span
                        className={`h-px transition-all duration-500 ${i === page ? 'w-8 bg-accent' : 'w-4 bg-[#f2f2f0]/30 group-hover:w-6'}`}
                      />
                      {String(i + 1).padStart(2, '0')} · {p.label}
                    </button>
                  </li>
                ))}
              </ol>
            )}
            {current?.detail && <p className="mt-4 font-mono text-[10px] leading-relaxed text-[#f2f2f0]/55">{current.detail}</p>}

            <div className="mt-7 flex flex-wrap gap-2">
              {current && (
                <a
                  href={current.image}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#f2f2f0]/25 px-3.5 py-1.5 text-xs transition-colors hover:border-accent hover:bg-accent"
                >
                  Open full size <span aria-hidden>↗</span>
                </a>
              )}
              {cert.verify && (
                <a
                  href={cert.verify.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-accent/60 px-3.5 py-1.5 text-xs text-accent transition-colors hover:bg-accent hover:text-[#0b0b0c]"
                >
                  Verify <span aria-hidden>↗</span>
                </a>
              )}
            </div>
            {cert.verify && (
              <p className="mt-2 font-mono text-[10px] text-[#f2f2f0]/45">Verification no. {cert.verify.code}</p>
            )}
          </Rise>

          {/* The page itself: slides up to the next, down to the previous */}
          <Rise i={1} className="relative flex min-h-0 flex-1 flex-col items-center">
            <div className="relative min-h-0 w-full flex-1">
              {/* Under the picture: a loader while it downloads, or a way to open it if it can't */}
              {status !== 'ok' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 font-mono text-[11px] text-[#f2f2f0]/60">
                  {status === 'loading' ? (
                    <>
                      <span className="size-8 animate-spin rounded-full border-2 border-[#f2f2f0]/15 border-t-accent" />
                      Loading {current?.label.toLowerCase() ?? 'certificate'}…
                    </>
                  ) : (
                    <>
                      <span>Couldn't load the picture here.</span>
                      <a href={current?.image} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-4">
                        Open it in a new tab ↗
                      </a>
                    </>
                  )}
                </div>
              )}
              <AnimatePresence initial={false} custom={dir.current} mode="popLayout">
                {current && (
                  <motion.img
                    key={current.image}
                    ref={imgRef}
                    src={src}
                    onLoad={() => setStatus('ok')}
                    onError={retry}
                    alt={`${cert.name}: ${current.label}`}
                    decoding="async"
                    fetchPriority="high"
                    draggable={false}
                    custom={dir.current}
                    variants={{
                      enter: (d: number) => ({ y: d > 0 ? '60%' : '-60%', opacity: 0, scale: 0.94, rotate: d > 0 ? 2 : -2 }),
                      center: { y: '0%', opacity: 1, scale: 1, rotate: 0 },
                      exit: (d: number) => ({ y: d > 0 ? '-45%' : '45%', opacity: 0, scale: 0.94, rotate: d > 0 ? -2 : 2 }),
                    }}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.6, ease: EASE }}
                    className={`absolute inset-0 m-auto max-h-full max-w-full rounded-sm object-contain shadow-[0_20px_60px_rgba(0,0,0,0.6)] ring-1 ring-[#f2f2f0]/10 ${status === 'ok' ? '' : 'invisible'}`}
                  />
                )}
              </AnimatePresence>
            </div>

            {/* The way on: an arrow to the next page (or back up from the last) */}
            {pages.length > 1 && (
              <button
                onClick={() => go(page < last ? page + 1 : page - 1)}
                className="group mt-3 flex cursor-pointer items-center gap-2 font-mono text-[11px] text-[#f2f2f0]/60 transition-colors hover:text-accent"
              >
                {page < last ? (
                  <>
                    Scroll for {pages[page + 1].label}
                    <motion.span
                      className="text-base text-accent"
                      animate={{ y: [0, 4, 0] }}
                      transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      ↓
                    </motion.span>
                  </>
                ) : (
                  <>
                    <span className="text-base text-accent">↑</span> Back to {pages[page - 1].label}
                  </>
                )}
              </button>
            )}
          </Rise>
        </div>
      )}
    </PopPanel>
  )
}
