import type { Certificate } from '../content'
import { PopPanel, Rise } from './PopPanel'

/**
 * A certificate as proof, in the same pop-up as the resume and the journey map (orange line,
 * scan, corners, sounds; ✕, Esc or a click outside closes it). Opens on the left, so the slide's
 * right column stays in view. The image fills the panel's height; a link opens it full size.
 */
export function CertificatePanel({ cert, onClose }: { cert: Certificate | null; onClose: () => void }) {
  return (
    <PopPanel
      open={!!cert}
      onClose={onClose}
      label="Certificate"
      className="top-[9vh] right-3 bottom-[11vh] left-3 md:left-6 md:right-[max(23rem,27vw)]"
    >
      {cert && (
        <div className="relative flex h-full flex-col gap-6 px-6 py-7 md:flex-row md:px-10 md:py-8">
          <Rise i={0} className="md:w-[15rem] md:shrink-0">
            <p className="font-mono text-[10px] tracking-[0.25em] text-accent uppercase">Certificate</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">{cert.name}</h2>
            <p className="mt-3 text-sm text-[#f2f2f0]/75">{cert.issuer}</p>
            <p className="mt-1 font-mono text-xs text-accent">{cert.detail}</p>
            <a
              href={cert.image}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-[#f2f2f0]/25 px-3.5 py-1.5 text-xs transition-colors hover:border-accent hover:bg-accent"
            >
              Open full size <span aria-hidden>↗</span>
            </a>
          </Rise>
          <Rise i={1} className="flex min-h-0 flex-1 items-center justify-center">
            <img
              src={cert.image}
              alt={`${cert.name}, ${cert.issuer}`}
              className="max-h-full max-w-full rounded-sm object-contain shadow-[0_20px_60px_rgba(0,0,0,0.6)] ring-1 ring-[#f2f2f0]/10"
            />
          </Rise>
        </div>
      )}
    </PopPanel>
  )
}
