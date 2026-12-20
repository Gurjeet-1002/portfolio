# Design Plan: reference video breakdown and build steps

The reference is a screen recording (2 min 53 s) of an award-nominated 3D portfolio.
We copy the **style and mechanics**. The **content, name, photos and 3D models are our own**:
the reference belongs to a real person, so we never reuse their name, face scan, illustrations or text.

---

## 1. What the reference does

### Overall structure
- One full-screen 3D scene. Scrolling moves through **chapters** (a timeline), one at a time and snapped.
- Chapters: **Intro → 6–7 timeline chapters (job/project per period) → Contact**, then "Back to start ↑".
- The theme **alternates per chapter**: dark (near-black) ↔ light (off-white). The only accent colour is **orange**.

### Fixed UI layer (HTML on top of the canvas)
- **Top bar:** name at the left; links at the right (Photos, Email, Telegram, LinkedIn, Instagram). Small **monospace** text.
- **Bottom timeline:** a thin line with a dot showing progress, plus labels (`2019–21 / Company`). The active label is bold, and clicking a label jumps to it.
- **Left column:** big year range (`2017 — 2018`), a mono role line, a bold one-sentence summary and a short paragraph.
- **Right column:** a "What I did" bullet list, then "Projects" links with small `case` badges.
- **"Next: X ↓"** link at bottom left. The intro has a pill button ("Start at 2017 ↓") plus "or scroll down".

### 3D stage
- A **wireframe room**: a perspective grid box with thin lines, framing everything.
- A big **round platform / pedestal** (cylinder) in the centre.
- **Giant extruded 3D letters** spelling the chapter's title (the name on the intro, the company on each chapter) stand on the platform.
- **Physics letters:** you can grab any letter with the mouse and throw it. Letters tumble, stack and fall over.
- **Hero object per chapter**, drawn in a **stippled / grainy point-cloud** style:
  - Intro: a particle **bust of the person** that turns its head to follow the cursor (a profile view in some frames).
  - Chapters: a robot baby with a hammer, an easel and keyboard, a city block, browser windows, an ID card with a magnifier, a dashboard, a phone with coin stacks.
- **Floating tech "chips":** small microchip-shaped tags (`• React`, `• TypeScript`) orbit the hero object. They are **draggable**, and the hovered one turns orange.

### Motion graphics and transitions
- On a chapter change, the old letters **scatter**, a **halftone dot wipe** sweeps across, the theme flips, and the new letters drop in.
- Text uses a **scramble / decode** effect: random glyphs settle into the real text.
- The loader is a glowing **particle knot**.
- **Case drawer:** clicking `case` slides in a right-side panel with a site screenshot, Role / Year / Stack, a description and "Open the site ↗".

### Contact chapter
- The bust returns, with **social icons as floating chips** around it (Telegram, LinkedIn, Instagram, Mail).
- The **email address as 3D letters** curves around the platform.

---

## 2. Build steps (one step at a time, each logged in CHANGELOG.md)

| Step | What we build |
|---|---|
| 2 | **Content and UI shell**: a `content.ts` data file, top bar, left and right text columns, bottom timeline, snapped chapter scrolling, dark/light theme switching, fonts (sans + mono) |
| 3 | **3D stage**: wireframe grid room, platform, lighting, camera framing, theme-aware colours |
| 4 | **Physics letters**: extruded 3D text per chapter (Rapier physics) that you can grab and throw |
| 5 | **Transitions**: letters scatter and drop in, halftone dot wipe, text scramble effect |
| 6 | **Particle bust**: our own point-cloud model that follows the cursor and scatters on hover |
| 7 | **Chapter objects and chips**: a stippled-shader object per chapter, plus draggable tech chips with an orange hover |
| 8 | **Case-study drawer**: a slide-in panel for projects |
| 9 | **Contact chapter**: social chips plus the 3D email letters |
| 10 | **Polish**: loader (particle knot), performance, mobile layout, SEO, then deploy on Vercel |

## 3. Content we need from you
- Name, title/tagline and a short intro
- Timeline chapters (jobs, hackathons, projects or school milestones): years, title, role, summary, "What I did" bullets, tech stack, project links
- Social links and email
- Optional: a photo or 3D scan of yourself for the particle bust (otherwise we use an abstract shape)
