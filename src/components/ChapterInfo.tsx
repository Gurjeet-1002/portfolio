import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react'
import { useRef, useState } from 'react'
import { contacts, site, type Certificate, type Chapter, type Contact, type Project } from '../content'
import { Appear, CountUp, Highlighted, MagneticButton, RevealLines } from './HeroBits'
import { JourneyMapCard } from './JourneyMap'
import { SocialIcon } from './SocialIcon'

interface Props {
  chapter: Chapter
  next?: Chapter
  onNext: () => void
  onResume: () => void
  onOpenMap: () => void
  onOpenCert: (cert: Certificate) => void
  onOpenProject: (project: Project) => void
}

const fade = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -16 },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
}

/** Left and right text columns plus the "Next" link, swapped per chapter. */
export function ChapterInfo({ chapter, next, onNext, onResume, onOpenMap, onOpenCert, onOpenProject }: Props) {
  return (
    <AnimatePresence mode="wait">
      <motion.div key={chapter.id} className="absolute inset-0" {...fade}>
        {/* The text column is a little narrower beside the TECH STACK terminal, so it never runs under it */}
        <div
          className={`pointer-events-auto absolute top-[11vh] right-5 left-5 md:top-[14vh] md:right-auto md:left-6 ${chapter.dots === 'terminal' || chapter.dots === 'hackathon' || chapter.dots === 'projects' || chapter.dots === 'connect' ? 'max-w-[24rem]' : 'max-w-[29rem]'}`}
        >
          {chapter.kind === 'intro' && <IntroText onStart={onNext} onResume={onResume} />}
          {chapter.kind === 'chapter' && <ChapterText chapter={chapter} />}
          {chapter.kind === 'chapter' && (
            <SmallScreenExtras chapter={chapter} onOpenMap={onOpenMap} onOpenCert={onOpenCert} onOpenProject={onOpenProject} />
          )}
          {chapter.kind === 'contact' && <ContactText chapter={chapter} />}
        </div>

        {chapter.kind === 'chapter' && <RightColumn chapter={chapter} onOpenMap={onOpenMap} onOpenCert={onOpenCert} onOpenProject={onOpenProject} />}

        {chapter.kind === 'contact' && <ContactRight />}

        {chapter.kind === 'intro' && <ScrollHint />}

        <button
          onClick={onNext}
          className="pointer-events-auto absolute bottom-[4.75rem] left-5 cursor-pointer text-xs font-medium underline underline-offset-4 transition-colors hover:text-accent md:left-6"
        >
          {next ? `Next: ${next.label} ↓` : 'Back to start ↑'}
        </button>
      </motion.div>
    </AnimatePresence>
  )
}

function IntroText({ onStart, onResume }: { onStart: () => void; onResume: () => void }) {
  return (
    <>
      <h1 className="text-[1.7rem] leading-[1.1] font-medium tracking-tight md:text-[2.15rem]">
        <RevealLines text={site.headline} delay={0.25} />
      </h1>

      <Appear delay={0.6}>
        <p className="mt-3 text-[13px] leading-relaxed text-fg/75 md:mt-5 md:text-base">
          <Highlighted text={site.intro} />
        </p>
      </Appear>

      <Appear delay={0.75} className="mt-4 flex items-center gap-4 md:mt-6">
        <MagneticButton
          onClick={onStart}
          className="group flex cursor-pointer items-center gap-2 rounded-full bg-fg py-2 pr-2 pl-4 text-xs font-medium text-bg"
        >
          {site.cta}
          <span className="relative flex size-5 items-center justify-center overflow-hidden rounded-full bg-bg text-fg">
            <span className="transition-transform duration-300 group-hover:translate-y-[140%]">↓</span>
            <span className="absolute -translate-y-[140%] transition-transform duration-300 group-hover:translate-y-0">↓</span>
          </span>
        </MagneticButton>
        <button
          onClick={onResume}
          className="group flex cursor-pointer items-center gap-2 rounded-full border border-fg/25 py-2 pr-2 pl-4 text-xs font-medium transition-colors hover:border-accent hover:text-accent"
        >
          Resume
          <span className="relative flex size-5 items-center justify-center overflow-hidden rounded-full border border-current">
            <span className="transition-transform duration-300 group-hover:-translate-y-[140%]">↗</span>
            <span className="absolute translate-y-[140%] transition-transform duration-300 group-hover:translate-y-0">↗</span>
          </span>
        </button>
      </Appear>

      <Appear delay={0.95} className="mt-4 grid max-w-[22rem] grid-cols-3 border-t border-line pt-3 md:mt-9 md:pt-4">
        {site.stats.map((s, i) => (
          <div key={s.label}>
            <p className="text-2xl font-medium tabular-nums">
              <CountUp value={s.value} delay={1 + i * 0.1} />
              {s.plus && <span className="text-accent">+</span>}
            </p>
            <p className="mt-0.5 font-mono text-[9px] tracking-wide text-muted uppercase">{s.label}</p>
          </div>
        ))}
      </Appear>
    </>
  )
}

function ChapterText({ chapter }: { chapter: Chapter }) {
  return (
    <>
      <h2 className="text-4xl font-semibold tracking-tight md:text-5xl">
        {/* the dash and the trailing dots in orange; a leading ">" is a terminal prompt (orange)
            and gets a blinking cursor after the word */}
        {chapter.years?.split(/(—|…|^> ?)/).map((part, i) =>
          part === '—' || part === '…' || part.startsWith('>') ? (
            <span key={i} className={part.startsWith('>') ? 'mr-1 font-mono text-accent' : 'text-accent'}>
              {part.trim()}
            </span>
          ) : (
            part
          ),
        )}
        {chapter.years?.startsWith('>') && (
          <span aria-hidden className="ml-1.5 inline-block h-[0.8em] w-[0.45em] translate-y-[0.06em] animate-[blink_1.1s_steps(1)_infinite] bg-accent" />
        )}
        {chapter.headlineIcon === 'laptop' && <BlinkingLaptop />}
        {chapter.headlineIcon === 'code' && <CodeSymbol />}
      </h2>
      <p className="mt-2 font-mono text-[11px] text-muted">{chapter.role}</p>
      <p className="mt-3 text-base leading-snug font-medium md:mt-5 md:text-lg">{chapter.summary}</p>
      {/* cut to three lines on phones, so it never runs into the 3D letters */}
      <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-fg/75 md:mt-3 md:line-clamp-none md:text-sm">
        {chapter.description && <Highlighted text={chapter.description} />}
      </p>
    </>
  )
}

/**
 * A small orange laptop after a headline: the outline stays, the screen lights up and goes dark
 * like a blinking cursor, and a little prompt with a cursor sits on it.
 */
function BlinkingLaptop() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 40 28"
      className="ml-2.5 inline-block h-[0.78em] w-auto translate-y-[0.02em] align-baseline text-accent"
      fill="none"
    >
      {/* the screen's glow, blinking */}
      <rect x="6" y="3" width="28" height="17" rx="1.5" className="animate-[blink_1.1s_steps(1)_infinite]" fill="currentColor" opacity="0.28" />
      {/* the lid and the base */}
      <rect x="5" y="2" width="30" height="19" rx="2.5" stroke="currentColor" strokeWidth="2.6" />
      <path d="M1.5 24.5h37l-2.2 2.5H3.7z" fill="currentColor" />
      {/* a prompt and a cursor on the screen */}
      <path d="M11 9l3.5 2.5L11 14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="17" y="12" width="6" height="2.4" fill="currentColor" className="animate-[blink_1.1s_steps(1)_infinite]" />
    </svg>
  )
}

/**
 * An orange </> after the PROJECTS headline: the brackets breathe in and out like code being
 * opened and closed, and the slash flips over every few seconds.
 */
function CodeSymbol() {
  return (
    <svg aria-hidden viewBox="0 0 44 28" className="ml-2.5 inline-block h-[0.72em] w-auto translate-y-[0.02em] align-baseline text-accent" fill="none">
      <path d="M12 5L3.5 14 12 23" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" className="animate-[code-left_2.4s_ease-in-out_infinite]" />
      <path d="M32 5l8.5 9L32 23" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" className="animate-[code-right_2.4s_ease-in-out_infinite]" />
      <path d="M25.5 3.5L18.5 24.5" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" className="origin-center animate-[code-slash_4.8s_cubic-bezier(.65,0,.35,1)_infinite] [transform-box:fill-box]" />
    </svg>
  )
}

function ContactText({ chapter }: { chapter: Chapter }) {
  return (
    <>
      <h2 className="text-4xl font-semibold tracking-tight md:text-5xl">{chapter.summary}</h2>
      <p className="mt-4 text-sm text-fg/75">{chapter.description}</p>
      {/* Profiles on the left; email and phone on the right (below them on tablets) */}
      <div className="hidden sm:block">
        <ContactList side="online" title="Find me online" from={-1} />
        <div className="lg:hidden">
          <ContactList side="direct" title="Write or call" from={-1} />
        </div>
      </div>
      {/* On phones: every app as an icon, four to a row, so it all fits above the timeline */}
      <div className="mt-6 grid grid-cols-4 gap-x-2 gap-y-4 sm:hidden">
        {contacts.map((c, i) => (
          <motion.a
            key={c.id}
            href={c.url}
            target={c.url.startsWith('http') ? '_blank' : undefined}
            rel="noreferrer"
            initial={{ opacity: 0, y: 14, rotateX: 50 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.15 + i * 0.05 }}
            className="flex flex-col items-center gap-1.5 text-center"
          >
            <SocialIcon id={c.id} className="size-12 rounded-[12px] shadow-[0_8px_18px_rgba(0,0,0,0.55)]" />
            <span className="font-mono text-[9px] leading-tight text-fg/70">{c.label}</span>
          </motion.a>
        ))}
      </div>
    </>
  )
}

/** The direct-contact column on the right of the CONNECT slide (wide screens) */
function ContactRight() {
  return (
    <div className="pointer-events-auto absolute top-[13vh] right-5 hidden w-[21rem] lg:block md:right-8">
      <ContactList side="direct" title="Write or call" from={1} />
    </div>
  )
}

/** One side's contacts, flipping in one by one from that side */
function ContactList({ side, title, from }: { side: Contact['side']; title: string; from: -1 | 1 }) {
  return (
    <div className="mt-6" style={{ perspective: '900px' }}>
      <p className="mb-2 font-mono text-[10px] text-muted">{title}</p>
      <div className="grid gap-2">
        {contacts
          .filter((c) => c.side === side)
          .map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, rotateY: from * 55, x: from * 40 }}
              animate={{ opacity: 1, rotateY: 0, x: 0 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.2 + i * 0.08 }}
            >
              <ContactRow contact={c} />
            </motion.div>
          ))}
      </div>
    </div>
  )
}

/** A contact as a card that leans towards the cursor in 3D, with a glare, its icon lifting off it */
function ContactRow({ contact: c }: { contact: Contact }) {
  const [copied, setCopied] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const rotateY = useSpring(px, { stiffness: 170, damping: 16 })
  const rotateX = useSpring(py, { stiffness: 170, damping: 16 })
  const gx = useMotionValue(50)
  const gy = useMotionValue(50)
  const glare = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.13), transparent 55%)`
  return (
    <motion.div
      ref={ref}
      onPointerMove={(e) => {
        const r = ref.current!.getBoundingClientRect()
        const x = (e.clientX - r.left) / r.width
        const y = (e.clientY - r.top) / r.height
        px.set((x - 0.5) * 14)
        py.set(-(y - 0.5) * 22)
        gx.set(x * 100)
        gy.set(y * 100)
      }}
      onPointerLeave={() => {
        px.set(0)
        py.set(0)
      }}
      style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
      className="group relative flex items-center gap-2.5 rounded-md border border-line bg-bg/60 p-2 backdrop-blur-sm transition-[border-color,box-shadow] hover:border-accent/70 hover:shadow-[0_12px_30px_rgba(0,0,0,0.5),0_0_24px_rgba(255,91,31,0.12)]"
    >
      <motion.span aria-hidden className="pointer-events-none absolute inset-0 rounded-md" style={{ background: glare }} />
      <a
        href={c.url}
        target={c.url.startsWith('http') ? '_blank' : undefined}
        rel="noreferrer"
        className="flex min-w-0 flex-1 items-center gap-2.5 [transform-style:preserve-3d]"
      >
        <span className="shrink-0 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" style={{ transform: 'translateZ(18px)' }}>
          <SocialIcon id={c.id} className="block size-8 rounded-[8px] shadow-[0_6px_14px_rgba(0,0,0,0.5)]" />
        </span>
        <span className="min-w-0">
          <span className="block font-mono text-[9px] tracking-wide text-muted uppercase">{c.label}</span>
          <span className="block truncate text-[12px] font-medium transition-colors group-hover:text-accent" title={c.value}>
            {c.value}
          </span>
        </span>
      </a>
      {c.copy ? (
        <button
          onClick={() => {
            navigator.clipboard?.writeText(c.copy!).then(() => {
              setCopied(true)
              setTimeout(() => setCopied(false), 1400)
            })
          }}
          aria-label={`Copy ${c.label}`}
          className="shrink-0 cursor-pointer rounded-sm border border-line px-1.5 py-0.5 font-mono text-[9px] text-muted transition-colors hover:border-accent hover:text-accent"
        >
          {copied ? 'copied ✓' : 'copy'}
        </button>
      ) : (
        <span className="shrink-0 font-mono text-[11px] text-accent">↗</span>
      )}
    </motion.div>
  )
}

/**
 * Phones, tablets and narrow windows have no room for the right column, so what it opens (the
 * projects, the certificates and the journey map) sits under the text instead.
 */
function SmallScreenExtras({
  chapter,
  onOpenMap,
  onOpenCert,
  onOpenProject,
}: {
  chapter: Chapter
  onOpenMap: () => void
  onOpenCert: (cert: Certificate) => void
  onOpenProject: (project: Project) => void
}) {
  const pill =
    'cursor-pointer rounded-full border border-accent/60 bg-bg/60 px-3.5 py-2 text-left text-xs font-medium transition-colors hover:bg-accent hover:text-[#0b0b0c]'
  const shown = chapter.stops ? [] : (chapter.projects?.filter((p) => p.showcase) ?? [])
  return (
    <div className="mt-3 lg:hidden">
      {chapter.stops && (
        <button onClick={onOpenMap} className={pill}>
          Open the journey map ↗
        </button>
      )}
      {chapter.certificates && (
        <div className="flex flex-wrap gap-2">
          {chapter.certificates.map((c) => (
            <button key={c.name} onClick={() => onOpenCert(c)} className={pill}>
              {c.name} ↗
            </button>
          ))}
        </div>
      )}
      {shown.length > 0 && (
        <div className="grid grid-cols-4 gap-2">
          {shown.map((p) => (
            <ProjectCard key={p.name} project={p} onOpen={() => onOpenProject(p)} />
          ))}
        </div>
      )}
    </div>
  )
}

function RightColumn({
  chapter,
  onOpenMap,
  onOpenCert,
  onOpenProject,
}: {
  chapter: Chapter
  onOpenMap: () => void
  onOpenCert: (cert: Certificate) => void
  onOpenProject: (project: Project) => void
}) {
  return (
    <div className="pointer-events-auto absolute top-[13vh] right-5 hidden w-[18rem] text-[13px] leading-snug lg:block md:right-8">
      {/* A journey map (click to open it) when the chapter has stops, otherwise the "What I did" list */}
      {chapter.stops ? (
        <JourneyMapCard stops={chapter.stops} onOpen={onOpenMap} />
      ) : (
        <>
          <p className="font-mono text-[10px] text-muted">{chapter.didLabel ?? 'What I did'}</p>
          <ul className="mt-2 space-y-1.5">
            {chapter.did?.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="text-muted">–</span>
                {item}
              </li>
            ))}
          </ul>
        </>
      )}

      {/* With a journey map the column holds only the map, so the slide stays uncluttered */}
      {!chapter.stops && chapter.stack && (
        <>
          <p className="mt-6 font-mono text-[10px] text-muted">Stack</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {chapter.stack.map((tech) => (
              <span key={tech} className="rounded-sm border border-line px-1.5 py-0.5 font-mono text-[10px]">
                {tech}
              </span>
            ))}
          </div>
        </>
      )}

      {!chapter.stops && chapter.projects && (
        <>
          <p className="mt-6 font-mono text-[10px] text-muted">Projects</p>
          {/* A project with a showcase gets a 3D card that opens it */}
          <div className="grid grid-cols-3 gap-2.5">
            {chapter.projects
              .filter((p) => p.showcase)
              .map((p) => (
                <ProjectCard key={p.name} project={p} onOpen={() => onOpenProject(p)} />
              ))}
            {/* the plain links fill the rest of the cards' last row, so the column stays short */}
            <ul className="col-span-2 mt-2.5 space-y-1 self-center">
              {chapter.projects.filter((p) => !p.showcase).map((p) => (
                <li key={p.name} className="flex items-center gap-2">
                  <span className="text-muted">–</span>
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-2 transition-colors hover:text-accent"
                  >
                    {p.name}
                  </a>
                  {p.hasCase && (
                    <span className="rounded-sm border border-line px-1 font-mono text-[9px]">case</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {/* Proof: each certificate opens in a pop-up */}
      {chapter.certificates && (
        <>
          <p className="mt-6 font-mono text-[10px] text-muted">Certificates</p>
          <ul className="mt-2 space-y-1.5">
            {chapter.certificates.map((c) => (
              <li key={c.name} className="flex gap-2">
                <span className="text-muted">–</span>
                <button
                  onClick={() => onOpenCert(c)}
                  className="group cursor-pointer text-left"
                >
                  <span className="underline underline-offset-2 transition-colors group-hover:text-accent">
                    {c.name}
                  </span>{' '}
                  <span className="text-accent">↗</span>
                  <span className="mt-0.5 block font-mono text-[10px] text-muted">{c.detail}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

/**
 * A project on the slide: its first screenshot as a small card that leans towards the cursor in 3D,
 * with a glare and a second screenshot peeking out behind it. Click to open the 3D showcase.
 */
function ProjectCard({ project, onOpen }: { project: Project; onOpen: () => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const rotateY = useSpring(px, { stiffness: 150, damping: 15 })
  const rotateX = useSpring(py, { stiffness: 150, damping: 15 })
  const gx = useMotionValue(50)
  const gy = useMotionValue(30)
  const glare = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.22), transparent 60%)`
  const shots = project.showcase!.shots
  return (
    <div className="mt-2.5" style={{ perspective: '700px' }}>
      <motion.button
        ref={ref}
        onClick={onOpen}
        onPointerMove={(e) => {
          const r = ref.current!.getBoundingClientRect()
          const x = (e.clientX - r.left) / r.width
          const y = (e.clientY - r.top) / r.height
          px.set((x - 0.5) * 22)
          py.set(-(y - 0.5) * 16)
          gx.set(x * 100)
          gy.set(y * 100)
        }}
        onPointerLeave={() => {
          px.set(0)
          py.set(0)
        }}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="group relative block w-full cursor-pointer text-left"
      >
        {/* a second screenshot behind, pushed back in depth */}
        <img
          src={shots[3]?.image ?? shots[0].image}
          alt=""
          className="absolute inset-x-2 top-0 w-[calc(100%-1rem)] rounded-sm opacity-50 ring-1 ring-fg/15 transition-transform duration-500 group-hover:-translate-y-3"
          style={{ transform: 'translateZ(-30px) translateY(-6px)' }}
        />
        <div className="relative overflow-hidden rounded-sm shadow-[0_14px_30px_rgba(0,0,0,0.5)] ring-1 ring-fg/20 transition-shadow group-hover:ring-accent">
          <img src={shots[0].image} alt={`${project.name}: screenshot`} className="block w-full" />
          <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: glare }} />
          <span className="absolute right-1 bottom-1 rounded-sm bg-accent px-1 py-px font-mono text-[8px] text-[#0b0b0c]">
            3D ↗
          </span>
        </div>
        <p className="mt-1.5 text-[12px] leading-tight font-medium underline underline-offset-2 transition-colors group-hover:text-accent" style={{ transform: 'translateZ(20px)' }}>
          {project.name}
        </p>
      </motion.button>
      {/* (in the small-screen row there is no room: the pop-up has both links) */}
      <p className="mt-1 hidden gap-2.5 font-mono text-[10px] lg:flex">
        <a href={project.showcase!.live} target="_blank" rel="noreferrer" className="text-accent hover:underline">
          Live ↗
        </a>
        <a href={project.showcase!.repo} target="_blank" rel="noreferrer" className="text-muted transition-colors hover:text-fg">
          Code ↗
        </a>
      </p>
    </div>
  )
}

/** Little mouse icon with a moving wheel dot, centred above the timeline on the intro. */
function ScrollHint() {
  return (
    <div className="absolute bottom-[4.5rem] left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
      <div className="flex h-9 w-6 justify-center rounded-full border border-fg/60 pt-2">
        <motion.span
          className="block h-1.5 w-0.5 rounded-full bg-fg"
          animate={{ y: [0, 8, 0], opacity: [1, 0.2, 1] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
      <span className="font-mono text-[11px]">Scroll down</span>
    </div>
  )
}
