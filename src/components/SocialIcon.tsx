import { useId } from 'react'
import type { Contact } from '../content'

/**
 * The app icons for each way to reach Gurjeet, drawn as small SVGs in each app's colours
 * (rounded squares, like icons on a phone's home screen). Used in the contact list and
 * orbiting the CONNECT burst.
 */
export function SocialIcon({ id, className = '' }: { id: Contact['id']; className?: string }) {
  // gradient ids are unique per icon, so a hidden copy never breaks another's colours
  const u = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <radialGradient id={`ig-grad-${u}`} cx="0.3" cy="1.07" r="1.2">
          <stop offset="0" stopColor="#fdf497" />
          <stop offset="0.12" stopColor="#fdf497" />
          <stop offset="0.45" stopColor="#fd5949" />
          <stop offset="0.65" stopColor="#d6249f" />
          <stop offset="0.95" stopColor="#285AEB" />
        </radialGradient>
        <linearGradient id={`wa-grad-${u}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5ff777" />
          <stop offset="1" stopColor="#12b83a" />
        </linearGradient>
        <linearGradient id={`ph-grad-${u}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6bf57c" />
          <stop offset="1" stopColor="#1fc23f" />
        </linearGradient>
      </defs>
      {ICONS(u)[id]}
    </svg>
  )
}

const tile = (fill: string) => <rect width="24" height="24" rx="5.5" fill={fill} />

const ICONS = (u: string): Record<Contact['id'], React.ReactNode> => ({
  github: (
    <>
      {tile('#f2f2f0')}
      <path
        transform="translate(3.6 3.6) scale(0.7)"
        fill="#0b0b0c"
        d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
      />
    </>
  ),
  linkedin: (
    <>
      {tile('#0a66c2')}
      <circle cx="7.4" cy="6.9" r="1.65" fill="#fff" />
      <rect x="5.9" y="9.4" width="3" height="8.8" rx="0.4" fill="#fff" />
      <path
        fill="#fff"
        d="M11 9.4h2.85v1.25c.45-.8 1.55-1.5 3.05-1.5 2.75 0 3.3 1.8 3.3 4.1v4.95h-2.95v-4.35c0-1.05-.15-2.05-1.45-2.05-1.35 0-1.85.95-1.85 2.1v4.3H11z"
      />
    </>
  ),
  instagram: (
    <>
      <rect width="24" height="24" rx="5.5" fill={`url(#ig-grad-${u})`} />
      <rect x="5" y="5" width="14" height="14" rx="4.2" fill="none" stroke="#fff" strokeWidth="1.9" />
      <circle cx="12" cy="12" r="3.3" fill="none" stroke="#fff" strokeWidth="1.9" />
      <circle cx="16.25" cy="7.75" r="1.05" fill="#fff" />
    </>
  ),
  codeforces: (
    <>
      {tile('#f2f2f0')}
      {/* Codeforces' three bars: yellow, blue, red */}
      <rect x="4.6" y="9" width="4.2" height="10.4" rx="1.1" fill="#fdc12a" />
      <rect x="9.9" y="4.6" width="4.2" height="14.8" rx="1.1" fill="#1f8acb" />
      <rect x="15.2" y="11.2" width="4.2" height="8.2" rx="1.1" fill="#b11e26" />
    </>
  ),
  gmail: (
    <>
      {tile('#f2f2f0')}
      {/* an envelope with Gmail's red M */}
      <path d="M4.5 7.6v9.2c0 .55.45 1 1 1h2.6v-6.9z" fill="#4285f4" />
      <path d="M19.5 7.6v9.2c0 .55-.45 1-1 1h-2.6v-6.9z" fill="#34a853" />
      <path d="M8.1 17.8v-6.9L12 13.8l3.9-2.9v6.9" fill="none" />
      <path d="M4.5 7.6l3.6 2.7L12 13.2l3.9-2.9 3.6-2.7c0-1.2-1.35-1.9-2.3-1.2L12 10.2 6.8 6.4c-.95-.7-2.3 0-2.3 1.2z" fill="#ea4335" />
      <path d="M15.9 10.9v-0.6l3.6-2.7v2.4z" fill="#fbbc04" />
      <path d="M8.1 10.9v-0.6L4.5 7.6v2.4z" fill="#c5221f" />
    </>
  ),
  college: (
    <>
      {tile('#1d2b53')}
      {/* a graduation cap over an envelope: the student email */}
      <path d="M12 4.6l7.2 3.3L12 11.2 4.8 7.9z" fill="#ffcc4d" />
      <path d="M8.2 9.7v2.4c0 .9 1.7 1.7 3.8 1.7s3.8-.8 3.8-1.7V9.7L12 11.4z" fill="#ffcc4d" />
      <path d="M18.4 8.3v3.3" stroke="#ffcc4d" strokeWidth="0.9" strokeLinecap="round" />
      <rect x="5.6" y="14.3" width="12.8" height="6" rx="1.1" fill="#fff" />
      <path d="M6.1 14.9l5.9 3.2 5.9-3.2" fill="none" stroke="#1d2b53" strokeWidth="1.1" strokeLinejoin="round" />
    </>
  ),
  whatsapp: (
    <>
      <rect width="24" height="24" rx="5.5" fill={`url(#wa-grad-${u})`} />
      {/* the speech bubble, with a handset inside */}
      <path
        d="M12 4.6a7.3 7.3 0 0 0-6.3 11l-1 3.7 3.8-1a7.3 7.3 0 1 0 3.5-13.7z"
        fill="none"
        stroke="#fff"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        fill="#fff"
        d="M9.6 8.3c.2 0 .4 0 .5.3l.7 1.6c.1.2 0 .4-.1.5l-.5.6c-.1.1-.1.3 0 .4.6 1 1.4 1.8 2.4 2.3.2.1.3.1.4 0l.6-.7c.1-.2.3-.2.5-.1l1.6.8c.2.1.3.3.3.4 0 .9-.7 1.7-1.6 1.8-.6.1-1.6-.1-3-.8-1.7-.9-2.9-2.6-3.2-3.1-.3-.4-.7-1.3-.6-2.2.1-.9.6-1.4.8-1.6.1-.1.3-.2.5-.2z"
      />
    </>
  ),
  phone: (
    <>
      <rect width="24" height="24" rx="5.5" fill={`url(#ph-grad-${u})`} />
      <path
        transform="translate(3.4 3.4) scale(0.72)"
        fill="#fff"
        d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"
      />
    </>
  ),
})
