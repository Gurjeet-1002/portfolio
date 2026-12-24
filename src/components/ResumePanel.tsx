import { motion } from 'motion/react'
import { type ReactNode } from 'react'
import { resume, site } from '../content'
import { Highlighted, ScrambleText } from './HeroBits'
import { CONTENT_AT, EASE, PopPanel, Rise } from './PopPanel'

/**
 * The resume, in a panel that opens in front of the dotted portrait and covers about half the page.
 * Opening: the portrait blasts apart (handled in ParticleBust), an orange line flashes across the middle,
 * splits open into the panel, a scan line sweeps down and the sections rise in one by one.
 * Closing (✕, Esc or a click outside) plays it backwards and the portrait gathers again.
 */
export function ResumePanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <PopPanel
      open={open}
      onClose={onClose}
      label="Resume"
      className="top-[9vh] right-3 bottom-[11vh] left-3 md:right-6 md:left-[max(31rem,36vw)]"
    >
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
                <a
                  href={resume.pdf}
                  download
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-medium text-[#0b0b0c] transition-transform hover:scale-105"
                >
                  Download PDF <span aria-hidden>↓</span>
                </a>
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
                    <div className="space-y-5">
                    {resume.projects.map((p) => (
                      <div key={p.name}>
                        <p className="text-sm font-medium">{p.name}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-accent">{p.stack}</p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#f2f2f0]/65">{p.about}</p>
                        <p className="mt-1.5 flex gap-3 font-mono text-[10px]">
                          {([['Live', p.live], ['Try the demo', p.demo], ['Code', p.code]] as const).map(
                            ([label, url]) =>
                              url && (
                                <a key={label} href={url} target="_blank" rel="noreferrer" className="underline-offset-4 hover:text-accent hover:underline">
                                  {label} ↗
                                </a>
                              ),
                          )}
                        </p>
                      </div>
                    ))}
                    </div>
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
    </PopPanel>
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
