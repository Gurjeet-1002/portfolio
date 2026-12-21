import { site } from '../content'
import { ScrambleText } from './HeroBits'

export function TopBar() {
  return (
    <header className="pointer-events-auto flex items-center justify-between px-5 pt-5 font-mono text-[11px] md:px-6">
      <a href="#" className="text-[13px] font-semibold tracking-tight transition-colors hover:text-accent md:text-sm">
        <ScrambleText text={site.fullName} />
      </a>
      <nav className="flex gap-4 md:gap-5">
        {site.links.map((link) => (
          <a
            key={link.label}
            href={link.url}
            target={link.url.startsWith('http') ? '_blank' : undefined}
            rel="noreferrer"
            className="hover:text-accent transition-colors"
          >
            {link.label}
          </a>
        ))}
      </nav>
    </header>
  )
}
