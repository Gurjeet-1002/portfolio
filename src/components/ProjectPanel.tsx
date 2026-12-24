import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'motion/react'
import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react'
import type { Project } from '../content'
import { playMapStep } from '../sound/sound'
import { PopPanel, Rise } from './PopPanel'

/**
 * A project's showcase, in the same pop-up as the certificates (orange line, scan, corners,
 * sounds; ✕, Esc or a click outside closes it).
 *
 * Left: its write-up (from the README): what it is, what it does, how it works, the stack,
 * and links to the live site and the code.
 * Right: its screenshots as cards in 3D, standing on a glowing grid floor with reflections.
 * The front card tilts towards the cursor with a moving glare, the others fan out behind it.
 * Scroll, use the arrow keys, swipe, or click a card or a label to bring the next one forward.
 */
export function ProjectPanel({ project, number, onClose }: { project: Project | null; number: number; onClose: () => void }) {
  const show = project?.showcase
  const shots = show?.shots ?? []
  const last = shots.length - 1
  const [active, setActive] = useState(0)
  const activeRef = useRef(0)
  // The demo video, playing over the 3D stage. While it does, the keys and the wheel belong to it.
  const [playing, setPlaying] = useState(false)
  const playingRef = useRef(false)
  playingRef.current = playing
  const videoAt = shots.findIndex((s) => s.video)
  const video = shots[videoAt]
  const lastTurn = useRef(0)
  const wheel = useRef(0)
  const touchX = useRef(0)

  useEffect(() => {
    if (project) {
      activeRef.current = 0
      setActive(0)
    }
    setPlaying(false)
  }, [project])

  const go = (to: number) => {
    const next = Math.max(0, Math.min(last, to))
    if (next === activeRef.current) return
    setPlaying(false)
    playMapStep(next * 2, next > activeRef.current ? 1 : -1)
    activeRef.current = next
    setActive(next)
  }

  const stage = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const play = () => {
    go(videoAt)
    setPlaying(true)
    // On phones the stage is below the write-up: bring it into view. (Not scrollIntoView, which
    // would also scroll the pop-up's own frame out of place.)
    const box = scroller.current
    if (box && stage.current) {
      const top = stage.current.getBoundingClientRect().top - box.getBoundingClientRect().top
      box.scrollBy({ top: top - 60, behavior: 'smooth' })
    }
  }

  const onWheel = (e: WheelEvent) => {
    if (playingRef.current) return
    const now = performance.now()
    if (now - lastTurn.current < 550) return
    wheel.current += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    if (Math.abs(wheel.current) < 40) return
    lastTurn.current = now
    go(activeRef.current + (wheel.current > 0 ? 1 : -1))
    wheel.current = 0
  }

  useEffect(() => {
    if (!project) return
    const onKey = (e: KeyboardEvent) => {
      if (playingRef.current) {
        // Esc puts the video away first; a second Esc closes the pop-up
        if (e.key === 'Escape') {
          e.stopImmediatePropagation()
          setPlaying(false)
        }
        return
      }
      if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) {
        e.preventDefault()
        go(activeRef.current + 1)
      }
      if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) {
        e.preventDefault()
        go(activeRef.current - 1)
      }
    }
    // capture: so this hears Esc before the pop-up does
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project])

  // The cursor over the stage, -1..1 each way: the whole stack leans towards it
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const rotY = useSpring(useTransform(px, (v) => v * 9), { stiffness: 120, damping: 18 })
  const rotX = useSpring(useTransform(py, (v) => -v * 6), { stiffness: 120, damping: 18 })
  // The glare on the front card follows the cursor
  const gx = useTransform(px, (v) => `${50 + v * 45}%`)
  const gy = useTransform(py, (v) => `${50 + v * 45}%`)
  const glare = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgba(255,255,255,0.16), transparent 55%)`
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    px.set(((e.clientX - r.left) / r.width) * 2 - 1)
    py.set(((e.clientY - r.top) / r.height) * 2 - 1)
  }
  const onLeave = () => {
    px.set(0)
    py.set(0)
  }

  return (
    <PopPanel
      open={!!show}
      onClose={onClose}
      label="Project"
      className="top-[8vh] right-3 bottom-[10vh] left-3 md:left-6 md:right-[max(23rem,27vw)]"
    >
      {project && show && (
        <div ref={scroller} className="relative flex h-full flex-col gap-6 overflow-y-auto px-6 py-7 md:flex-row md:overflow-hidden md:px-9 md:py-8">
          {/* The write-up */}
          <Rise i={0} className="md:w-[17rem] md:shrink-0 md:overflow-y-auto md:pr-1 [scrollbar-width:none]">
            <p className="font-mono text-[10px] tracking-[0.25em] text-accent uppercase">Project · {String(number).padStart(2, '0')}</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight md:text-[1.7rem]">{project.name}</h2>
            <p className="mt-2 text-sm leading-snug font-medium text-[#f2f2f0]/85">{show.tagline}</p>
            <p className="mt-3 text-[12px] leading-relaxed text-[#f2f2f0]/65">{show.about}</p>

            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={show.live}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-xs font-medium text-[#0b0b0c] transition-transform hover:scale-105"
              >
                Live site <span aria-hidden>↗</span>
              </a>
              <a
                href={show.repo}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#f2f2f0]/25 px-3.5 py-1.5 text-xs transition-colors hover:border-accent hover:text-accent"
              >
                Code on GitHub <span aria-hidden>↗</span>
              </a>
              {video && (
                <button
                  onClick={play}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-accent/60 px-3.5 py-1.5 text-xs text-accent transition-colors hover:bg-accent hover:text-[#0b0b0c]"
                >
                  <span aria-hidden className="text-[9px]">▶</span> Watch the video
                </button>
              )}
            </div>

            {/* For interviewers: the part that normally needs a login, open to try */}
            {show.tryIt && (
              <a
                href={show.tryIt.url}
                target="_blank"
                rel="noreferrer"
                className="group mt-3 block rounded-md border border-accent/50 bg-accent/10 px-3.5 py-2.5 transition-colors hover:border-accent hover:bg-accent/20"
              >
                <span className="block text-xs font-medium text-accent">
                  {show.tryIt.label} <span aria-hidden className="inline-block transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
                </span>
                <span className="mt-1 block text-[11px] leading-snug text-[#f2f2f0]/65">{show.tryIt.note}</span>
              </a>
            )}

            <p className="mt-6 font-mono text-[10px] text-[#f2f2f0]/45">What it does</p>
            <ul className="mt-2 space-y-1.5 text-[12px] leading-snug">
              {show.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <span className="text-accent">–</span>
                  {f}
                </li>
              ))}
            </ul>

            <p className="mt-6 font-mono text-[10px] text-[#f2f2f0]/45">How it works</p>
            <ol className="relative mt-2 space-y-2.5 border-l border-dashed border-accent/40 pl-4">
              {show.pipeline.map((p, i) => (
                <li key={p.step} className="relative">
                  <span className="absolute top-[5px] -left-[19.5px] size-[7px] rounded-full bg-accent shadow-[0_0_8px_#ff5b1f]" />
                  <p className="font-mono text-[11px]">
                    <span className="text-[#f2f2f0]/40">{i + 1} ·</span> {p.step}
                  </p>
                  <p className="text-[11px] text-[#f2f2f0]/55">{p.note}</p>
                </li>
              ))}
            </ol>

            <p className="mt-6 font-mono text-[10px] text-[#f2f2f0]/45">Built with</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {show.stack.map((t) => (
                <span key={t} className="rounded-sm border border-[#f2f2f0]/15 px-1.5 py-0.5 font-mono text-[10px]">
                  {t}
                </span>
              ))}
            </div>
          </Rise>

          {/* The 3D stage */}
          <Rise i={1} className="relative flex min-h-[20rem] flex-1 flex-col">
            <div
              ref={stage}
              className="relative flex-1 overflow-hidden rounded-sm"
              style={{ perspective: '1300px' }}
              onPointerMove={onMove}
              onPointerLeave={onLeave}
              onWheel={onWheel}
              onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (playingRef.current) return
                const dx = touchX.current - e.changedTouches[0].clientX
                if (Math.abs(dx) > 40) go(activeRef.current + (dx > 0 ? 1 : -1))
              }}
            >
              {/* A glowing grid floor, running away in perspective */}
              <div
                aria-hidden
                className="absolute inset-x-[-40%] bottom-[-22%] h-[80%] origin-bottom"
                style={{
                  transform: 'rotateX(72deg)',
                  backgroundImage:
                    'linear-gradient(rgba(255,91,31,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,91,31,0.4) 1px, transparent 1px)',
                  backgroundSize: '56px 56px',
                  maskImage: 'radial-gradient(ellipse at 50% 10%, black 15%, transparent 70%)',
                }}
              />
              {/* A soft orange glow behind the front card */}
              <div aria-hidden className="absolute top-[47%] left-1/2 h-[45%] w-[55%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/20 blur-[70px]" />

              {/* the whole stack floats gently and leans towards the cursor */}
              <motion.div
                className="absolute inset-0"
                style={{ transformStyle: 'preserve-3d', rotateX: rotX, rotateY: rotY }}
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              >
                {shots.map((s, i) => {
                  const k = i - active
                  const a = Math.abs(k)
                  return (
                    <motion.button
                      key={s.image}
                      onClick={() => (s.video && i === active ? play() : go(i))}
                      aria-label={s.video ? `Play: ${s.label}` : `Screenshot: ${s.label}`}
                      className="absolute top-[47%] left-1/2 w-[62%] cursor-pointer"
                      style={{ transformStyle: 'preserve-3d', zIndex: 10 - a }}
                      initial={false}
                      animate={{
                        x: `calc(-50% + ${k * 34}%)`,
                        y: '-50%',
                        z: -a * 170,
                        rotateY: k === 0 ? 0 : k > 0 ? -32 : 32,
                        opacity: a > 2 ? 0 : 1 - a * 0.28,
                        scale: k === 0 ? 1 : 0.9,
                      }}
                      transition={{ type: 'spring', stiffness: 110, damping: 19 }}
                    >
                      {/* the card */}
                      <div className="relative overflow-hidden rounded-md shadow-[0_30px_70px_rgba(0,0,0,0.7)] ring-1 ring-[#f2f2f0]/15">
                        {/* a browser bar, so it reads as a website */}
                        <div className="flex items-center gap-1.5 border-b border-[#f2f2f0]/10 bg-[#161618] px-2.5 py-1.5">
                          <span className="size-[6px] rounded-full bg-[#f2f2f0]/25" />
                          <span className="size-[6px] rounded-full bg-[#f2f2f0]/25" />
                          <span className="size-[6px] rounded-full bg-accent/80" />
                          <span className="ml-2 truncate font-mono text-[8px] text-[#f2f2f0]/45">
                            {show.live.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                          </span>
                        </div>
                        <img src={s.image} alt={`${project.name}: ${s.label}`} draggable={false} className="block w-full" />
                        {k === 0 && <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: glare }} />}
                        {s.video && (
                          <span aria-hidden className="absolute inset-0 flex items-center justify-center">
                            <span className="flex size-14 items-center justify-center rounded-full bg-accent pl-1 text-xl text-[#0b0b0c] shadow-[0_0_40px_rgba(255,91,31,0.7)]">
                              ▶
                            </span>
                          </span>
                        )}
                        {k !== 0 && <div aria-hidden className="absolute inset-0 bg-[#0b0b0c]/35" />}
                      </div>
                      {/* its reflection on the floor */}
                      <div
                        aria-hidden
                        className="pointer-events-none relative mt-1.5 aspect-[16/4] overflow-hidden rounded-md opacity-25"
                        style={{
                          transform: 'scaleY(-1)',
                          maskImage: 'linear-gradient(to top, black, transparent 90%)',
                        }}
                      >
                        <img src={s.image} alt="" className="absolute bottom-0 block w-full" />
                      </div>
                    </motion.button>
                  )
                })}
              </motion.div>

              {/* The demo video, over the stage (it only downloads when played) */}
              <AnimatePresence>
                {playing && video && (
                  <motion.div
                    className="absolute inset-0 z-20 flex items-center justify-center bg-[#0b0b0c]/85 p-2"
                    onClick={(e) => e.target === e.currentTarget && setPlaying(false)}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.2 } }}
                  >
                    <motion.video
                      src={video.video}
                      poster={video.image}
                      controls
                      autoPlay
                      playsInline
                      aria-label={`${project.name}: ${video.label}`}
                      className="max-h-full w-full rounded-md bg-black shadow-[0_30px_70px_rgba(0,0,0,0.7)] ring-1 ring-accent/50"
                      initial={{ scale: 0.62, rotateX: 14 }}
                      animate={{ scale: 1, rotateX: 0 }}
                      transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Which card, and where you are */}
              <p className="pointer-events-none absolute top-3 right-3 font-mono text-[10px] text-[#f2f2f0]/45">
                {String(active + 1).padStart(2, '0')} / {String(shots.length).padStart(2, '0')}
              </p>
            </div>

            {/* Caption and labels */}
            <motion.p
              key={active}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 min-h-[2.4em] text-center text-[12px] text-[#f2f2f0]/70"
            >
              {shots[active]?.caption}
            </motion.p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
              {shots.map((s, i) => (
                <button
                  key={s.label}
                  onClick={() => go(i)}
                  className={`group flex cursor-pointer items-center gap-2 font-mono text-[10px] transition-colors ${i === active ? 'text-[#f2f2f0]' : 'text-[#f2f2f0]/40 hover:text-[#f2f2f0]/75'}`}
                >
                  <span className={`h-px transition-all duration-500 ${i === active ? 'w-6 bg-accent' : 'w-3 bg-[#f2f2f0]/30'}`} />
                  {s.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-center font-mono text-[9px] text-[#f2f2f0]/35">{playing ? 'Esc or click a label to go back' : 'scroll · ← → · or click a card'}</p>
          </Rise>
        </div>
      )}
    </PopPanel>
  )
}
