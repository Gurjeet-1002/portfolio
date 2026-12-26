// All the text on the site lives here.
// Swap the placeholder values for your real details. Nothing else needs to change.

export type Theme = 'dark' | 'light'

/** A file from public/, wherever the site is served from (e.g. /portfolio/ on GitHub Pages) */
const asset = (path: string) => import.meta.env.BASE_URL + path

export interface Project {
  name: string
  url?: string
  /** Shows a small "case" badge. The case-study drawer arrives in Step 8. */
  hasCase?: boolean
  /** A full write-up with screenshots: shown as a card on the slide that opens a 3D showcase pop-up */
  showcase?: Showcase
}

/** A project's write-up (from its README) and screenshots, for the 3D showcase pop-up. */
export interface Showcase {
  /** One line under the name */
  tagline: string
  /** A short paragraph: what it is and where it came from */
  about: string
  /** What it does */
  features: string[]
  /** How it works, step by step: drawn as a little pipeline */
  pipeline: { step: string; note: string }[]
  stack: string[]
  /** The live site and the code */
  live: string
  repo: string
  /** A part of it anyone can try without an account (e.g. an owner's dashboard with sample data) */
  tryIt?: { label: string; note: string; url: string }
  /** Screenshots (images in public/), shown as 3D cards */
  shots: Shot[]
}

export interface Shot {
  label: string
  image: string
  caption: string
  /** A demo video (in public/): the card gets a play button, and it plays over the 3D stage */
  video?: string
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
  dots?: 'journey' | 'terminal' | 'hackathon' | 'projects' | 'connect'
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
  headlineIcon?: 'laptop' | 'code'
  /** Journey map stops, shown instead of "What I did" (opens into a panel you scroll through) */
  stops?: Stop[]
  stack?: string[]
  projects?: Project[]
}

/** Gurjeet's LinkedIn. Until the exact profile URL is in, this searches LinkedIn for the name. */
const LINKEDIN = 'https://www.linkedin.com/search/results/people/?keywords=Gurjeet%20Singh%20Rishihood'

/** A way to reach Gurjeet: shown as an app icon orbiting the CONNECT burst, and in the contact list */
export interface Contact {
  id: 'github' | 'linkedin' | 'instagram' | 'codeforces' | 'gmail' | 'college' | 'whatsapp' | 'phone'
  /** Which side of the CONNECT slide it's listed on: profiles on the left, direct contact on the right */
  side: 'online' | 'direct'
  label: string
  /** What's shown: a handle, an address or a number */
  value: string
  url: string
  /** Offer a copy button (emails and the phone number) */
  copy?: string
}

export const contacts: Contact[] = [
  { id: 'github', side: 'online', label: 'GitHub', value: 'Gurjeet-1002', url: 'https://github.com/Gurjeet-1002' },
  { id: 'linkedin', side: 'online', label: 'LinkedIn', value: 'Gurjeet Singh', url: LINKEDIN },
  { id: 'instagram', side: 'online', label: 'Instagram', value: '@gurjeet.gaidu', url: 'https://www.instagram.com/gurjeet.gaidu/' },
  { id: 'codeforces', side: 'online', label: 'Codeforces', value: 'Gurjeet_Singh1002', url: 'https://codeforces.com/profile/Gurjeet_Singh1002' },
  { id: 'gmail', side: 'direct', label: 'Personal email', value: 'gurjeet100208@gmail.com', url: 'mailto:gurjeet100208@gmail.com', copy: 'gurjeet100208@gmail.com' },
  {
    id: 'college',
    side: 'direct',
    label: 'Student email',
    value: 'gurjeet.s26142@nst.rishihood.edu.in',
    url: 'mailto:gurjeet.s26142@nst.rishihood.edu.in',
    copy: 'gurjeet.s26142@nst.rishihood.edu.in',
  },
  { id: 'whatsapp', side: 'direct', label: 'WhatsApp', value: '+91 91158 23523', url: 'https://wa.me/919115823523' },
  { id: 'phone', side: 'direct', label: 'Phone', value: '+91 91158 23523', url: 'tel:+919115823523', copy: '+919115823523' },
]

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
  email: 'gurjeet100208@gmail.com',
  links: [
    { label: 'GitHub', url: 'https://github.com/Gurjeet-1002' },
    { label: 'LinkedIn', url: LINKEDIN },
    { label: 'Instagram', url: 'https://www.instagram.com/gurjeet.gaidu/' },
    { label: 'Email', url: 'mailto:gurjeet100208@gmail.com' },
  ],
}

export interface ResumeProject {
  name: string
  stack: string
  about: string
  live: string
  code: string
  /** A page to try without a login */
  demo?: string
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
    { title: 'JEE Main', place: 'Mathematics', detail: '93 percentile' },
  ],
  achievements: [
    '*2nd place* at a hackathon in my first semester',
    'Took part in *4 hackathons* in semester 1',
    'Solved *90+ problems* on Codeforces',
  ],
  /** The PDF behind the Download button. After editing the resume, remake it with `npm run resume`. */
  pdf: asset('Gurjeet-Singh-Resume.pdf'),
  projects: [
    {
      name: 'Print Queue',
      stack: 'JavaScript · Supabase · PostgreSQL · Netlify',
      about:
        'Send a PDF to a print shop and get a token, instead of using WhatsApp. Customers track their order and chat; the shopkeeper runs every order from a live dashboard. I chose the problem, features and design, and tested it; the code was written with Claude Code.',
      live: 'https://gurjeet-print-queue.netlify.app',
      demo: 'https://gurjeet-print-queue.netlify.app/demo',
      code: 'https://github.com/Gurjeet-1002/print-queue',
    },
    {
      name: 'Codeforces Tracker',
      stack: 'JavaScript · SVG · Codeforces API',
      about:
        'A live dashboard for any Codeforces profile: rating history, a year of activity, solves by difficulty and topic, and the weak topics to work on.',
      live: 'https://gurjeet-1002.github.io/codeforces-tracker/',
      code: 'https://github.com/Gurjeet-1002/codeforces-tracker',
    },
    {
      name: 'DSA Visualizer',
      stack: 'JavaScript · Python · Algorithms',
      about:
        'Five sorting algorithms and three array problems from my DSA practice, played step by step with the Python lighting up line by line.',
      live: 'https://gurjeet-1002.github.io/dsa-visualizer/',
      code: 'https://github.com/Gurjeet-1002/dsa-visualizer',
    },
    {
      name: 'Global Health Insights',
      stack: 'Python · pandas · NumPy · JavaScript',
      about:
        'A menu-driven Python dashboard over country health data that grew into a website: search a country, rank the top 3 by mortality rate, and compare mortality and infection rates.',
      live: 'https://gurjeet-1002.github.io/global-health-insights/',
      code: 'https://github.com/Gurjeet-1002/global-health-insights',
    },
  ] as ResumeProject[],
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
      { title: 'JEE Main', note: 'maths 93 %ile', detail: 'Took on JEE Main and scored 93 percentile in mathematics.' },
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
          { label: 'Certificate', image: asset('certificates/python-certificate.webp') },
          { label: 'Scorecard', image: asset('certificates/python-scorecard.webp') },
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
            image: asset('certificates/hackathons/hackiiitd-esya26.webp'),
            detail: 'ESYA’26, IIIT Delhi · team Ctrl Alt Elite',
          },
          {
            label: 'Vivekananda Hack',
            image: asset('certificates/hackathons/vivekananda-hackathon-2026.webp'),
            detail: 'Vivekananda Innovation Hackathon 2026, DTU · team VibeCoders',
          },
          {
            label: 'Clone & Conquer · 2nd',
            image: asset('certificates/hackathons/clone-and-conquer-winner.webp'),
            detail: 'Clone and Conquer, Rishihood · 2nd place · 29 Nov 2026',
          },
          {
            label: 'Clone & Conquer',
            image: asset('certificates/hackathons/clone-and-conquer-participation.webp'),
            detail: 'Clone and Conquer, Rishihood · participation · 29 Nov 2026',
          },
          {
            label: 'On stage',
            image: asset('certificates/hackathons/clone-and-conquer-team.webp'),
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
    // A dotted blueprint that builds into an app, pulls apart into layers, and a gallery of project cards (DottedProjects)
    dots: 'projects',
    // an animated </> after the word: the brackets breathe and the slash flips
    years: 'Projects',
    headlineIcon: 'code',
    role: 'Built, deployed and open source',
    summary: 'Four projects, all live: health data, my Codeforces journey, the algorithms I practise, and a print shop’s queue.',
    description:
      '*Global Health Insights* turns my *pandas* analysis into a website with *hand-drawn SVG charts*. *Codeforces Tracker* pulls any profile from the *Codeforces API*. *DSA Visualizer* plays my own *sorting algorithms* as the *Python* lights up line by line. *Print Queue* swaps a print shop’s WhatsApp chaos for *tokens and a live dashboard*.',
    didLabel: 'Highlights',
    did: [
      'Live data from the Codeforces API, any handle',
      'Sorting algorithms, step by step',
      'pandas analysis turned into a website',
      'Print orders with live tracking and chat',
    ],
    stack: ['Python', 'pandas', 'numpy', 'JavaScript', 'HTML', 'CSS', 'SVG', 'REST API', 'Supabase'],
    projects: [
      {
        name: 'Global Health Insights',
        url: 'https://gurjeet-1002.github.io/global-health-insights/',
        showcase: {
          tagline: 'How hard did the pandemic hit, country by country?',
          about:
            'An interactive dashboard of cases, deaths and two rates that tell the story across seven countries: the mortality rate (deaths ÷ cases, how deadly it was) and the infection rate (cases ÷ population, how far it spread). It started as my menu-driven Python script and grew into a website.',
          features: [
            'Look up a country: it matches as you type, and compares each rate with the overall rate',
            'Top 3 by mortality rate, as a podium',
            'Bar chart (mortality or infection), bubble chart of spread vs. severity, donut of each country’s share of deaths',
            'Hover any chart for details; click a country to open it',
            'All the data in a table you can sort by any column',
          ],
          pipeline: [
            { step: 'analysis.py', note: 'pandas + numpy: the rates, ranks and top 3' },
            { step: 'data.json', note: 'everything the site needs, exported' },
            { step: 'the website', note: 'HTML, CSS, JS; charts drawn by hand in SVG' },
          ],
          stack: ['Python', 'pandas', 'numpy', 'HTML', 'CSS', 'JavaScript', 'SVG', 'GitHub Pages'],
          live: 'https://gurjeet-1002.github.io/global-health-insights/',
          repo: 'https://github.com/Gurjeet-1002/global-health-insights',
          shots: [
            { label: 'Overview', image: asset('projects/global-health/overview.jpg'), caption: 'The headline and the totals: 7 countries, 282M cases, 2.9M deaths, 1.03% overall mortality.' },
            { label: 'Search', image: asset('projects/global-health/search.jpg'), caption: 'Look up a country: its numbers, its ranks, and ▲▼ against the overall rate.' },
            { label: 'Top 3', image: asset('projects/global-health/top3.jpg'), caption: 'The three highest mortality rates, as a podium. Click one to open it.' },
            { label: 'Charts', image: asset('projects/global-health/charts.jpg'), caption: 'Bars, bubbles and a donut, all drawn by hand in SVG and CSS. No chart library.' },
            { label: 'Data', image: asset('projects/global-health/table.jpg'), caption: 'Every number in one table, sortable by any column.' },
          ],
        },
      },
      {
        name: 'Codeforces Tracker',
        url: 'https://gurjeet-1002.github.io/codeforces-tracker/',
        showcase: {
          tagline: 'Every problem, every contest, in one place.',
          about:
            'A live dashboard of any Codeforces profile, straight from the public Codeforces API. It opens on my own profile, and anyone can type another handle (or share one with ?handle=name). No server and no chart library: the browser fetches the data, works out the numbers and draws every chart.',
          features: [
            'Profile in its rank colour: rating, max rating and contests',
            'Problems solved, acceptance, active days, current and best streak',
            'A year of daily activity as a heatmap',
            'An interactive rating chart: every solve by date and difficulty, the difficulty trend, contests, and a goal rank with points to go',
            'Solves by difficulty, most-solved topics, weak topics and what to learn next',
            'Verdicts and languages, and the latest solves linking to each problem',
          ],
          pipeline: [
            { step: 'Codeforces API', note: 'user.info, user.rating, user.status; retries if rate-limited' },
            { step: 'app.js', note: 'unique solves, streaks, tags, verdicts from every submission' },
            { step: 'the page', note: 'heatmap, rating chart and donut in SVG; bars in CSS' },
          ],
          stack: ['JavaScript', 'HTML', 'CSS', 'SVG', 'Codeforces API', 'GitHub Pages'],
          live: 'https://gurjeet-1002.github.io/codeforces-tracker/',
          repo: 'https://github.com/Gurjeet-1002/codeforces-tracker',
          shots: [
            { label: 'Overview', image: asset('projects/codeforces-tracker/overview.jpg'), caption: 'Search any handle. It opens on mine: newbie, 398 after the first rated contest.' },
            { label: 'Activity', image: asset('projects/codeforces-tracker/activity.jpg'), caption: '85 problems solved, 52% acceptance, an 11-day best streak, and a year of activity.' },
            { label: 'Rating', image: asset('projects/codeforces-tracker/rating.jpg'), caption: 'An interactive chart: every solve by date and difficulty, the average-difficulty trend, contest rating and a goal line for Pupil. Hover for details, click to open, zoom and switch layers.' },
            { label: 'Difficulty', image: asset('projects/codeforces-tracker/difficulty.jpg'), caption: 'Solves at each rating from 800 up, coloured by rank.' },
            { label: 'Topics', image: asset('projects/codeforces-tracker/topics.jpg'), caption: 'Most-solved tags, weak topics by acceptance, and common topics still to learn.' },
            { label: 'Recent', image: asset('projects/codeforces-tracker/recent.jpg'), caption: 'The latest new solves, each a link to the problem on Codeforces.' },
          ],
        },
      },
      {
        name: 'DSA Visualizer',
        url: 'https://gurjeet-1002.github.io/dsa-visualizer/',
        showcase: {
          tagline: 'Watch the algorithms think.',
          about:
            'Five sorting algorithms and three array problems from my own DSA practice, played step by step. The bars move as the numbers do, a sentence explains each step, and my Python code lights up line by line, so you can see exactly why each step happens.',
          features: [
            'Selection, bubble, insertion, merge and quick sort, plus remove duplicates, rotate by k and move zeros',
            'Play, pause, step backwards or forwards, or drag to any step, at any speed',
            'The running Python line highlighted, with pointers (i, j, pivot…) under the bars',
            'Live counts of comparisons and swaps, and each algorithm’s time and space',
            'Type your own numbers, or turn on sound that rises with each value',
            'A race: all five sorts on the same numbers. Whoever needs the fewest operations wins',
          ],
          pipeline: [
            { step: 'my Python', note: 'the sorts and array problems from my DSA practice' },
            { step: 'algorithms.js', note: 'runs each one and records every step' },
            { step: 'the player', note: 'plays the steps forwards or backwards, any speed' },
          ],
          stack: ['JavaScript', 'HTML', 'CSS', 'Python', 'Algorithms', 'GitHub Pages'],
          live: 'https://gurjeet-1002.github.io/dsa-visualizer/',
          repo: 'https://github.com/Gurjeet-1002/dsa-visualizer',
          shots: [
            { label: 'Overview', image: asset('projects/dsa-visualizer/overview.jpg'), caption: 'Pick an algorithm, press play, and watch the bars and the Python move together.' },
            { label: 'Quick sort', image: asset('projects/dsa-visualizer/quick.jpg'), caption: 'Quick sort with the first number as the pivot: i and j close in, and line 7 of my partition() is running.' },
            { label: 'Merge sort', image: asset('projects/dsa-visualizer/merge.jpg'), caption: 'Merge sort writes a merged range back in order, with its result list shown underneath.' },
            { label: 'Race', image: asset('projects/dsa-visualizer/race.jpg'), caption: 'All five sorts race on the same numbers. Merge and quick sort are already done.' },
            { label: 'Rotate by k', image: asset('projects/dsa-visualizer/rotate.jpg'), caption: 'Rotate by k with three reversals: left and right swap the ends and move inwards.' },
            { label: 'Compare', image: asset('projects/dsa-visualizer/compare.jpg'), caption: 'Every algorithm side by side: best, average and worst time, space, stability and real operation counts.' },
          ],
        },
      },
      {
        name: 'Print Queue',
        url: 'https://gurjeet-print-queue.netlify.app',
        showcase: {
          tagline: 'Send a PDF to the print shop, get a token. No WhatsApp.',
          about:
            'Print shops take orders on WhatsApp: files get mixed up, options are missing, private documents stay on the shop’s phone, and prints are wasted when nobody collects them. Here customers upload a PDF, see the price and get a token, and the shopkeeper runs every order from one live dashboard. I chose the problem, features and design direction and tested it; the code was written with Claude Code.',
          features: [
            'Order at the counter with a QR code, or from home with a link: no app, no account',
            'A preview, the page count and the price before ordering',
            'Track the order, chat with the shop, or cancel before printing starts',
            'A live dashboard: New, Printing, Ready, with search and daily earnings',
            'Alerts for new orders, even with the dashboard closed',
            'A warning when a phone number has uncollected prints',
            'Private by design: only the owner can open a PDF, and it’s deleted after collection',
          ],
          pipeline: [
            { step: 'the customer', note: 'uploads a PDF, picks options, gets a token like #25' },
            { step: 'Supabase', note: 'private storage; the database works out the price' },
            { step: 'the dashboard', note: 'updates live: New → Printing → Ready → Collected' },
            { step: 'the counter', note: 'pay, collect, and the PDF is deleted' },
          ],
          stack: ['JavaScript', 'HTML', 'CSS', 'Supabase', 'PostgreSQL', 'TypeScript', 'pdf.js', 'Web Push', 'Netlify'],
          live: 'https://gurjeet-print-queue.netlify.app',
          repo: 'https://github.com/Gurjeet-1002/print-queue',
          tryIt: {
            label: 'Try the shopkeeper’s dashboard',
            note: 'No login. The orders are invented, so press anything: it resets when you refresh.',
            url: 'https://gurjeet-print-queue.netlify.app/demo',
          },
          shots: [
            { label: 'Overview', image: asset('projects/print-queue/overview.jpg'), caption: 'The order page: a PDF chosen, its pages counted and its first sheet previewed.' },
            { label: 'Demo video', image: asset('projects/print-queue/demo.jpg'), video: asset('projects/print-queue/demo.mp4'), caption: 'The whole story in 88 seconds, with sound. Click the card to play it.' },
            { label: 'Dashboard', image: asset('projects/print-queue/dashboard.jpg'), caption: 'The shopkeeper’s dashboard: every order by stage, with call, WhatsApp and chat. Sample orders; there is a live demo to try.' },
            { label: 'Tracking', image: asset('projects/print-queue/tracking.jpg'), caption: 'On the customer’s phone: follow token #25, message the shop, and see every order in one list.' },
            { label: 'Shop poster', image: asset('projects/print-queue/poster.jpg'), caption: 'The poster at the counter. Scan it with your phone to see the order page; an order you submit there is real.' },
            { label: 'The problem', image: asset('projects/print-queue/problem.jpg'), caption: 'Why I built it: dozens of chats, and every file is called document.pdf. A scene from the video.' },
          ],
        },
      },
      { name: 'This portfolio', url: 'https://github.com/Gurjeet-1002/portfolio' },
    ],
  },
  {
    id: 'contact',
    kind: 'contact',
    theme: 'dark',
    period: 'Now',
    label: 'Contact',
    word: 'CONNECT',
    // A dotted burst with my social apps orbiting it, each joined to the core by a line of light (DottedConnect)
    dots: 'connect',
    summary: "Let's build something together.",
    description: 'Open to hackathon teams, internships and freelance work. Pick any app below, or tap one orbiting the burst.',
  },
]
