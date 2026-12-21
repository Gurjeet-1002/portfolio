// All the text on the site lives here.
// Swap the placeholder values for your real details. Nothing else needs to change.

export type Theme = 'dark' | 'light'

export interface Project {
  name: string
  url?: string
  /** Shows a small "case" badge. The case-study drawer arrives in Step 8. */
  hasCase?: boolean
}

export interface Chapter {
  id: string
  kind: 'intro' | 'chapter' | 'contact'
  theme: Theme
  /** Top line of the timeline label, e.g. "2024" */
  period: string
  /** Bottom line of the timeline label, e.g. "Hackathon" */
  label: string
  /** The big word made of 3D letters on the platform (Step 4) */
  word: string
  years?: string
  role?: string
  summary?: string
  description?: string
  did?: string[]
  stack?: string[]
  projects?: Project[]
}

export const site = {
  name: 'Gurjeet',
  /** Shown in the top-left corner */
  fullName: 'Gurjeet Singh',
  /** One part per line; the | dividers are drawn in the accent orange. */
  headline: 'CS Builder |\nCompetitive Programming |\nDeveloper',
  /** Words wrapped in *asterisks* are highlighted in the accent orange. */
  intro:
    'CS Builder at NST focused on *problem solving*, clean web apps, and shipping real work. Semester 1 brought an *8 SGPA*, *90+ Codeforces solves*, Python-to-C++ growth, and a *2nd-place hackathon* run. I’m also drawn to *open source* through Git and CLI workflows.',
  cta: 'Start the journey',
  /** Resume PDF in public/ (a blank placeholder for now: replace public/resume.pdf with the real one). */
  resume: '/resume.pdf',
  /** Numbers under the intro. They count up when the hero appears; `plus` adds an orange + after the number. */
  stats: [
    { value: 4, label: 'Hackathons' },
    { value: 1, label: 'Podium' },
    { value: 90, label: 'Codeforces problems', plus: true },
  ],
  email: 'you@example.com',
  links: [
    { label: 'GitHub', url: 'https://github.com/Gurjeet-1002' },
    { label: 'LinkedIn', url: '#' },
    { label: 'X', url: '#' },
    { label: 'Email', url: 'mailto:you@example.com' },
  ],
}

export const chapters: Chapter[] = [
  {
    id: 'intro',
    kind: 'intro',
    theme: 'dark',
    period: 'Hello',
    label: 'Start',
    word: 'GURJEET',
  },
  {
    id: 'first-code',
    kind: 'chapter',
    theme: 'light',
    period: '2022',
    label: 'First code',
    word: 'HELLO WORLD',
    years: '2022 — 2023',
    role: 'Self-taught beginner',
    summary: 'Where it all started: tutorials, broken code and a lot of curiosity.',
    description:
      'Placeholder text. Describe how you got into programming, what you learned first and what you built with it.',
    did: [
      'Learned HTML, CSS and JavaScript',
      'Built my first small websites',
      'Started using Git and GitHub',
    ],
    stack: ['HTML', 'CSS', 'JavaScript', 'Git'],
    projects: [{ name: 'First website', url: '#' }],
  },
  {
    id: 'hackathon-1',
    kind: 'chapter',
    theme: 'dark',
    period: '2024',
    label: 'Hackathon',
    word: 'HACKATHON',
    years: '2024',
    role: 'Frontend developer, team of four',
    summary: 'My first hackathon: 36 hours, one idea and almost no sleep.',
    description:
      'Placeholder text. What was the challenge, what did your team build, and what did you take away from it?',
    did: [
      'Designed and built the frontend',
      'Connected it to a REST API',
      'Pitched the demo to the judges',
    ],
    stack: ['React', 'Tailwind', 'Node.js', 'Firebase'],
    projects: [{ name: 'Hackathon project', url: '#', hasCase: true }],
  },
  {
    id: 'project',
    kind: 'chapter',
    theme: 'light',
    period: '2025',
    label: 'Side project',
    word: 'SIDE PROJECT',
    years: '2025',
    role: 'Solo, full stack',
    summary: 'A project I built end to end, from the first idea to deploy.',
    description:
      'Placeholder text. What problem does it solve, who uses it, and what are you proudest of?',
    did: [
      'Planned features and the data model',
      'Built the API and the UI',
      'Deployed it and got real users',
    ],
    stack: ['Next.js', 'TypeScript', 'PostgreSQL', 'Vercel'],
    projects: [{ name: 'Side project', url: '#', hasCase: true }],
  },
  {
    id: 'now',
    kind: 'chapter',
    theme: 'dark',
    period: '2026',
    label: 'Now',
    word: 'BUILDING',
    years: '2026 — now',
    role: 'Hackathons and AI projects',
    summary: 'Right now: competing in hackathons and building with AI.',
    description:
      'Placeholder text. What you are working on today and what you want to learn next.',
    did: [
      'Building AI-powered apps',
      'Competing in several hackathons',
      'Learning 3D on the web with Three.js',
    ],
    stack: ['React', 'Three.js', 'Python', 'Claude API'],
    projects: [{ name: 'This portfolio', url: 'https://github.com/Gurjeet-1002/portfolio' }],
  },
  {
    id: 'contact',
    kind: 'contact',
    theme: 'dark',
    period: 'Now',
    label: 'Contact',
    word: 'SAY HELLO',
    summary: "Let's build something together.",
    description: 'Open to hackathon teams, internships and freelance work.',
  },
]
