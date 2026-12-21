// All the text on the site lives here.
// Swap the placeholder values for your real details. Nothing else needs to change.

export type Theme = 'dark' | 'light'

export interface Project {
  name: string
  url?: string
  /** Shows a small "case" badge. The case-study drawer arrives in Step 8. */
  hasCase?: boolean
}

/** One stop on the journey map (JOURNEY slide). */
export interface Stop {
  /** Short label on the map */
  title: string
  /** Small orange note under it, e.g. a year or a score */
  note: string
  /** A sentence shown in the open map when you reach this stop */
  detail: string
}

/** One command in the TECH STACK terminal: what's typed, and what it prints. */
export interface TerminalLine {
  cmd: string
  out: string[]
  /** Tags that light up when this command runs */
  lights?: string[]
}

/** A certificate shown as proof: a link on the slide that opens the image in a pop-up. */
export interface Certificate {
  /** Short name on the link */
  name: string
  /** Who issued it, when, and the result */
  issuer: string
  detail: string
  /** Its pages, in order (e.g. the certificate, then the scorecard): images in public/ */
  pages: { label: string; image: string; detail?: string }[]
  /** Where anyone can check it's genuine */
  verify?: { url: string; code: string }
}

/** A floating tech tag around the TECH STACK terminal. Big ones are the core of the stack. */
export interface TechTag {
  name: string
  big?: boolean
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
  dots?: 'journey' | 'terminal' | 'hackathon' | 'projects'
  /** Tags orbiting the HACKATHONS slide's dotted clock */
  orbit?: string[]
  /** For the terminal: the commands it types and what they print */
  terminal?: TerminalLine[]
  /** For the terminal: the tech tags floating around it */
  tags?: TechTag[]
  /** Certificates for this chapter, opened in a pop-up from the right column */
  certificates?: Certificate[]
  years?: string
  role?: string
  summary?: string
  description?: string
  did?: string[]
  /** Heading over the did list (default "What I did") */
  didLabel?: string
  /** A small blinking icon after the headline */
  headlineIcon?: 'laptop'
  /** Journey map stops, shown instead of "What I did" (opens into a panel you scroll through) */
  stops?: Stop[]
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
  certificates: ['Certificate in Core Python, Ivy Institute (Grade A+, 848/1000)', 'Hackathon participation and 2nd place'],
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
      'Born in *Ludhiana* in 2008, I moved through CBSE 10th and 12th with strong scores, picked up *Python* before college, took on JEE, and cracked *NSAT* to land at Newton School of Technology. Now at NST, I’m exploring everything, from competitions to building. Still low on the mountain, and *still climbing*.',
    // The road to NST, as a zigzag map. The semester-1 wins are on the hero, so they aren't repeated here.
    stops: [
      { title: 'Born', note: '2008', detail: 'Born in Ludhiana, Punjab. Where the story starts.' },
      { title: 'CBSE 10th', note: '92%', detail: 'Finished class 10 in Ludhiana with 92%.' },
      { title: 'CBSE 12th', note: '88%', detail: 'Finished class 12 with 88%, with my eyes on engineering.' },
      { title: 'Python', note: 'certified', detail: 'Learned Python before college and earned my first certificate in code.' },
      { title: 'JEE Main', note: 'maths 93', detail: 'Took on JEE Main and scored 93 in mathematics.' },
      { title: 'NSAT', note: 'cracked', detail: 'Cracked NSAT, the entrance test for Newton School of Technology.' },
      { title: 'Sonipat', note: 'left home', detail: 'Packed up and moved from Ludhiana to the Rishihood campus in Sonipat.' },
      { title: 'NST', note: 'now · 1st year', detail: 'First year of computer science at NST. The path keeps going…' },
    ],
    stack: ['Python', 'NumPy', 'pandas', 'matplotlib', 'C++', 'Git'],
    // Link it once the dashboard is on GitHub
    projects: [{ name: 'Global Health Insights Dashboard', url: '#' }],
  },
  {
    id: 'hackathon-1',
    kind: 'chapter',
    theme: 'dark',
    period: 'Today',
    label: 'Tech stack',
    word: 'TECH STACK',
    // A dotted terminal behind the letters types this out, then clears and types it again
    dots: 'terminal',
    // The tags show what Gurjeet uses; the terminal shows him using it (each command lights up its tags)
    tags: [
      { name: 'Python', big: true },
      { name: 'C++', big: true },
      { name: 'Git', big: true },
      { name: 'NumPy', big: true },
      { name: 'pandas', big: true },
      { name: 'matplotlib' },
      { name: 'HTML' },
      { name: 'VS Code' },
      { name: 'GitHub' },
      { name: 'Terminal' },
    ],
    terminal: [
      { cmd: 'whoami', out: ['gurjeet · cs builder'], lights: ['Terminal'] },
      {
        cmd: 'python3 -m pip list',
        out: ['matplotlib · numpy · pandas ✓'],
        lights: ['Python', 'NumPy', 'pandas', 'matplotlib'],
      },
      { cmd: 'g++ -O2 solve.cpp && ./a.out', out: ['Accepted ✓'], lights: ['C++'] },
      { cmd: 'git push origin main', out: ['main → main ✓'], lights: ['Git', 'GitHub'] },
      { cmd: 'code portfolio/', out: [], lights: ['VS Code', 'HTML'] },
    ],
    // A terminal prompt: the ">" shows in orange, with a blinking orange cursor after the word
    years: '> Stack',
    role: 'Languages · data · tools',
    summary: 'The tools I reach for, and the ones I’m still learning.',
    description:
      '*Python* was my first language, the one I think in. With *NumPy*, *pandas* and *matplotlib* I explore data and turn it into charts. *C++* is where I practise DSA and solve problems fast. *Git* and the terminal sit under everything I build, and next I’m learning to *build and deploy websites*.',
    // The tags around the terminal already show the stack, so the column lists what it's used for instead
    did: [
      'Practised DSA, loops and patterns in Python',
      'Solve competitive programming problems in C++',
      'Keep my projects in Git and on GitHub',
      'Learning now: building and deploying websites',
    ],
    stack: ['Python', 'C++', 'NumPy', 'pandas', 'matplotlib', 'Git', 'GitHub', 'HTML', 'VS Code', 'Terminal'],
    certificates: [
      {
        name: 'Certificate in Core Python',
        issuer: 'Ivy Institute, Ludhiana',
        detail: 'Apr – Jun 2026 · Grade A+ · 848 / 1000',
        // the originals, straightened and cleaned up from photos: the certificate first, then the scorecard
        pages: [
          { label: 'Certificate', image: '/certificates/python-certificate.jpg' },
          { label: 'Scorecard', image: '/certificates/python-scorecard.jpg' },
        ],
        verify: { url: 'https://www.ivyinstitute.in/verify-certificate', code: '37CCI537' },
      },
    ],
  },
  {
    id: 'project',
    kind: 'chapter',
    theme: 'dark',
    period: '2026',
    label: 'Hackathons',
    word: 'HACKATHONS',
    // A countdown clock that bursts into a laptop on a podium (DottedHackathon)
    dots: 'hackathon',
    // the tags orbiting it
    orbit: ['HackIIITD', 'Vivekananda Hack', 'Clone & Conquer', 'Build & Break', 'IIIT Delhi', 'DTU', 'Rishihood', 'IIT Roorkee'],
    years: 'Hackathons',
    // a little orange laptop after it, its screen blinking
    headlineIcon: 'laptop',
    role: 'Teams · build · pitch',
    summary: 'My first year, spent building with a team against the clock.',
    description:
      'I started at *HackIIITD* (ESYA’26, IIIT Delhi) with team Ctrl Alt Elite, then the *Vivekananda Innovation Hackathon 2026* at DTU with VibeCoders, and *Clone & Conquer* at Rishihood, where we placed 2nd. Next is *Build & Break* at E-Summit’27, IIT Roorkee, with *many more registered*.',
    didLabel: 'Hackathons',
    did: [
      'HackIIITD · ESYA’26, IIIT Delhi',
      'Vivekananda Innovation Hackathon 2026 · DTU',
      'Clone & Conquer · Rishihood University (2nd place)',
      'Build & Break · E-Summit’27, IIT Roorkee',
    ],
    // the photos, last
    certificates: [
      {
        name: 'Hackathon certificates',
        issuer: 'Unstop · Craftora · IIIT Delhi · DTU · Rishihood',
        detail: '4 certificates and a photo',
        pages: [
          {
            label: 'HackIIITD',
            image: '/certificates/hackathons/hackiiitd-esya26.jpg',
            detail: 'ESYA’26, IIIT Delhi · team Ctrl Alt Elite',
          },
          {
            label: 'Vivekananda Hack',
            image: '/certificates/hackathons/vivekananda-hackathon-2026.jpg',
            detail: 'Vivekananda Innovation Hackathon 2026, DTU · team VibeCoders',
          },
          {
            label: 'Clone & Conquer · 2nd',
            image: '/certificates/hackathons/clone-and-conquer-winner.jpg',
            detail: 'Clone and Conquer, Rishihood · 2nd place · 29 Nov 2026',
          },
          {
            label: 'Clone & Conquer',
            image: '/certificates/hackathons/clone-and-conquer-participation.jpg',
            detail: 'Clone and Conquer, Rishihood · participation · 29 Nov 2026',
          },
          {
            label: 'On stage',
            image: '/certificates/hackathons/clone-and-conquer-team.jpg',
            detail: 'Clone and Conquer at Rishihood, with the OSEN × Craftora team · 29 Nov 2026',
          },
        ],
      },
    ],
  },
  {
    id: 'now',
    kind: 'chapter',
    theme: 'dark',
    period: '</>',
    label: 'Projects',
    word: 'PROJECTS',
    // A dotted digital globe with deploy arcs, orbit rings and project windows (DottedProjects)
    dots: 'projects',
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
