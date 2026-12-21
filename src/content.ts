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
  /** A dotted scene shown behind the letters on this chapter (trial) */
  dots?: 'journey'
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

/**
 * The resume shown in the pop-up panel (Resume button on the hero).
 * Edit freely: every section renders whatever is in its list.
 */
export const resume = {
  name: 'Gurjeet Singh',
  role: 'CS Builder | Competitive Programming | Developer',
  location: 'Ludhiana, Punjab → Sonipat, Haryana',
  education: [
    {
      title: 'Computer Science',
      place: 'Newton School of Technology, Rishihood Campus, Sonipat',
      detail: 'Semester 1 · 8 SGPA',
    },
    { title: 'Class 12 · CBSE', place: 'Ludhiana', detail: '88%' },
    { title: 'Class 10 · CBSE', place: 'Ludhiana', detail: '92%' },
    { title: 'JEE Main', place: 'Mathematics', detail: '93' },
  ],
  achievements: [
    '*2nd place* at a hackathon in my first semester',
    'Took part in *4 hackathons* in semester 1',
    'Solved *90+ problems* on Codeforces',
  ],
  projects: [
    {
      name: 'Global Health Insights Dashboard',
      stack: 'Python · pandas · NumPy · matplotlib',
      about:
        'A menu-driven dashboard over country health data: search any country, rank the top 3 by mortality rate, and plot mortality and infection rates.',
    },
  ],
  skills: [
    { group: 'Languages', items: ['Python', 'C++ (learning)'] },
    { group: 'Libraries', items: ['NumPy', 'pandas', 'matplotlib'] },
    { group: 'Tools', items: ['Git', 'GitHub', 'CLI'] },
    { group: 'Web', items: ['Build', 'Improve', 'Deploy'] },
  ],
  certificates: ['Python (before college)', 'Hackathon participation and 2nd place'],
  interests: ['Open source', 'Competitive programming', 'Cricket', 'Basketball'],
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
    // Same look as the hero: dark room, white letters on the disc
    theme: 'dark',
    period: '2008',
    label: 'Journey',
    word: 'JOURNEY',
    dots: 'journey',
    // The … says it's still going; the dash and the dots show in orange
    years: '2008 — 2027…',
    role: 'Ludhiana → Sonipat · CS, 1st year',
    summary: 'From school in Ludhiana to first year at NST.',
    /** Words wrapped in *asterisks* are highlighted in the accent orange. */
    description:
      'Born in *Ludhiana* in 2008, I moved through CBSE 10th and 12th with strong scores, took on JEE, and cracked *NSET* to land at Newton School of Technology. Now at NST, I’m exploring everything, from competitions to building: four hackathons and a *2nd-place finish* in my first semester, *90+ Codeforces* problems, and a move from Python to C++. Off the screen, it’s cricket and basketball. Still low on the mountain, and *still climbing*.',
    did: [
      'Scored 92% in CBSE 10th and 88% in 12th',
      'Cracked NSET and joined NST, Sonipat',
      'Finished semester 1 with an 8 SGPA',
      'Entered 4 hackathons, placed 2nd in one',
      'Solved 90+ problems on Codeforces',
    ],
    stack: ['Python', 'NumPy', 'pandas', 'matplotlib', 'C++', 'Git'],
    // Link it once the dashboard is on GitHub
    projects: [{ name: 'Global Health Insights Dashboard', url: '#' }],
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
