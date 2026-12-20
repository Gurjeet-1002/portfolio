import { AnimatePresence, motion } from 'motion/react'
import { site, type Chapter } from '../content'
import { Appear, CountUp, MagneticButton, RevealLines } from './HeroBits'

interface Props {
  chapter: Chapter
  next?: Chapter
  onNext: () => void
}

const fade = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -16 },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
}

/** Left and right text columns plus the "Next" link, swapped per chapter. */
export function ChapterInfo({ chapter, next, onNext }: Props) {
  return (
    <AnimatePresence mode="wait">
      <motion.div key={chapter.id} className="absolute inset-0" {...fade}>
        <div className="pointer-events-auto absolute top-[14vh] left-5 max-w-[22rem] md:left-6">
          {chapter.kind === 'intro' && <IntroText onStart={onNext} />}
          {chapter.kind === 'chapter' && <ChapterText chapter={chapter} />}
          {chapter.kind === 'contact' && <ContactText chapter={chapter} />}
        </div>

        {chapter.kind === 'chapter' && <RightColumn chapter={chapter} />}

        {chapter.kind === 'intro' && <ScrollHint />}
        {chapter.kind === 'intro' && <PortraitCaption />}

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

function IntroText({ onStart }: { onStart: () => void }) {
  return (
    <>
      <Appear delay={0.1}>
        <span className="inline-flex items-center gap-2 rounded-full border border-line px-2.5 py-1 font-mono text-[10px] tracking-wide uppercase">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75" />
            <span className="relative inline-flex size-1.5 rounded-full bg-accent" />
          </span>
          {site.status}
        </span>
      </Appear>

      <h1 className="mt-5 text-[1.7rem] leading-[1.08] font-medium tracking-tight md:text-[2.1rem]">
        <RevealLines text={site.headline} delay={0.25} />
      </h1>

      <Appear delay={0.6}>
        <p className="mt-4 text-sm leading-snug text-fg/75">{site.intro}</p>
      </Appear>

      <Appear delay={0.75} className="mt-6 flex items-center gap-4">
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
        <span className="font-mono text-[10px] text-muted">or scroll down</span>
      </Appear>

      <Appear delay={0.95} className="mt-10 grid max-w-[20rem] grid-cols-3 border-t border-line pt-4">
        {site.stats.map((s, i) => (
          <div key={s.label}>
            <p className="text-xl font-medium tabular-nums">
              <CountUp value={s.value} delay={1 + i * 0.1} plain={s.plain} />
              {!s.plain && <span className="text-accent">+</span>}
            </p>
            <p className="mt-0.5 font-mono text-[9px] tracking-wide text-muted uppercase">{s.label}</p>
          </div>
        ))}
      </Appear>
    </>
  )
}

/** A small mono caption on the right, pointing at the dotted portrait and telling you what it does. */
function PortraitCaption() {
  return (
    <Appear delay={1.2} className="pointer-events-none absolute top-[38vh] right-5 hidden w-72 md:block md:right-6">
      <div className="flex items-center gap-2">
        <span className="h-px w-10 bg-fg/40" />
        <span className="font-mono text-[10px] whitespace-nowrap text-muted">{site.portraitCaption}</span>
      </div>
      <p className="mt-2 pl-12 font-mono text-[10px] leading-relaxed text-fg/80">
        Hover to light it up
        <br />
        Tap to send a ripple
      </p>
    </Appear>
  )
}

function ChapterText({ chapter }: { chapter: Chapter }) {
  return (
    <>
      <h2 className="text-4xl font-semibold tracking-tight md:text-5xl">{chapter.years}</h2>
      <p className="mt-2 font-mono text-[11px] text-muted">{chapter.role}</p>
      <p className="mt-5 text-lg leading-snug font-medium">{chapter.summary}</p>
      <p className="mt-3 text-[13px] leading-snug text-fg/75">{chapter.description}</p>
    </>
  )
}

function ContactText({ chapter }: { chapter: Chapter }) {
  return (
    <>
      <h2 className="text-4xl font-semibold tracking-tight md:text-5xl">{chapter.summary}</h2>
      <p className="mt-4 text-sm text-fg/75">{chapter.description}</p>
      <a
        href={`mailto:${site.email}`}
        className="mt-6 inline-block rounded-full bg-fg px-4 py-2 text-xs font-medium text-bg transition-transform hover:scale-105"
      >
        {site.email} ↗
      </a>
    </>
  )
}

function RightColumn({ chapter }: { chapter: Chapter }) {
  return (
    <div className="pointer-events-auto absolute top-[14vh] right-5 hidden w-[18rem] text-[13px] leading-snug lg:block md:right-6">
      <p className="font-mono text-[10px] text-muted">What I did</p>
      <ul className="mt-2 space-y-1.5">
        {chapter.did?.map((item) => (
          <li key={item} className="flex gap-2">
            <span className="text-muted">–</span>
            {item}
          </li>
        ))}
      </ul>

      {chapter.stack && (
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

      {chapter.projects && (
        <>
          <p className="mt-6 font-mono text-[10px] text-muted">Projects</p>
          <ul className="mt-2 space-y-1">
            {chapter.projects.map((p) => (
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
        </>
      )}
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
