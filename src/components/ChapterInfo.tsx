import { AnimatePresence, motion } from 'motion/react'
import { site, type Chapter } from '../content'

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
      <h1 className="text-2xl leading-tight font-medium whitespace-pre-line md:text-[1.7rem]">
        {site.headline}
      </h1>
      <p className="mt-4 text-sm leading-snug text-fg/80">{site.intro}</p>
      <div className="mt-6 flex items-center gap-4">
        <button
          onClick={onStart}
          className="cursor-pointer rounded-full bg-fg px-4 py-2 text-xs font-medium text-bg transition-transform hover:scale-105"
        >
          {site.cta} ↓
        </button>
        <span className="font-mono text-[10px] text-muted">or scroll down</span>
      </div>
    </>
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
