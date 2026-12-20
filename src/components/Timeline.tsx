import type { Chapter } from '../content'

interface Props {
  chapters: Chapter[]
  active: number
  progress: number
  onSelect: (i: number) => void
}

/** The thin progress line at the bottom, with a clickable label per chapter. */
export function Timeline({ chapters, active, progress, onSelect }: Props) {
  return (
    <div className="pointer-events-auto px-5 pb-4 md:px-6">
      <div className="relative h-px bg-line">
        <div
          className="absolute top-0 left-0 h-px bg-fg transition-[width] duration-150"
          style={{ width: `${progress * 100}%` }}
        />
        <div
          className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg transition-[left] duration-150"
          style={{ left: `${progress * 100}%` }}
        />
      </div>
      <ol className="mt-3 hidden grid-flow-col auto-cols-fr font-mono text-[10px] leading-tight sm:grid">
        {chapters.map((c, i) => (
          <li key={c.id} className="text-center first:text-left last:text-right">
            <button
              onClick={() => onSelect(i)}
              className={`cursor-pointer transition-colors hover:text-accent ${
                i === active ? 'font-bold text-fg' : 'text-muted'
              }`}
            >
              {c.period}
              <br />
              {c.label}
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
