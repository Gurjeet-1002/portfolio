# Portfolio — Change Log

Every change made to this project is recorded here, newest first.

---

## 2026-12-30 — LeafNote website pictures
Two screenshots of the LeafNote site, the book shelf and the reader in dark mode, now live in `public/projects/leafnote/`. My LinkedIn project loads its pictures from there, so don't move or rename them.

Also fixed a misplaced line in `vercel.json` that had stopped the last two updates from going live.

---

## 2026-12-30 — A LeafNote page with the demo video
- **New page at `/leafnote/`** for our Clone & Conquer project: the 43-second demo video, the idea, how it works, the team, and links to the live app and code.
- It has its own preview picture, so the link looks right on LinkedIn.
- The address works with or without the final slash (a small rewrite in `vercel.json`).
- It is a plain page in `public/leafnote/`, and the 3D site itself is unchanged.

---

## 2026-12-30 — Shorter LinkedIn address
My LinkedIn profile now has a cleaner address (`linkedin.com/in/gurjeetsingh-dev`), so the site and the resume PDF link to that one. The contact links on the resume PDF also fit on one line now, instead of splitting the LinkedIn address.

---

## 2026-12-30 — LinkedIn opens my real profile
Every LinkedIn link on the site now opens my own profile instead of a search page, and the profile link is on the resume PDF too.

---

## 2026-12-26 — JEE Main score written as a percentile
The JEE Main maths score now reads "93 percentile" on the resume, in the PDF and on the journey map, so it can't be taken for marks.

---

## 2026-12-24 — Four projects on the resume, and a PDF to download
- **The resume now lists all four projects** (Print Queue, Codeforces Tracker, DSA Visualizer, Global Health Insights), each with its links; Print Queue also links to the no-login demo.
- **"Download PDF" button** at the top of the resume pop-up: one A4 page, plain and readable by application forms (`public/Gurjeet-Singh-Resume.pdf`).
- The PDF is made from the same text as the pop-up (`src/content.ts`). After editing the resume, run `npm run resume` to remake it (`scripts/make-resume.mjs`, needs Google Chrome).
- LinkedIn is left off the PDF until the real profile link replaces the search page.

---

## 2026-12-24 — Print Queue's shop poster, with a QR to scan
A sixth card in the Print Queue pop-up, **"Shop poster"**: the counter poster from the project's repo, with a large copy of its QR code beside it so a phone can scan it off the screen (`public/projects/print-queue/poster.jpg`). It opens the real order page, and the caption says so.

---

## 2026-12-24 — Demo dashboard for interviewers
The Print Queue pop-up has a new box, **"Try the shopkeeper's dashboard"**, which opens https://gurjeet-print-queue.netlify.app/demo. It needs no login and uses invented orders. Any project can have one (`tryIt` in `src/content.ts`).
- "Watch the demo" is now "Watch the video", so the two aren't confused.
- The README links to the demo too.

---

## 2026-12-24 — Print Queue added; projects and certificates now open on phones
**New project: Print Queue** (fourth card on the Projects slide), with the same card, 3D pop-up, animations and sounds as the others.
- Five screens in the pop-up: order page, demo video, dashboard, tracking and the problem it solves (`public/projects/print-queue/`).
- **The demo video plays inside the pop-up**: click its card or "Watch the demo". It only downloads when played. The original 87 MB file was re-encoded at 720p to 18 MB. Esc puts the video away, a second Esc closes the pop-up.
- The slide's text and highlights are shorter, so four projects fit on small laptop screens and the text no longer runs into the letters.

**Problems found and fixed:**
- **Phones, tablets and narrow windows couldn't open any project, certificate or the journey map**, because the right column is hidden there. They now sit under the text (`SmallScreenExtras` in `ChapterInfo.tsx`).
- **On phones the text ran over the 3D letters and the portrait.** The stage now sits lower on tall screens (`CameraRig` in `Scene.tsx`) and the text is tighter.
- **Link previews (WhatsApp, LinkedIn) had no working picture**: the address was relative, and it showed a project. It is now a full address to a picture of the portfolio (`public/og.jpg`).
- **The GitHub README was still the Vite template.** It now describes the portfolio.

---

## 2026-12-21 — Tested in real Safari and Chrome; fixed an intro audio error
Tested with a temporary self-driving copy of the site (not committed) in the user's own Safari and Chrome on this Mac. It reported every step back to a local log.

**Results:**
- **Safari, no sound:** Core Python opened and closed 12 times in a row. Then the user's full path from their recording (Tech stack → Hackathon certificates → Projects → Hackathon certificates → Core Python twice) ran for 2 rounds. No black screen, 60 fps.
- **Safari, sound on** (the user clicked Enter): 3 full rounds of that path, Core Python opened 9 times. No black screen.
- **Chrome, sound on:** Core Python opened 15 times, each about 1 s after arriving on Tech stack, as in the recordings. No black screen, 120 fps.

**Found and fixed:** skipping the intro and the intro's own ending could both close its audio, which threw an "AudioContext already closed" error in Chrome. It now closes once, quietly (`src/intro/Intro.tsx`).

---

## 2026-12-21 — Fixed the Safari black screen (the real cause)
The user sent a screen recording (Safari, live site). Hackathon certificates opened fine. Then on Tech stack they clicked "Certificate in Core Python ↗", and about a second later the whole page went black (text, panel, everything) and stayed black. Even the tab's sound indicator disappeared, so Safari's page crashed outright; the 3D didn't just stop.

**Cause:** every dotted scene sizes its dots as `size / distance from the camera`.
- Opening a pop-up makes the slide's dots burst outward, and on Tech stack the terminal sits close to the camera. Some dots flew almost into the lens, where the distance is close to zero, so their size shot up to hundreds of pixels.
- Thousands of huge glowing dots stacked on top of each other made one frame far too heavy for the graphics chip.
- Safari draws the whole page on the graphics chip, so it reset it and the entire page went black. Chrome is more forgiving, which is why it didn't show in testing.

**Fix, in all six dotted scenes** (portrait, Journey, Tech stack, Hackathons, Projects, Connect):
- **Dot size is capped** at 0.75 × the normal dot scale. It scales with the screen, so big monitors look the same, and normal dots are well under it.
- **The camera distance used for sizing** is never less than 2.
- **Dots more than 90 % blown away**, which are almost invisible by then, aren't drawn at all.
- This adds to the earlier safety measures: the 3D freezes behind pop-ups, the canvas restarts if the browser drops it, and the certificate has a loader, retries and a fallback link.

**Checked:**
- Every slide looks the same as before.
- Clicked the right-column "Certificate in Core Python" link as in the video. Mid-burst (0.4 s) and settled, the certificate shows, and it showed in all 6 quick open/close tests after that.
- No shader or console errors.
- Couldn't run Safari itself from the test browser.

---

## 2026-12-21 — Certificate pop-up made reliable on any laptop
Reported by the user: the Core Python certificate still sometimes doesn't load, and sometimes the whole screen goes black, even though the frame rate is fine. They asked for a strict fix for every kind of PC.

**Why:**
- Opening a pop-up asked the graphics card for the most work at exactly that moment. It drew the 3D scene bursting apart behind the panel, with the glow effect at 4× anti-aliasing. It also animated the panel and decoded the certificate on top.
- The previous change also kept every preloaded picture decoded in memory, about 100 MB on a low-memory laptop.
- When a browser's graphics process runs out of room it drops its work, and the whole tab flashes black or pictures fail to appear.
- If the picture download failed or stalled, the panel just stayed black, with nothing to tell you or try again.

**What changed:**
- **The 3D freezes behind any pop-up** (`src/scene/Scene.tsx`). Once its dots have blown apart (1.3 s), the scene stops rendering: the last frame stays on screen and the graphics card does no work. It comes back when the pop-up closes, with its clock reset so the dots gather smoothly instead of jumping.
- **Lighter glow:** 2× anti-aliasing instead of 4×.
- **Pictures are no longer held decoded in memory** (`src/App.tsx`). They are only downloaded ahead into the browser's cache, which is still instant to show and costs no memory.
- **The certificate never shows as a black box** (`src/components/CertificatePanel.tsx`):
  - a spinner with "Loading certificate…" while it downloads;
  - an automatic retry if it fails or stalls for 6 s, up to 3 tries;
  - if all tries fail, "Couldn't load the picture here" with a link to open it in a new tab;
  - the picture stays hidden until it has really loaded, so a broken-image icon never shows.

**Checked:**
- Core Python certificate: the picture is visible 7 ms after the click, and its scorecard page works too.
- All 5 hackathon certificates show.
- After closing a pop-up, the 3D unfreezes and the dots gather back smoothly.
- With the file deliberately missing: the loader showed, then 2 retries, then the fallback link. The broken-image icon stayed hidden.
- No console errors.

---

## 2026-12-21 — Certificates show up straight away, not after a black second
Reported by the user: on their Mac, in Chrome, opening a certificate still shows a black page, and the image loads late.

**Why:** the earlier fixes went after the 3D scene and the file sizes. The real delay was in the pop-up's own animation (`src/components/PopPanel.tsx`):
- The panel opens as a solid black box over most of the page.
- Its content, the certificate included, only started coming in **1 s** after the click, and faded in through a blur.
- Blurring a large image is redrawn on every frame, which is slow, so on a normal laptop the panel sat black for well over a second.
- Measured on the live site, even on a fast Mac: the certificate started showing at 1105 ms and was fully visible at 1471 ms.

**What changed:**
- **Pop-up timing:** the panel opens in 0.55 s instead of 1 s, and its content starts at 0.3 s instead of 1 s. The orange flash, scan line and ✕ button are retimed to match, and closing is quicker too. This applies to every pop-up (resume, journey map, certificates, projects).
- **No blur:** content now rises and fades in without a blur, so it's cheap to draw.
- **Images ready in memory:** preloaded certificates and screenshots are now decoded ahead of time and kept in memory (`src/App.tsx`). The certificate image is drawn on its first frame (`decoding="sync"`, high fetch priority).

**Checked on the new build:**
- The certificate starts showing at **369 ms** (was 1105) and is fully visible at **603 ms** (was 1471), with the slowest frame at 12 ms.
- A screenshot 0.45 s after the click already shows the certificate.
- No console errors.

---

## 2026-12-21 — All sounds play straight after Enter
Reported by the user: after clicking Enter, the intro's sounds play, but the portrait forming and the letters dropping are silent. Everything is heard only after they tap the dotted portrait.

**Why:**
- The site's sounds use one shared audio player (`src/sound/sound.ts`), which was only created the first time a sound played. That first sound is the portrait forming, a few seconds after the Enter click, so the player was created with no click of its own.
- Browsers, Safari above all, keep such a player muted until a click or tap. Scrolling doesn't count, so it stayed muted until the portrait was tapped. (The intro's own sounds worked because they start during the Enter click.)
- In Chrome-based browsers any earlier click counts, which is why it worked there and not in Safari.

**What changed:**
- **`unlockSound()` starts the shared player during the Enter click** (`src/intro/Intro.tsx`). It also plays an inaudible one-sample blip, which older Safari needs before it counts the player as started.
- **Fallback:** the first click, tap or key press anywhere starts it. This covers returning visitors, who skip the intro.
- **Coming back to the tab** wakes the player if the browser paused it.

**Checked:**
- Clicking the real Enter button, then waiting with no other click: the site's player is "running" when the portrait forms, and the intro's player closes as before.
- Couldn't reproduce the exact Safari behaviour in the test browser, which is Chrome-based.

---

## 2026-12-21 — No more black screen when opening a certificate
Reported by the user: sometimes the page turns black when they click a certificate on the Tech stack slide.

**Why it happened:**
- Opening or closing a certificate makes every dot on the slide burst apart at once, which briefly lowers the frame rate.
- The automatic quality check from the earlier speed fix read that dip as "this laptop is slow" and switched to lite mode while the animation was still running. Lite mode removed the glow effect completely, and tearing it down mid-frame could leave the canvas black.
- Reproduced here: the first certificate open switched this fast Mac into lite mode.
- On weaker graphics chips, the browser can also drop the 3D drawing surface (a "lost context"), which leaves a black screen until the page is reloaded.

**What changed (`src/scene/Scene.tsx`):**
- **The quality check ignores the site's own moments.** For 3 s after a pop-up opens or closes, or a slide changes, the dip doesn't count.
- **It only steps down when the laptop stays slow:** about 4 s of low frame rates, judged against the screen's refresh rate. It steps down once to 1× pixels, instead of resizing the canvas again and again.
- **The glow is switched off instead of removed** in lite mode, so nothing is torn down mid-animation.
- **Black-screen recovery:** if the browser drops the 3D, the site starts a fresh 3D view in lite mode straight away.
- Lite mode no longer shrinks the shadows; that changed shadow textures mid-animation and saved little.

**Checked:**
- 8 quick opens and closes of the certificates: the site stays in high quality (before, it went to lite on the first).
- Forcing the browser to drop the 3D: a new 3D view appeared within a second, the scene came back, and certificates still open and close normally.
- No console errors.

---

## 2026-12-21 — A hidden speed meter for testing on other laptops (?fps)
Requested by the user: a way to see how smoothly the site runs on other laptops, such as a friend's Windows laptop.

- Open the site with `?fps` on the end, for example https://gurjeetsingh-dev.vercel.app/?fps, and a small box shows in the top right (`src/components/FpsMeter.tsx`). Visitors without `?fps` never see it.
- **What it shows:**
  - **frames per second**, coloured green (50 and up, smooth), orange (30–49, okay) or red (under 30, choppy), and the slowest frame in the last half second;
  - **quality:** "high quality" or "lite mode" (the automatic step-down on slow laptops), and the pixel ratio;
  - **the graphics chip** the browser is using, e.g. "Intel UHD Graphics 620" or "NVIDIA GeForce RTX 3050", to see whether a laptop with two chips is using the fast one.
- Checked: with `?fps` it showed 120 fps, high quality, ×1.5, Apple M5. Without it, nothing appears. No console errors.

---

## 2026-12-21 — Faster on other laptops, and certificates open instantly
Reported by the user: the site runs slowly on other people's laptops, and certificates take time to load.

**What was slow, and what changed:**
- **Every slide's 3D scene was drawn on every frame, even hidden ones.** The six dotted scenes (about 150,000 dots in all) only faded out when you left their slide, so the graphics card kept processing all of them. Each scene now switches itself off once it has blown away, and back on when you return. This is the biggest saving for weaker laptops.
- **Quality now adapts to the laptop.**
  - It starts sharp (at most 1.5× pixels, down from 2×).
  - If the frame rate keeps dropping, it renders fewer pixels, turns off the glow and vignette, and uses smaller shadows, so slower laptops stay smooth.
  - Shadow maps are 1024 px (512 in lite mode), down from 2048.
- **The start screen appears almost at once.** The 3D code (three.js, physics, glow) is now a separate download that loads while the visitor is on the start screen. The page needs 140 KB compressed before it shows, down from 1.27 MB.
- **Certificates:**
  - Converted to WebP, at most 1500 px on the long side, which is still sharper than the pop-up shows them: 2.3 MB → 648 KB in total. The Python scorecard went from 943 KB to 249 KB.
  - All certificates and project screenshots are fetched in the background, 3 s after arriving, while the visitor reads the first slide. A slide's own pictures are fetched as soon as it's reached. Checked: all 7 certificates were loaded before the click, and the pop-up showed its image straight away.
- **Checked:** every slide in the production build, going forward and back (scenes switch off and come back), the certificate pop-up, and no console errors.

---

## 2026-12-21 — Live on Vercel: https://gurjeetsingh-dev.vercel.app
Requested by the user: keep the code on GitHub (Gurjeet-1002/portfolio), deploy with Vercel connected to that repo, and pick the best URL.

**The URL:**
- Taken on Vercel: `gurjeet`, `gurjeetsingh`, `gurjeet-singh`, `gurjeet-portfolio`.
- Chosen: **gurjeetsingh-dev.vercel.app**, the full name plus "dev". It's short and professional.
- Free alternatives that were checked: `gurjeet-1002`, `gurjeetsingh-portfolio`.

**Setup:**
- `vercel.json` builds with Vite into `dist`. The hashed files in `assets/` are cached for a year, since their names change whenever their content does.
- `.vercel` and `.env*` are ignored by git, so Vercel's local link and token never reach the public repo.
- The Vercel project `gurjeetsingh-dev` was created and the first production deploy made from the CLI.
- **Checked live:** title, every slide, the contact page, and no console errors.

**GitHub connected:** Gurjeet linked GitHub to Vercel and installed the Vercel GitHub app for the `portfolio` repo, then `vercel git connect` linked it. Every push to `main` now rebuilds and updates https://gurjeetsingh-dev.vercel.app by itself (checked with this very commit).

---

## 2026-12-21 — Review and polish before deploying: start screen, glow, deploy-safe paths, phones
Requested by the user: review the whole portfolio, fix any technical issues, enhance the 3D, simplify the start screen and make Enter large.

**Start screen:**
- The line above the button reads **"Gurjeet Portfolio"**, without the year (also on the welcome screen).
- **Enter** is now a large round button (144 px, 176 px on wide screens) with an orange glow that fills orange on hover.

**3D, across every slide:**
- **Bloom:** the dots, sparks, orange accents and letter highlights now glow softly. `@react-three/postprocessing` was already installed, but nothing used it.
- **Vignette:** darker corners pull the eye to the stage.
- **Camera:** it drifts slowly even when the cursor is still, so the stage keeps breathing.
- **Contact burst:** its halo is toned down so it reads as a glow, not a disc.

**Technical fixes:**
- **Deploy-safe paths.** Every image and font used an absolute path (`/projects/…`, `/certificates/…`, `/fonts/…`), which would have broken on GitHub Pages, where the site lives at `/portfolio/`. Images now go through `asset()`, the 3D font uses `BASE_URL`, and Vite builds with `base: './'`. Checked by serving the build at `/portfolio/`: all 18 images, the fonts and the portrait load, with no console errors.
- **Contact page on phones.** The eight contact cards ran into the timeline. Phones now get a 4×2 grid of app icons, and the orbiting icons step aside there.
- **Share preview and search:** a page description, Open Graph tags (title, description, image), a theme colour, and the title "Gurjeet Singh — Portfolio".

**Previous step, not logged at the time:**
- Codeforces (Gurjeet_Singh1002) added to the contacts with its own icon.
- The contacts were split in two: profiles on the left ("Find me online"), email, WhatsApp and phone on the right ("Write or call").
- **Contact cards:** they flip in from their side and tilt towards the cursor with a glare.
- **Burst:** it gained atom-like rings with racing sparks, a beating halo, and a lean towards the cursor.
- **Orbiting icons:** they turn like a carousel and look like thick, glossy tiles.

---

## 2026-12-21 — Contact slide: CONNECT, a dotted burst with orbiting app icons, and all the links
Requested by the user: replace the "…" after Projects with an animated symbol, and turn the last page into a contact page with every social link, a fitting word and a dotted burst with app icons going round it.

**Projects heading:**
- "Projects…" is now **Projects `</>`**: an orange code symbol whose brackets breathe in and out while the slash flips over.

**Contact slide (the last page):**
- The 3D word is now **CONNECT** (was SAY HELLO).
- **A new dotted scene, the burst** (`src/scene/DottedConnect.tsx`):
  - a dotted globe at the centre that turns and beats every 3.2 s, sending a bright orange ring out along its rays;
  - dots streaming out of it in every direction;
  - two tilted dotted orbits, with the **7 app icons riding round them**: GitHub, LinkedIn, Instagram, personal email, student email, WhatsApp and phone;
  - a dotted line joins each icon to the core, with an orange pulse running along it, like a message being sent.
- **The icons:**
  - drawn as rounded app icons in each app's colours (`src/components/SocialIcon.tsx`);
  - the ones in front are bigger and brighter, and the ones behind the burst fade back;
  - hovering one brings it forward, shows the handle or number, speeds up its pulse and plays a note;
  - clicking one opens the link.
- Like the other dotted scenes, it glows near the cursor, a tap sends a wave, it gathers from dust when you arrive and blows apart when you leave.
- Gurjeet's dotted bust now shows only on the first page.
- **The contact list** on the left:
  - every link as a card with its icon;
  - GitHub, LinkedIn, Instagram and WhatsApp in pairs;
  - the personal email, the student email and the phone number on full rows, so nothing gets cut off, each with a **copy** button.
- **Top bar links:** GitHub, LinkedIn, Instagram and Email. X was removed, and Email now goes to the personal address.
- **LinkedIn:** until the exact profile URL is added, the link searches LinkedIn for the name. It's set in one place, `LINKEDIN` in `src/content.ts`.

---

## 2026-12-21 — Third project: DSA Visualizer, on the PROJECTS slide
Requested by the user: build the third project as a website, push it as its own repo, and add it to the portfolio like the other two.

**The project** (repo Gurjeet-1002/dsa-visualizer, live at https://gurjeet-1002.github.io/dsa-visualizer/):
- Built from Gurjeet's own DSA practice in Python:
  - five sorts: selection, bubble, insertion, merge, and quick with the first number as the pivot;
  - three array problems: remove duplicates (two pointers), rotate by k (three reversals), move zeros.
- Each algorithm runs once and records every step. The player can then go forwards or backwards at any speed, or jump to any step with the slider (keys: Space, ← →, Home).
- What you see at each step:
  - bars coloured for compare, swap, write, pivot and done;
  - pointers (i, j, low, high, min…) under the bars;
  - helper lists (merge's result, insertion's key, the zeros temp list);
  - a sentence explaining the step;
  - the running line of the Python highlighted;
  - live counts of comparisons and swaps.
- Each algorithm also shows its best, average and worst time, space and stability.
- You can type your own numbers, change the size, and turn on sound.
- **The race:** all five sorts on the same numbers (random, nearly sorted, reversed or few unique). Each gets the same number of operations per tick.
- **Side by side:** a table of every algorithm's complexity, with real operation counts on 30 numbers.
- Checked:
  - every algorithm on 300 random arrays, all correct;
  - in the browser, with no console errors and no sideways scroll on a phone.

**In the portfolio:**
- DSA Visualizer is the third showcase card on slide 5 and opens as Project · 03, with 6 screenshots taken from the live site in `public/projects/dsa-visualizer/`:
  1. overview
  2. quick sort
  3. merge sort
  4. the race
  5. rotate by k
  6. the comparison table
- The three cards now sit in one row of three, with the badge shortened to "3D ↗".
- The slide's summary, description, highlights and stack now cover all three projects.

---

## 2026-12-21 — Codeforces Tracker: an interactive rating chart, and a new screenshot
Requested by the user: with only one contest, the rating graph looked too simple, so make it richer and interactive.

**In the tracker** (its own repo; live within a minute of each push):
- **Every solved problem** is now a dot on the chart, placed at the day it was solved and its difficulty, in its rank colour. That's 85 points for Gurjeet even with one contest.
- **Average difficulty of the last 10 solves** is drawn as a glowing orange trend line with a soft area under it.
- **Contest rating** stays on top, with each point labelled with its rating and change when there are only a few.
- **Goal:** a dashed line at the next rank, choosing from the three ranks above. A progress bar under the chart shows the points to go, e.g. 398 → Pupil 1200, 802 to go.
- **Interactive:**
  - switch each layer on or off;
  - zoom to All, 1Y, 6M, 3M or 1M ("nothing in this range" when it's empty);
  - hover anywhere for a crosshair with date and rating pills;
  - hover a point for its tooltip (problem, rating, date, tags; or contest, rank, change), and click it to open it on Codeforces.
- Dots shrink as the count grows, so a profile with thousands of solves stays readable (checked on tourist: 2,788 solves, 311 contests).

**In the portfolio:**
- The tracker's Rating screenshot was recaptured from the live site with the crosshair and a tooltip showing.
- Its caption and the "What it does" line describe the interactive chart.

---

## 2026-12-21 — Second project: Codeforces Tracker, on the PROJECTS slide
Requested by the user: build the Codeforces project, push it as its own repo, and add it to the portfolio like the first one.

**The project:** a live dashboard of any Codeforces profile, built on the public Codeforces API.
- It's plain HTML, CSS and JavaScript, with the charts drawn by hand in SVG and CSS.
- It opens on Gurjeet's profile, `Gurjeet_Singh1002`.
- **Sections:**
  - profile in its rank colour;
  - the numbers: solved, submissions, acceptance, active days, current and best streak;
  - a year-long activity heatmap;
  - rating over the coloured rank bands, plus the latest contests;
  - solves by difficulty;
  - topics: most solved, weak topics and next to learn;
  - verdicts and languages;
  - recently solved.
- It handles a wrong handle, Codeforces' rate limit, and profiles with few contests.
- It has its own public repo, [Gurjeet-1002/codeforces-tracker](https://github.com/Gurjeet-1002/codeforces-tracker), and is live at https://gurjeet-1002.github.io/codeforces-tracker/.

**Slide 5:**
- The text now covers both projects: "Two dashboards, both live…".
- "Highlights" replaces "What it does", and REST API is added to the stack.
- The right column shows the two 3D project cards side by side (Live ↗ · Code ↗ under each).
- The tracker's showcase has the README write-up, a 3-step pipeline (Codeforces API → app.js → the page) and 6 screenshots: Overview, Activity, Rating, Difficulty, Topics, Recent. They were captured from the live site with Gurjeet's real data, in `public/projects/codeforces-tracker/`.

**The showcase pop-up works for any project now:**
- "Project · 01/02" comes from the project's place in the list.
- The address in the browser bar comes from its live link.

Verified in the browser at 1440×810:
- the slide shows both cards;
- the tracker's showcase opens as Project · 02 with its own address and all 6 shots, and moves with the keys;
- the build passes.

---

## 2026-12-21 — First project on the PROJECTS slide: Global Health Insights, with a 3D showcase
Requested by the user: add the project with its README write-up, its link, and 3D screenshots.

**The project:** Gurjeet's menu-driven pandas script (`healthcae_database.py`) has been turned into a website.
- `analysis.py` (pandas and numpy) exports `data.json`.
- The site has a country search, a top 3 podium, bar, bubble and donut charts drawn in SVG, and a sortable table.
- It has its own public repo, [Gurjeet-1002/global-health-insights](https://github.com/Gurjeet-1002/global-health-insights), and is live on GitHub Pages at https://gurjeet-1002.github.io/global-health-insights/.

**Slide 5 text** (`content.ts`), written from the README:
- the headline is "Projects…" (the orange dots mean more are coming);
- "Built, deployed and open source";
- a summary and description of the project;
- "What it does" (4 points);
- its stack (Python · pandas · numpy · HTML · CSS · JavaScript · SVG · GitHub Pages).

**Project card on the right** (`ChapterInfo.tsx`, `ProjectCard`):
- The project's screenshot leans towards the cursor in 3D, with a glare, and a second screenshot sits behind it in depth.
- It has an "Open 3D view ↗" tag, plus Live site ↗ and Code ↗ links.
- "This portfolio" stays as a plain link below.

**3D showcase pop-up** (`ProjectPanel.tsx`, new; same orange-line pop-up as the certificates):
- **Left, the README:** the tagline, about, Live site and Code on GitHub buttons, what it does, "How it works" as a glowing 3-step pipeline (analysis.py → data.json → the website), and the stack.
- **Right, a 3D stage:**
  - five screenshots (Overview, Search, Top 3, Charts, Data) as browser-window cards;
  - the front card faces you with a glare that follows the cursor;
  - the others fan out on both sides, turned away and pushed back in depth;
  - each card reflects on an orange perspective grid floor, with a glow behind it;
  - the whole stack floats and leans towards the cursor.
- **Moving between shots:** scroll, ← →, swipe, or click a card or label, with a note on each turn. There's a caption for each shot.
- **Like the other pop-ups:** the dotted scene blasts apart behind it, and Esc, ✕ or a click outside closes it.

**Screenshots:** captured from the live site at 1440 px (2×) in Chrome, with the animations finished. They're cropped per section to 1600×1000 in `public/projects/global-health/` (about 430 KB in all).

Verified in the browser at 1440×810:
- the slide text, the card and its links;
- the showcase opens, moves to the Charts card with the keys, and closes with Esc;
- all images load, and there are no console errors.

---

## 2026-12-21 — PROJECTS: blueprint → build → exploded view → gallery (replaces the globe)
Requested by the user: the globe didn't say "projects", so he picked a mix of three ideas: a blueprint that builds, an exploded app, and a gallery of project cards.

**The loop** (`DottedProjects.tsx` and `projectsShape.ts`, both rewritten; about 16 s):
1. **Blueprint:** a dotted grid sweeps across a drafting board tilted towards you (the first time you arrive), with a border, orange dimension lines, and the flat plans of an app screen's five layers drawn on it, slightly offset like a stack of sheets.
2. **Build:** the layers lift off the board one at a time, arc up, stand upright and land in place, each with an orange flash and a rising note. The board fades back to a faint floor.
3. **Exploded view:** the finished screen turns to three-quarters and pulls apart into its five layers, 0.85 apart. Dotted lines join their corners, and the back layers dim so the depth reads. Then it snaps back together. The layers, back to front:
   - **code:** `export function Project() { … <Hero title="Projects" /> … }`;
   - **background:** the window, title bar and lights;
   - **layout grid:** 12 dashed columns;
   - **images and cards:** a hero image with a sun and mountains, and three cards;
   - **text and buttons:** nav, a "Projects" heading, body text, an orange button and card captions.
4. **Gallery:** a ring of eight small project cards (dashboard, code, graph and page minis) circles behind the screen. It lights up and turns one step to the next project, with a note.
5. **Fold:** the screen folds back down onto the board, layer by layer, and it builds again.

**Digital and 3D touches:**
- a scan line runs down the standing screen;
- glitches make a slice jump sideways with an orange split;
- the whole scene sways a little, turns with the cursor, and is drawn 20% bigger than the other scenes.

**Same as the other dotted scenes:** cursor glow, tap → wave and water-drop sound, gathers from dust on arrival and blows apart on leaving. Sounds (landing notes, a whoosh opening and closing, the gallery note) play on the first loop only.

Verified in the browser at 1440×810:
- the blueprint, the layers rising, the turned exploded view, the closed screen with the lit gallery, and the fold back all render, with no shader errors;
- the landing notes play.

---

## 2026-12-21 — Slide 5 becomes PROJECTS, with a dotted digital globe
Requested by the user: turn the fifth slide into Projects, with PROJECTS on the disc and a dotted scene with strong 3D and digital effects.

**The slide** (`content.ts`, chapter `now`):
- the disc word **BUILDING → PROJECTS**;
- the timeline label **Now → Projects**, with its period shown as **</>**;
- `dots: 'projects'`, and the narrower left column (`ChapterInfo.tsx`).
- The slide's text is still the old placeholder; it gets rewritten next.

**The scene** (`projectsShape.ts`, `DottedProjects.tsx`, both new; mounted in `Scene.tsx`):
- **A digital globe:** 9,000 evenly spread dots (a Fibonacci sphere) with faint latitude and longitude lines. It spins and is tipped towards the camera, and the back half is dimmer than the front, so it always reads as a solid sphere.
- **Deploy arcs:** eleven glowing orange "server" nodes pulse on the surface, and ten arcs lift off the globe between them. Packets of orange light (with a short trail) race along each arc at their own speeds.
- **Two dashed rings** orbit at opposite tilts and directions, each with a bright little satellite.
- **Four dotted browser windows** orbit further out, facing the camera and dimming as they pass behind. Each shows a mini project UI that flickers as if live: a bar chart (a dashboard), lines of code, a rising line graph, and a web page layout.
- **Data streams:** 46 columns of dots stream up from the floor around the globe, some orange.

**The digital effects:**
- a **scan band** sweeps up the globe, lighting the dots it passes;
- every 3–6 s a **glitch**: a horizontal slice jumps sideways for a split second with an orange split.

**Same as the other dotted scenes:**
- it turns with the cursor, and dots near the cursor glow;
- a tap on the globe or a window sends a wave of light with the water-drop sound;
- it gathers from dust when you arrive and blows apart when you leave or a pop-up opens.

Verified in the browser at 1440×810:
- the globe, arcs and packets, rings, windows and streams all render;
- a tap on the globe plays the ripple (8 oscillators), and a tap on the floor plays nothing;
- no WebGL or shader errors.

---

## 2026-12-21 — HACKATHONS headline: "Hackathons" and a blinking laptop
Requested by the user: the fourth slide's main title becomes just **Hackathons** (capital H), with a blinking laptop at the end.
- `content.ts`: `years: '4 hackathons…'` → `'Hackathons'`, and a new optional `headlineIcon: 'laptop'`.
- `ChapterInfo.tsx`: a new `BlinkingLaptop`, a small orange laptop drawn in SVG (lid, base, and a `>` prompt on the screen) sitting after the word at text height:
  - its screen glow and the little cursor on it blink with the same `blink` keyframes (1.1 s, on/off) as slide 3's "> Stack" cursor;
  - it is decorative (`aria-hidden`), so screen readers just read "Hackathons".

Verified in the browser: the headline reads "Hackathons" with the laptop after it, and its blink animation is running.

---

## 2026-12-21 — HACKATHONS: a photo from Clone & Conquer
Requested by the user: add the group photo from Clone and Conquer (him with his team and the OSEN × Craftora organisers) after the certificates.
- **The image** (`public/certificates/hackathons/clone-and-conquer-team.jpg`, 1768 × 993): the black strip at the bottom of the screenshot is cropped off; enlarged 1.5× (Lanczos), with a touch of contrast and gentle sharpening.
- **Page 05 · On stage** (`content.ts`): the last page of the hackathon pop-up, so it stays low-key. Its detail line reads "Clone and Conquer at Rishihood, with the OSEN × Craftora team · 29 Nov 2026".
- **The link** now reads "4 certificates and a photo".
- Advised before publishing: there are other people in the photo, so it's worth checking they're happy to be on a public portfolio.

Verified in the browser: clicking "05 · On stage" shows the photo (loaded at full size), with the detail line and "Back to Clone & Conquer".

---

## 2026-12-21 — HACKATHONS: the Clone & Conquer certificates
Requested by the user: add his two Clone and Conquer certificates (sent again as phone screenshots), cropped and sized properly.
- **The images** (`public/certificates/hackathons/clone-and-conquer-winner.jpg` and `…-participation.jpg`, 1752 × 1242):
  - the black phone bars above and below are cropped off, leaving just the certificate with its blue border;
  - enlarged 3× (Lanczos) with gentle sharpening, so they stay crisp in the pop-up and at full size.
- **The pop-up's new pages** (`content.ts`):
  - **03 · Clone & Conquer · 2nd**: "Certificate of Winner", 2nd place, 29 Nov 2026;
  - **04 · Clone & Conquer**: "Certificate of Participation";
  - each with its own detail line.
- **The link** now reads "4 certificates · participation and 2nd place", and the issuers include Craftora and Rishihood.

Verified in the browser: scrolling goes 01 → 02 → 03 → 04 (all images load), ↑ goes back, and the detail line and the "Back to…" hint update.

---

## 2026-12-21 — HACKATHONS: the real hackathons, and their certificates
Requested by the user: fill the fourth slide with his hackathons, and add the certificate photos at the end of the right column, opening like the Python certificate.

**The hackathons** (`content.ts`, chapter `project`), in order:
1. **HackIIITD** of ESYA'26, IIIT Delhi (team Ctrl Alt Elite)
2. **Vivekananda Innovation Hackathon 2026**, DTU (team VibeCoders)
3. **Clone & Conquer** at Rishihood University (2nd place)
4. **Build & Break**, E-Summit'27 at IIT Roorkee (certificate still to come), with many more registered

**Slide text:**
- headline "**4 hackathons…**" (the … in orange: more on the way); role "Teams · build · pitch";
- summary "My first year, spent building with a team against the clock.";
- a paragraph naming each one, with the event names in orange. The 2nd place is mentioned in plain text, not highlighted, as he asked.

**Right column:**
- the list heading is now **Hackathons** (new optional `didLabel`), listing the four;
- the placeholder Stack and Projects are removed;
- **Certificates**, last: "Hackathon certificates ↗".

**Certificates pop-up** (same `CertificatePanel` as the Python one):
- one page per certificate: 01 · HackIIITD, 02 · Vivekananda Hack (`public/certificates/hackathons/`);
- scroll, the arrow, keys or swipe move between them;
- each page can now carry its own detail line (event, place, team) under the page list (`pages[].detail`);
- the hint reads "Scroll for <page>" / "Back to <page>".

**Orbiting tags:** the placeholders are replaced with HackIIITD, Vivekananda Hack, Clone & Conquer, Build & Break, IIIT Delhi, DTU, Rishihood, IIT Roorkee.

**Timeline:** period 2025 → **2026**.

**Not yet added** (added in the next entry): the two Clone & Conquer certificates. They were first sent as PDFs inside WhatsApp's private folder, which macOS doesn't let other apps open.

Verified in the browser at 1440×810: the text and list show; the pop-up opens on HackIIITD and one scroll moves to the Vivekananda certificate, with the detail line and hint updating.

---

## 2026-12-21 — HACKATHONS: a countdown clock that bursts into a laptop on a podium
Requested by the user: the dotted scene for the fourth slide, the countdown clock + trophy idea. He asked not to make his 2nd place the centre of it (it's already on the hero and in the certificates), and to mix in a laptop and the podium, so the scene shows "winning" without a big "2".

**The loop** (`DottedHackathon.tsx`, about 20 s, restarting each time the slide comes on screen):
1. **Countdown:** a 3D dotted hackathon timer (rounded box with depth, a stopwatch crown and side buttons on top, "● HACKATHON · TIME LEFT" label) counts down from **24:00:00**, the hours flying by. Seven-segment digits, slanted like a stopwatch, extruded a little; unlit segments stay as faint ghosts. A START → DEMO progress bar fills in orange as the time goes.
2. **The last ten seconds** tick for real: the digits and colons turn **orange**, the colons blink, and each second makes a short "tock" that rises in pitch.
3. **00:00:00** flashes, then every dot **swirls** (each leaves at its own moment, arcing out and sparkling) into:
   - a **dotted laptop** (keyboard of 48 keys, trackpad, a screen leaning back) on a **three-block podium** with no numbers on it;
   - on the screen, a **git commit graph draws itself** left to right (main line, a feature branch splitting off and merging back, commits as rings, the last one big and orange), then **"submitted ✓"** lands in orange with a three-note chime;
   - a small **trophy** with a star on the left block, a **coffee mug** with rising steam on the right block, and **confetti** falling over it all.
4. After about 8 s the dots swirl back into the clock and it starts again.

**3D and effects, the same as the other dotted scenes:** the whole thing sways slowly and turns with the cursor; dots near the cursor glow; a tap sends a wave of light with the water-drop sound; it gathers from dust when you arrive and blows apart when you leave or a pop-up opens. Sounds play on the first loop only, so they never nag.

**Orbiting tags:** eight chips circle the scene on the same two rings as the TECH STACK tags. They're placeholders until the real names are in: Hackathon 01–04, Idea, Build, Pitch, Ship (`orbit` in `content.ts`).

**Files:** `hackathonShape.ts` (new: both shapes share one set of dots; dots one shape doesn't need are hidden there), `DottedHackathon.tsx` (new: the morphing shader and the timeline), `sound.ts` (`playClockTick`, `playSubmit`), `Scene.tsx`, `content.ts` (`dots: 'hackathon'`, `orbit`), `ChapterInfo.tsx` (the narrower left column, as on slide 3).

Verified in the browser:
- the clock counts down (10:55:27…), the last seconds are orange (00:00:03);
- the dots swirl into the laptop scene with the graph, "submitted ✓", the trophy, the mug and the confetti, then back again;
- sounds on the first loop: 10 tocks, then the chime (28 oscillators).

---

## 2026-12-21 — TECH STACK: a Stack row in the right column
Requested by the user: add the "Stack" heading with his stack as chips on the third slide (`content.ts`, `stack` on the TECH STACK chapter). It sits between "What I did" and "Certificates", in the same outlined mono chips as before, and lists the same ten tools as the tags orbiting the terminal: **Python, C++, NumPy, pandas, matplotlib, Git, GitHub, HTML, VS Code, Terminal**.

Verified in the browser: the heading and all ten chips show, fitting in two rows.

---

## 2026-12-21 — Slide 4 becomes HACKATHONS, in the dark theme
Requested by the user: start on the fourth slide by giving it the same theme as slides 1–3, with HACKATHONS on the disc (`content.ts`, chapter `project`):
- `theme: 'light'` → **`'dark'`**: the same black background, grid room, white letters and disc as the first three slides.
- The disc word **SIDE PROJECT → HACKATHONS**, with the same letters, drop-in and dragging as the others.
- The timeline label **Side project → Hackathons** (also used by slide 3's "Next:" link).
- The slide's text is still the old placeholder; it's rewritten next.

Verified in the browser at 1440×810: slide 4 is dark and HACKATHONS sits on the disc.

---

## 2026-12-21 — Python certificate: the certificate first, then the scorecard
Requested by the user: add the Python certificate itself next to the scorecard. The certificate opens first, and an arrow or scrolling takes you to the scorecard.
- **The image** (`public/certificates/python-certificate.jpg`, 1800 × 2503, new): the Ivy Institute of Advanced Education "Certified that…" certificate, Grade A+. It got the same clean-up as the scorecard: straightened from the photo (the paper's corners mapped onto a rectangle, the blanket around it cropped off), evenly lit like a scan, and sharpened; the QR code, signatures and verification number are crisp. The scorecard is renamed `python-scorecard.jpg`.
- **Data** (`content.ts`): a certificate now has `pages` (label + image, in order: Certificate, Scorecard) instead of one `image`, and `verify` (the institute's verify page and verification no. 37CCI537).
- **The pop-up** (`CertificatePanel.tsx`):
  - always opens on the certificate;
  - **scroll down**, press **↓ / → / Page Down / Space**, swipe up, or click **"Scroll for the scorecard ↓"** (the arrow bobs) to go to the scorecard; on the scorecard it reads **"↑ Back to the certificate"**, and scrolling up / ↑ goes back;
  - the pages slide up and away like paper in a stack (slight turn and scale), with a soft note each turn (`playMapStep`);
  - the left column lists **01 · Certificate / 02 · Scorecard** with an orange line on the current one (click to jump), "Open full size ↗" for the page you're on, and a **Verify ↗** button to the institute's verification page with the verification number under it.

Verified in the browser at 1440×810: opens on the certificate with the hint; one scroll goes to the scorecard (2 oscillators, the hint turns to "Back"); ↑ returns; clicking the arrow goes forward again; closing and reopening starts on the certificate.

---

## 2026-12-21 — TECH STACK: the health data project removed
Requested by the user: remove everything about the health data project (Global Health Insights Dashboard) from the third slide (`content.ts`):
- **Terminal:** `python3 health_dashboard.py` → "loading data · plotting insights… / dashboard ready ✓" is replaced by **`python3 -m pip list`** → **"matplotlib · numpy · pandas ✓"**. It still lights up the Python, NumPy, pandas and matplotlib tags.
- **Paragraph:** "…I turn raw data into charts and dashboards." → "…I **explore data and turn it into charts**."
- **What I did:** "Turned raw health data into charts with pandas and matplotlib" removed (four items left).
- **Projects:** the Global Health Insights Dashboard link and its heading are removed; the column now ends with Certificates.
- Not on this slide, so left as they are: the project in the resume panel, and the (hidden) project entry on the JOURNEY chapter.

Verified in the browser: slide 3's text has no mention of health or the dashboard, and the new command types and prints.

---

## 2026-12-21 — Proof: the Python certificate, in a pop-up
Requested by the user: add his Python certificate as proof. He chose to show the **original with every detail** (a blurred version was offered first).
- **The image** (`public/certificates/python-core.jpg`, 1800 × 2486): his Ivy Institute "Result-cum-Detailed Marks Certificate", Certificate in Core Python. It was cleaned up from a phone photo:
  - **straightened:** the paper's four corners were mapped onto a flat rectangle (perspective correction), cropping away the table around it;
  - **evenly lit, like a scanner:** the paper's brightness was estimated everywhere (ignoring the ink) and divided out, removing the shadows and grey cast so the paper is evenly white;
  - **crisper:** the ink was deepened slightly, a gentle unsharp mask applied for the text, and it was upscaled 2× with bicubic sampling.
- **On the TECH STACK slide** (`content.ts`, new `Certificate` type and `certificates` on the chapter; `ChapterInfo.tsx`): a "Certificates" section under Projects in the right column, with **Certificate in Core Python ↗** and "Apr – Jun 2026 · Grade A+ · 848 / 1000" under it.
- **The pop-up** (`CertificatePanel.tsx`, new):
  - same opening, sounds and closing as the resume (built on `PopPanel`), opening on the left so the right column stays visible;
  - the terminal bursts behind it;
  - the course name, issuer and result, an "Open full size ↗" link, and the certificate filling the panel's height.
- **Resume panel:** the certificates list now reads "Certificate in Core Python, Ivy Institute (Grade A+, 848/1000)".

Verified in the browser at 1280×822:
- the link shows under Projects;
- clicking it opens the pop-up with the image loaded and the page scroll locked;
- Esc closes it and unlocks scrolling.

---

## 2026-12-21 — TECH STACK headline: "> Stack"
Requested by the user: replace "Python — C++…" with "My Stack" or ">Stack", whichever suits best. Chose **> Stack**: it reads like a terminal prompt, matches the dotted terminal right next to it, and doesn't repeat the disc word the way "My Stack" would.
- `content.ts`: `years: '> Stack'`.
- `ChapterInfo.tsx`: a headline starting with ">" draws it as an orange mono prompt, followed by a **blinking orange block cursor** after the word. Other slides' headlines are unchanged (the orange dash and dots still work).
- `index.css`: a `blink` keyframe for the cursor.

Verified in the browser: the orange ">", "Stack", and the cursor blinking.

---

## 2026-12-21 — TECH STACK: the slide's text rewritten
Requested by the user: the third slide's placeholder hackathon text is replaced with text about the tech stack (`content.ts`):
- **Headline:** **Python — C++…** (the dash and dots in orange): from the first language to the one he solves problems in, and on.
- **Role line:** Languages · data · tools
- **Summary:** "The tools I reach for, and the ones I'm still learning."
- **Paragraph:** "*Python* was my first language, the one I think in. With *NumPy*, *pandas* and *matplotlib* I turn raw data into charts and dashboards. *C++* is where I practise DSA and solve problems fast. *Git* and the terminal sit under everything I build, and next I'm learning to *build and deploy websites*." The orange highlights match the tags.
- **What I did:** turned raw health data into charts with pandas and matplotlib · practised DSA, loops and patterns in Python · solve competitive programming problems in C++ · keep my projects in Git and on GitHub · learning now: building and deploying websites.
- **Stack chips removed** from the right column, because the orbiting tags already show the stack. **Projects:** Global Health Insights Dashboard (link still `#`).
- **Timeline:** "2024" → **Today** / Tech stack.
- It deliberately leaves out the hero's numbers (Codeforces count, hackathons, SGPA).
- `ChapterInfo.tsx`: the text column is narrower on this slide (24rem instead of 29rem), so the paragraph never runs under the terminal.

Verified in the browser at 1440×810: all the text fits, and the paragraph and right column stay clear of the terminal and its tags.

---

## 2026-12-21 — Tech tags orbit the terminal
Requested by the user: the tags should rotate around the terminal instead of floating in place.
- **Two orbit rings** (`orbitChip` in `terminalShape.ts`): one above the window (y 6.95) and one low by its base (y 1.95), turning in **opposite directions** (about one lap every 40–50 s).
  - The tags take turns between the rings and are spread evenly round them.
  - The rings are ovals, wide across the window (5.3 / 5.7) and shallower front to back (2.4 / 2.7), so the tags stay between the slide's two text columns.
  - Each ring is tilted slightly (dipping at the front, rising behind), so it reads as going *round*. The gentle bob stays.
- **Tags always face the camera:** each one moves round as a whole and doesn't turn, so its name stays readable all the way round. Perspective makes the ones in front bigger.
- **Going round the back, a tag dims** to about 30%, so it never clutters the terminal's text.
- The orbit is worked out each frame in JS and passed to the shader (`uChipPos`, with each dot's build position in a new `aCenter` attribute). Hover and tap use the same live positions, so you can hover and tap a tag while it moves. Light-ups, the glow and the waves work as before.

Verified in the browser at 1440×810:
- the tags move round between screenshots;
- front tags are big and bright, back ones small and dim;
- tapping the Python tag mid-orbit (outside the window) made the ripple sound;
- `tsc` and the build pass.

---

## 2026-12-21 — TECH STACK: floating dotted tech tags around the terminal
Requested by the user: tags with their stack floating around the terminal, like the chips around the figure on the reference site, in our own dotted style.
- **Tags (`content.ts`, `tags` on the chapter):** ten tags in two sizes.
  - Big (the core): Python · C++ · Git · NumPy · pandas
  - Small: matplotlib · HTML · VS Code · GitHub · Terminal
  - MySQL was left out until it's confirmed.
- **Each tag is a small 3D chip made of dots** (`terminalShape.ts`):
  - an outline at the front and back, joined at the corners for thickness;
  - a dim face, a row of pins along the top and bottom edges, and a blinking orange status light;
  - the name in the site's mono font.
  - They float round the window's edges and corners at different depths (some in front, some behind), never over its text or the slide's text columns. Each one bobs and sways on its own rhythm and turns with the mouse along with the terminal.
- **Same effects as the rest:** dots near the cursor glow and lift on the tags too. A tap on any tag (not just the window) sends a wave with the water-drop sound. The tags gather and burst with the terminal.
- **The terminal now shows the stack being used,** so it doesn't repeat the tags:
  ```
  ~/gurjeet $ whoami                       → gurjeet · cs builder
  ~/gurjeet $ python3 health_dashboard.py  → loading data · plotting insights… / dashboard ready ✓
  ~/gurjeet $ g++ -O2 solve.cpp && ./a.out → Accepted ✓
  ~/gurjeet $ git push origin main         → main → main ✓
  ~/gurjeet $ code portfolio/
  ```
  **When a command runs, its tags light up:** they come forward and their edges and light turn orange, then fade over a couple of seconds.
  - python3 lights Python, NumPy, pandas and matplotlib;
  - g++ lights C++;
  - git push lights Git and GitHub;
  - code lights VS Code and HTML;
  - whoami lights Terminal.
  - Output lines with ✓ print in orange.
- **Fix:** the scan line no longer shows ghosts of lines that haven't been typed yet.

Verified in the browser at 1440×810:
- all ten tags are readable and placed clear of the text;
- the Python/NumPy/pandas/matplotlib tags lit orange right as the python command ran;
- tapping the Python tag and the matplotlib tag (fully outside the window) made the ripple sound, and an empty click made none;
- `tsc` and the build pass.

---

## 2026-12-21 — TECH STACK: a dotted terminal that types the stack
Requested by the user: the dotted image for slide 3, a terminal that types the stack, with the same effects as the portrait and the mountain.
- **`terminalShape.ts` (new):** builds the window from about 40,000 dots:
  - a dim screen;
  - a case with depth: front and back outlines joined at the corners, plus a back panel;
  - a title bar titled `gurjeet@nst: ~/stack` with three dots (orange, pale and faint);
  - the session text, drawn with the site's mono font on a canvas and turned into dots.
  - Every text dot knows the moment it appears, and the file works out where the block cursor is at each moment.
- **`DottedTerminal.tsx` (new):** floats behind the letters (z −2.4, leaning back a little) and turns with the cursor like the mountain.
  - **Typing:** the orange `~/gurjeet $` prompt appears, then each command types letter by letter with a solid block cursor, each letter popping forward with a flash. The output prints a moment later.
  - **The loop:** at the end the cursor blinks at a fresh prompt; after 5 s the text fades and the session types again.
  - **Scan line:** a soft one sweeps down the screen.
  - **Same effects as slides 1–2:** dots near the mouse glow, grow and push forward; a tap on the window sends a wave of light out from that spot with the same water-drop sound (`playRipple`); it gathers from dust when the slide comes in and blows apart when you leave (always mounted, like the mountain).
  - **Key ticks:** each typed key makes a soft tick (`playKeyTick` in `sound.ts`), only on the first pass each visit so it never nags. Silent if the visitor entered without sound.
- **What it types (`content.ts`, `terminal` on the chapter, `dots: 'terminal'`):**
  ```
  ~/gurjeet $ whoami
  gurjeet · cs builder · competitive programmer
  ~/gurjeet $ cat stack.txt
  languages   python · c++
  data        numpy · pandas · matplotlib
  practice    dsa · problem solving
  tools       git · cli · open source
  ~/gurjeet $ g++ -O2 solve.cpp && ./a.out
  Accepted ✓
  ~/gurjeet $ █
  ```

Verified in the browser at 1440×810:
- the terminal sits above TECH STACK, clear of both text columns;
- the commands type with the cursor and the output appears;
- key ticks play while typing (29 sounds in 3.5 s);
- hovering glows, and a tap makes a wave and the ripple sound;
- the session clears and types again;
- `tsc` and the build pass.

---

## 2026-12-21 — TECH STACK letters as tall as GURJEET and JOURNEY
Requested by the user: TECH STACK looked shorter than the other titles. Now every disc word gets the **same letter height and depth** (`MAX_HEIGHT / tallest`). A word too long to fit the disc at that size is squeezed only sideways instead of being shrunk overall (`Letters.tsx`: `geometry.scale(scale, tall, tall)`, physics half-sizes to match).
- TECH STACK's letters are full height and about 14% narrower.
- GURJEET and JOURNEY fit without squeezing, so they're unchanged.

Verified in the browser: JOURNEY and TECH STACK letters stand the same height on the disc.

---

## 2026-12-21 — Slide 3 becomes TECH STACK
Requested by the user: the third slide is about the tech stack, so its disc word changes from HACKATHON to **TECH STACK**, looking and behaving exactly like the first two slides. It uses the same dark theme, room, disc, font, white letters, drop-in, drag physics and Reset letters.
- `content.ts`: `word: 'TECH STACK'`. The timeline label is now **Tech stack** too, so the timeline and "Next: …" link match. The rest of the slide's text is still placeholder, to be edited next.
- `Letters.tsx`: a two-word title is much wider than GURJEET or JOURNEY. At the old width limit (9) it was shrunk to 74% of their letter height, and simply allowing it wider made the end letters bunch up and overlap where the curve turns away from the camera. Now:
  - `MAX_WIDTH` is 10.4, so TECH STACK is drawn at 86% of the GURJEET/JOURNEY letter height, the largest that fits the front of the disc;
  - words wider than `CURVE_WIDTH` (9) get "flat" spacing: each letter goes where it would land on screen if the word were on a straight line (`asin`), so the letters stay evenly spaced right to the ends.
  - GURJEET and JOURNEY are below that width and limited by height, so they're exactly as before.

Verified in the browser at 1440×810: TECH STACK sits evenly across the disc with no overlapping letters, and the timeline shows "Tech stack".

---

## 2026-12-21 — Journey map in real 3D
Requested by the user: more 3D on the map. Both the small card and the open map are now a 3D object built with CSS 3D transforms (`Board3D` in `JourneyMap.tsx`):
- **A thick board:** 10 thin slices stacked under the surface (about 18 px deep), with the bottom edge lit orange, so it reads as a slab and not a flat card.
- **Floating pins:** the map is split into two layers (`MapBoard layer="base" | "stops"`). The board, grid and road lie flat. The stops (dot, pulse, title, note) float above it: 22 px on the card, 38 px in the open map.
  - Each stop stands on a thin glowing orange **stem** rising from its corner of the road.
  - A soft orange **footprint** glows on the board under each pin.
  - In the open map, a new stop's stem **grows up out of the board** as it is revealed, and sinks back when you scroll back.
- **Follows the cursor:** the board leans towards the mouse (up to about ±10° each way) on a spring, and settles back when the mouse leaves. On the card, hovering also lifts it from lying flat (38°) to nearly upright (18°).
- **Light:** a white-orange sheen follows the cursor across the surface.
- **Shadow:** a blurred shadow floats 40 px below the board. It turns orange while you hover the card.
- The open map now rests at a steeper 34° so the depth is easier to see.

Verified in the browser:
- the stops layer sits about 20 px above the board on screen;
- each stem spans exactly from its road corner up to its pin;
- the hover lift, the tilt and the sheen work;
- scrolling still reveals one stop at a time;
- `tsc` and the build pass.

---

## 2026-12-21 — Journey map: tall vertical zigzag, revealed one stop per scroll
Requested by the user:
- **Right column holds only the map.** Stack and Projects are hidden on chapters that have a journey map, so the slide isn't crowded (`ChapterInfo.tsx`). The map card keeps its tilt, hover and draw-in animation.
- **The map is longer.** It is now a tall board (310 × 470) where the path zigzags **down**: left, right, left, right. Each stop's label sits on its outer side. After NST the road carries on downwards as an orange dotted line with "…".
- **The open map reveals as you scroll** (`reveal` mode in `MapBoard`):
  - at first only the starting point (Born, 2008) and a faint hint of the road ahead are shown;
  - each scroll sends the orange line down to the next stop, which then fades in, lights up and pulses, while the next stretch of road appears faintly;
  - "…" shows only once NST is reached;
  - scrolling back hides the stops again.
- The big map in the panel fills the panel's height, with the story card beside it.

Verified in the browser at 1440×810: the right column shows only the map, and the panel starts with just Born. Scrolling reveals the stops one at a time down to 08 / 08 NST, and all labels fit on the board.

---

## 2026-12-21 — JOURNEY: a tilted journey map that opens and walks stop by stop
Requested by the user: replace the "What I did" list with a small map lying tilted in 3D, with a zigzag path from 2008. Clicking it opens a panel (left side, since the slide's own column is on the right), and each scroll walks the line on to the next checkpoint.
- **Content (`content.ts`):** a new `Stop` type and `stops` on the JOURNEY chapter, replacing `did`. The eight stops are: Born (2008) · CBSE 10th (92%) · CBSE 12th (88%) · Python (certified) · JEE Main (maths 93) · NSAT (cracked) · Sonipat (left home) · NST (now · 1st year). Each has a one-line story for the panel.
- **The map (`JourneyMap.tsx`, new):**
  - an SVG board with a faint grid;
  - the path snakes left→right, down, right→left, down, with a dot at every corner;
  - the whole road shows as a faint dotted line; the walked part is a glowing orange line that grows;
  - the current stop pulses;
  - after NST the road carries on as an orange dotted line with "…".
- **The card (right column):**
  - "Journey map · Click to explore ↗", with the board lying tilted (`rotateX(38deg) rotateZ(-6deg)`);
  - its path draws itself when the slide opens;
  - on hover it sits up and glows orange.
  - Chapters without stops still show the "What I did" list.
- **The panel:**
  - opens on the left with the same opening as the resume: orange line, scan, corners, ✕/Esc/click outside, sounds;
  - the mountain blasts apart behind it, like the portrait does for the resume.
  - Inside: a big tilted map, and a story card for the current stop (01 / 08, title, note, sentence) that blurs in on each step, plus a progress bar with one segment per stop.
  - **Each scroll** (one per flick, 550 ms apart), arrow key, space or swipe moves one stop. Clicking a stop or a bar jumps to it. It starts back at Born every time it opens.
  - The page behind doesn't scroll.
- **Sound (`sound.ts`):** `playMapStep`, a soft plucked note climbing a pentatonic scale, one note higher per stop, with a little swish of the line moving; softer going back.
- **Shared panel (`PopPanel.tsx`, new):** the resume's opening/closing shell (animation, sounds, scroll lock, Esc, ✕, corners, `Rise`) moved out so the resume and the map share it. The resume looks and behaves the same. The panel background is a touch more solid (0.985) so the slide text doesn't show through.
- **Fix (`CustomCursor.tsx`):** the "DRAG" hint ring showed over a panel when a 3D letter was behind it. It now shows only when the pointer is over the 3D scene itself.

Verified in the browser:
- the card draws in;
- clicking opens the panel on the left;
- scrolling steps 01 → 08 one stop at a time, and back up returns one stop;
- arrow keys work, a note plays each step, and the page stays on slide 2;
- `tsc` and the build pass.

---

## 2026-12-21 — Fix: NSET → NSAT
Requested by the user: the entrance exam is **NSAT**, not NSET. Fixed in both places on the JOURNEY slide (`content.ts`): the orange-highlighted word in the paragraph, and "Cracked NSAT and joined NST, Sonipat" in What I did.

---

## 2026-12-21 — JOURNEY: no repeats of the hero
Requested by the user: the 2nd-place finish, 90+ Codeforces, the Python-to-C++ move and cricket/basketball were already on the first slide (or not wanted), so they shouldn't be on the second one. The slide now covers only the road *to* NST (`content.ts`):
- **Paragraph:** "Born in Ludhiana in 2008, I moved through CBSE 10th and 12th with strong scores, picked up Python before college, took on JEE, and cracked NSET to land at Newton School of Technology. Now at NST, I'm exploring everything, from competitions to building. Still low on the mountain, and still climbing." The new detail is *picked up Python before college*. Orange highlights: *Ludhiana*, *Python*, *NSET*, *still climbing*.
- **What I did:** for the same reason, dropped the hero's semester-1 wins (8 SGPA, 4 hackathons / 2nd place, 90+ Codeforces). It now reads: Grew up in Ludhiana, Punjab · Scored 92% in CBSE 10th and 88% in 12th · Learned Python before college (certified) · Took on JEE Main · Cracked NSET and joined NST, Sonipat.

Verified in the browser: four lines of paragraph, everything clear of the mountain.

---

## 2026-12-21 — JOURNEY: the rest of the placeholder text rewritten
Requested by the user: replace the remaining placeholder text on the second slide (`content.ts`).
- **Under the years:** "Ludhiana → Sonipat · CS, 1st year" (was "Self-taught beginner").
- **Summary line:** "From school in Ludhiana to first year at NST." (was "Where it all started: tutorials, broken code and a lot of curiosity."). It is kept short so it fits on one line.
- **What I did:** Scored 92% in CBSE 10th and 88% in 12th · Cracked NSET and joined NST, Sonipat · Finished semester 1 with an 8 SGPA · Entered 4 hackathons, placed 2nd in one · Solved 90+ problems on Codeforces.
- **Stack:** Python, NumPy, pandas, matplotlib, C++, Git (was HTML, CSS, JavaScript, Git).
- **Projects:** Global Health Insights Dashboard (was "First website"). The link is still `#` until the project is on GitHub.

Verified in the browser: everything fits, with the summary on one line and the right column clear of the mountain.

---

## 2026-12-21 — JOURNEY paragraph: the story so far
Requested by the user: replace the placeholder paragraph on the second slide with their journey, adding anything that fits.
- `content.ts` (`description` of the JOURNEY chapter): "Born in Ludhiana in 2008, I moved through CBSE 10th and 12th with strong scores, took on JEE, and cracked NSET to land at Newton School of Technology. Now at NST, I'm exploring everything, from competitions to building: four hackathons and a 2nd-place finish in my first semester, 90+ Codeforces problems, and a move from Python to C++. Off the screen, it's cricket and basketball. Still low on the mountain, and still climbing."
- **Added** to the user's text: the semester-1 highlights (hackathons, 2nd place, Codeforces, Python to C++), their sports, and a closing line that ties into the mountain: still low, still climbing.
- **Orange highlights** on *Ludhiana*, *NSET*, *2nd-place finish*, *90+ Codeforces* and *still climbing*. Chapter descriptions now support the same `*asterisk*` highlights as the hero (`ChapterInfo.tsx`).
- The paragraph is a touch larger on desktop (14px, was 13px), with more line spacing.

Verified in the browser: six lines, clear of the mountain.

---

## 2026-12-21 — JOURNEY years: 2008 — 2027…
Requested by the user: the second slide's years are **2008 — 2027…**, with a symbol showing the journey continues (they picked the trailing dots), and the dash in orange for contrast.
- `content.ts`: `years` is now `2008 — 2027…` (was `2022 — 2023`), and the timeline label above "Journey" is now **2008** (was 2022), to match.
- `ChapterInfo.tsx`: in any chapter's years, the **— dash** and the **… dots** are drawn in the accent orange.
- The all-dark-slides change was started and then stopped by the user before anything was edited, so the slides keep their current themes.

Verified in the browser: "2008 — 2027…" with an orange dash and orange dots, and the timeline shows 2008.

---

## 2026-12-21 — JOURNEY: no labels, glowing dots, hover and tap like the portrait; sound on arrival
Requested by the user: no labels on the route, just glowing dots (a start dot, 2–3 checkpoint dots, and a bigger, brighter dot for "I am here"). The mountain should react to hover and tap exactly like the portrait on the hero. And the slide sound should play when the site arrives after Enter, as the portrait appears.
- **Labels removed:** Start, Checkpoint, You are here and The peak are gone, together with `LANDMARKS`, `landmarkPositions` and the label code.
- **Glowing dots on the route** (`journeyShape.ts`): the old pins (stick, ring, head) are replaced by small **orange balls of dots** that gently breathe, at the start and two checkpoints (`CHECKPOINTS = [0, 2, 4]`). The **"me" dot** is bigger (1,100 dots, up to 0.22 units across) and the **brightest** thing on the map, beating, with its ring of light still spreading.
- **Hover glow** (`JourneyMountain.tsx`): dots near the cursor get brighter, bigger and lift slightly, like on the portrait. It only shows while the cursor is over the map or mountains. That is a ray march against the terrain height (`rayHitsMap` in `journeyShape.ts`), checked every third frame.
- **Tap wave and sound:** a tap on the mountain sends a bright ring of light out from that spot across the whole scene (up to 3 at once, 2.2 s each) and plays the same **water-drop sound** (`playRipple`), panned to the side you tapped. Clicks on empty space do nothing. Glow and waves are measured on screen, so they feel the same as on the portrait.
- **Arrival sound** (`App.tsx`): when the intro ends and the portrait gathers, the same **gust of air and dust** as changing slides plays (`playScrollAir`). Silent after "Enter without sound".

Verified in the browser:
- after a real Enter click, the arrival gust plays (42 sound pieces, with the audio running);
- JOURNEY shows no labels, only the start, two checkpoint dots and the bigger "me" dot;
- hovering lights up the dots under the cursor;
- a tap on the mountain makes the wave and the water-drop sound (9 tones), while a click on empty space makes neither.

---

## 2026-12-21 — JOURNEY trial reframed: "You are here", the peak not reached yet; louder tap sound
Requested by the user: drop the Ludhiana / JEE / NST / Hackathon labels, and show instead that, as a first-year student, Gurjeet is still on the way: a start, a checkpoint, where he is now, and the top of his career still ahead. Also reported: no sound when tapping the portrait on the first slide.

**JOURNEY dots** (`journeyShape.ts`, `JourneyMountain.tsx`), still a trial:
- **Route** is now one long climb with switchbacks up the main mountain, so how far along you are is how high you are. Labels: **Start** → **Checkpoint** → **You are here · 1st year** (low on the mountain) → **The peak · still climbing**.
- **Walked part** (start to "you are here"): orange dashes, with a glow that keeps walking up it into "me".
- **"Me":** a glowing orange ball of dots that breathes, with a ring of light that keeps spreading from it (new kinds 5 and 6).
- **Path still ahead:** a finer, pale-orange dotted line, with a soft shimmer that keeps running on towards the peak.
- **A trail is worn into the ground:** no terrain dots right on the route, so the path stands out from the mountain.
- **The flag** on the summit is now **white**, because it isn't reached yet.
- The personal milestones were removed from the dots. That content is still in the resume panel.

**Tap sound on the portrait** (`playRipple` in `sound.ts`): in the browser the sound did play (the audio was running and 7 tones started per tap), but it was short, high and quiet, easy to miss on laptop speakers next to the louder newer sounds. It is now fuller and louder:
- a new low **"bloop"** body under the plip (260 → 130 Hz);
- a longer drop (0.28 s, was 0.18 s), and a louder shimmer and swish;
- overall volume 0.9 (was 0.55);
- the sound starts 10 ms ahead, so no envelope starts in the past.

Verified in the browser: the four labels show, the walked route, "me" and the path ahead are visible, and the white flag shows at the peak. A real Enter click followed by a real tap on the face starts the sound, with the audio running.

---

## 2026-12-21 — TRIAL: dotted map, mountains and flag on the JOURNEY slide
Requested by the user as a trial (not final): a mix of the "map route" and "mountain and flag" ideas, as dots behind the JOURNEY letters.
- **New `src/scene/journeyShape.ts`** builds about 52,000 dots:
  - **Terrain:** a round topographic map lying on the back half of the platform, rising into four peaks. Dots crowd onto **contour lines**, like a relief map, and slopes are lit from the upper left so it reads as 3D.
  - **Route:** an orange **dashed line** that winds from the foot of the hills up to the summit. It stays at the back so the letters never hide it.
  - **Milestones:** orange pins (a stick, a ring and a head) at **Ludhiana** (10th 92%, 12th 88%), **JEE Main** (maths 93), **NST, Sonipat** (8 SGPA) and **Hackathon** (2nd place).
  - **Flag:** a pole and an orange cloth on the summit, labelled **Next peak** (C++, open source).
- **New `src/scene/JourneyMountain.tsx`** draws them with the portrait's dot style:
  - the flag **waves**, a **glow travels up the route** again and again, and the pins **breathe**;
  - the map turns slightly with the cursor;
  - it **gathers from dust** when JOURNEY comes on screen and **blows apart** when you leave.
  - **Labels** are small dark pills that follow their 3D spot and fade in once the dots have gathered. They are plain DOM elements positioned every frame, because drei's `Html` left the first label empty.
- Turned on by `dots: 'journey'` on the chapter (`content.ts`, new optional `dots` field) and placed in `Scene.tsx`.

Verified in the browser: the mountain, route, five labels and flag show on JOURNEY. Going back to the hero, the mountain blows into dust while the portrait gathers, and the labels hide.

---

## 2026-12-21 — Fix: the intro was skipped when opening the site
Reported by the user: opening http://localhost:5173 went straight to the hero, with no Enter screen and no warp through the particles.
- **Cause:** the previous fix remembered the visit for the whole tab, so *any* later load in that tab (opening the link again, reloading) counted as coming back.
- **Fix** (`src/visit.ts`): the saved visit is used only when the page was loaded by the browser's **Back or Forward** button (`PerformanceNavigationTiming.type === 'back_forward'`). Opening the site or reloading always plays the full intro. Coming back from GitHub or another link with Back still skips it and keeps the resume open.

Verified in the browser: opening shows the Enter screen. Leaving and pressing Back skips the intro with the resume still open. Opening the link again shows the Enter screen.

---

## 2026-12-21 — Slide 2 becomes JOURNEY, and scrolling sounds like air and dust
Requested by the user: the second slide's disc word is **JOURNEY**, with the same disc, letters, font and animations as the hero, and a sound when scrolling between slides, like air, dust and particles moving as the pages change.
- **Slide 2** (`content.ts`, id `first-code`): word `JOURNEY` (was HELLO WORLD), theme **dark** (was light), so it has the same dark room, grey disc and white 3D letters dropping in as the hero. The timeline and "Next" link now say **Journey**. Its left and right text are still placeholders.
- **Scroll sound** (`playScrollAir` in `src/sound/sound.ts`, played from `App.tsx` whenever the slide changes after the intro):
  1. A **gust of air**: band-filtered noise that rises when scrolling down and falls when scrolling up, travelling across the speakers (left to right going down, right to left going up).
  2. **Dust**: 40 tiny bright grains of noise scattered through the gust, each from a random side and at a random pitch, so no two scrolls sound the same.
  3. A soft low **"whump"** as the next page settles.
- Fast scrolling across several slides plays one gust, not a pile-up (280 ms gap). There is no sound on load, and none for visitors who chose "Enter without sound".

Verified in the browser: slide 2 shows JOURNEY in white on the dark disc. One gust plays per slide change, both down and up (42 sound pieces each).

---

## 2026-12-21 — Fix: coming back from a link restarted the whole intro
Reported by the user: after clicking GitHub or another link and going back, the folio started again from the Enter gate, and the resume was closed.
- **New `src/visit.ts`** remembers the visit in `sessionStorage` (for as long as the browser tab is open): whether the visitor entered with sound, and whether the resume panel was open.
- **Returning in the same tab** (Back from a link, or a reload) skips the gate, the letter drop and the warp, and goes straight into the site (`Intro.tsx`). The sound choice is restored too, so "Enter without sound" stays silent.
- **The resume stays open** if the visitor left from inside it (`App.tsx`). It replays its opening animation, but no sound plays on that first render.
- A **new tab or a new visit** still gets the full intro.
- The intro's canvas effect no longer assumes the canvas exists. This also removes an old `getContext` console error.
- `isSoundEnabled()` was added to `sound.ts` so the choice can be saved.

Verified in the browser: first visit shows the gate. After "Enter without sound", opening the resume and reloading, the site opens straight into the hero with the resume still open and no intro. After closing the resume and reloading, it stays closed, and opening it makes no sound.

---

## 2026-12-21 — Resume panel sounds: a digital notebook opening
Requested by the user: a sound like an animated page or digital notebook opening when Resume is clicked. Made with the Web Audio API in `src/sound/sound.ts` (`playPanelOpen`, `playPanelClose`, plus small helpers `sweep`, `glide` and `ping`), and timed to the panel's animation:
- **Opening (about 1.5 s):**
  1. A rising **whoosh** as the portrait blasts apart (bandpass noise, 350 Hz → 2.6 kHz).
  2. A soft **power-on tone** sliding up as the orange line stretches (180 → 880 Hz).
  3. A crisp **page snap** when the line splits open, then a brightening **page swell** as it unfolds.
  4. A three-note **"ready" chime** (E6, G#6, B6) as the content appears.
- **Closing (0.75 s):** the same sounds backwards, a falling whoosh and a tone sliding down, then a soft low **"tock"** as the panel shrinks to a dot.
- **Silent** for visitors who chose "Enter without sound". It plays only when the panel actually opens or closes (`ResumePanel.tsx`), never on the first render.

Verified in the browser by counting sound nodes: opening creates 10 and closing 3; after "Enter without sound", both create none.

---

## 2026-12-21 — Resume opens as an animated panel, not a PDF
Requested by the user: no PDF. Clicking Resume should pop up a page with an extreme animation, in front of the portrait, covering about half the site, with a close button back to the folio.
- **Removed** `public/resume.pdf` and `site.resume`. The Resume button now opens the panel (`ChapterInfo.tsx`, `App.tsx` state `resumeOpen`).
- **New `src/components/ResumePanel.tsx`.** It sits in front of the portrait, from `max(31rem, 36vw)` to the right edge (full width on small screens), so the hero text on the left stays visible.
- **The opening animation**, in order:
  1. The **dotted portrait blasts apart** (the existing explode, `burst` prop through `Scene` into `ParticleBust`'s `visible`).
  2. A dot stretches into a full-width **orange line**, which splits open vertically into the panel (clip-path keyframes) while the orange **cools to black**.
  3. **Orange corner brackets** snap in.
  4. A **scan line** sweeps down once.
  5. The close button **spins in**, the name **scrambles**, and the sections **rise out of a blur** one by one, with their divider lines drawing across.
- **Closing** (✕ button, **Esc**, or a click outside the panel): the content fades, the panel flashes orange and collapses back into a line and then a dot, and the **portrait gathers again**.
- The page behind cannot scroll while the panel is open. The panel's own content scrolls inside it.
- **Content** comes from the new `resume` object in `content.ts`, built from what the user shared: education (NST, 8 SGPA; CBSE 12th 88%, 10th 92%; JEE Main maths 93), achievements, the Global Health Insights Dashboard project, skills, certificates and interests. Edit it there.
- `Highlighted` (the *asterisk* orange highlights) moved to `HeroBits.tsx` so both the hero and the panel use it.

Verified in the browser: the panel opens over the portrait, which blasts apart; ✕, Esc and a click outside all close it; the mouse wheel doesn't scroll the page while it is open; the portrait gathers again afterwards.

---

## 2026-12-21 — Resume button (placeholder PDF)
Requested by the user: a Resume button connected to a blank PDF, to be replaced later.
- **`public/resume.pdf`:** a blank one-page A4 placeholder (titled "Gurjeet Singh - Resume"). To update it, replace this file with the real resume under the same name; no code change is needed.
- **Resume button** next to "Start the journey" (`ChapterInfo.tsx`): an outlined pill with a ↗ arrow that rolls on hover and turns orange. It opens the PDF in a new tab. The link lives in `site.resume` in `content.ts`.
- The small "or scroll down" text there was removed to make room; the "Scroll down" mouse hint at the bottom centre still shows.

Verified in the browser: the button shows next to the main button, and `/resume.pdf` is served as `application/pdf`.

---

## 2026-12-21 — Bigger name in the corner
Requested by the user: "Gurjeet Singh" in the top-left corner is now **20px bold** on desktop (16px on small screens), up from 14px semibold (`TopBar.tsx`). It still scrambles on load and on hover.

Verified in the browser (computed size 20px, weight 700).

---

## 2026-12-21 — Hero: real intro and real stats
Requested by the user (`content.ts`, `ChapterInfo.tsx`, `HeroBits.tsx`):
- **Role line bigger:** 2.15rem on desktop (was 1.85rem), 1.7rem on small screens. The text column is 29rem wide so "Competitive Programming |" still fits on one line.
- **New intro paragraph,** a little larger (16px on desktop, 15px on small screens, was 14px) with more line spacing: "CS Builder at NST focused on problem solving, clean web apps, and shipping real work. Semester 1 brought an 8 SGPA, 90+ Codeforces solves, Python-to-C++ growth, and a 2nd-place hackathon run. I'm also drawn to open source through Git and CLI workflows."
- **Orange highlights** on five key phrases: *problem solving*, *8 SGPA*, *90+ Codeforces solves*, *2nd-place hackathon*, *open source*. In `content.ts`, words wrapped in `*asterisks*` are highlighted by the new `Highlighted` component, so the highlights are easy to change.
- **Real stats** replace the placeholders: **4** Hackathons · **1** Podium · **90+** Codeforces problems. The numbers are a bit bigger (text-2xl) and no longer zero-padded. The orange "+" now shows only where a stat sets `plus: true`.

Verified in the browser: the text stays clear of the portrait and the disc.

---

## 2026-12-21 — Hero: full name and new role line
Requested by the user:
- **Top-left name** is now **"Gurjeet Singh"** (new `site.fullName` in `content.ts`), a little bigger and bolder: 13px, or 14px on wider screens, semibold, up from 11px regular (`TopBar.tsx`). It still scrambles on load and on hover.
- **Role line** is now **"CS Builder | Competitive Programming | Developer"** (`site.headline`). It is shown one part per line, so it fits the text column and keeps the line-by-line reveal. The **"|" dividers are in the accent orange** (`RevealLines` in `HeroBits.tsx`).
- To fit "Competitive Programming |" on one line, the headline is slightly smaller (1.85rem on desktop, was 2.1rem) and the text column wider (26rem, was 22rem).

Verified in the browser.

---

## 2026-12-21 — Hero: badge and portrait caption removed
Requested by the user, the first edit of the hero:
- Removed the **"Open to hackathon teams"** badge above the headline (`ChapterInfo.tsx`, and `site.status` in `content.ts`). The headline now starts at the top of the text column.
- Removed the caption on the right of the portrait, **"Fig. 01 — Gurjeet, in 60,000 dots"** with "Hover to light it up / Tap to send a ripple" (the `PortraitCaption` component, and `site.portraitCaption` in `content.ts`).

Verified in the browser: neither text appears on the hero.

---

## 2026-12-21 — Fix: "Enter without sound" was entering with sound
Reported by the user: "Enter without sound" didn't work (`src/intro/Intro.tsx`).
- **Cause:** the pulsing ring around the Enter button (`animate-ping`) grows to twice its size as it animates. It sat on top of "Enter without sound", so clicks there landed on the ring, which is part of the **Enter** button, and the visitor entered with sound.
- **Fix:** the ring is `pointer-events-none`, so it can no longer catch clicks.
- **Moved further away,** as requested: "Enter without sound" now sits 5rem below the Enter button (was 1.25rem), as a small outlined pill with a 🔇 icon.

Verified in the browser with a real mouse click: the button is the top element at its own position, the letters drop and the warp plays with zero sounds created, and the site arrives normally.

---

## 2026-12-21 — Water-drop sound when you tap the portrait
Requested by the user: a sound when tapping the bust, "the most relatable" one. Since the tap sends a ripple of light across the face, the sound is a **drop landing in still water** (new `src/sound/sound.ts`, `playRipple`), generated live with the Web Audio API:
1. **Drop:** a quick sine "plip" that rises in pitch (×2.7 in 60 ms), as a real water drop does.
2. **Shimmer:** three soft, glassy sine tones (a random one of three chords) with a gentle wobble, ringing out over about 1.9 s, as long as the light wave lasts.
3. **Spread:** a soft airy swish that gets duller as the ring travels outwards (low-pass from 4 kHz to 500 Hz).
- **Panned** to where you tap: the left side of the face sounds from the left.
- **Respects the visitor's choice:** after "Enter without sound" taps are silent. The intro now saves the choice with `setSoundEnabled()`.
- One shared AudioContext, created on the first tap (browsers allow sound inside a tap).
- Hooked into the existing tap handler in `ParticleBust.tsx`, so only taps on the portrait make the sound.

Verified in the browser by counting sound nodes: a tap on the face creates the sound, a click on empty space does not, and after "Enter without sound" a tap on the face creates none.

---

## 2026-12-20 — The portrait blinks
Requested by the user: the eyes blink through the movement of the dots, every 6 seconds (`src/scene/ParticleBust.tsx`).
- **Eye positions** were measured from `public/bust/portrait.png`: the pupils are at pixels (150, 188) and (209, 188) of the 400 px map, which is (−0.588, 3.241) and (0.106, 3.241) in bust units (`EYES`).
- **How it moves:** like a real eyelid. The bright skin dots of the upper lid slide down over each eye (`LID_DROP` 0.15, strongest at the lid's lower edge, easing off towards the brow), while the dark dots of the eye itself fade out underneath. Then everything goes back.
- **Timing** (`blinkAt`): once every 6 s (`BLINK_EVERY`), taking 0.28 s. The lids close in 0.09 s, stay shut 0.04 s and open in 0.15 s, like a natural blink.
- A first try that squeezed the eye dots onto a line was dropped: it left the eye area emptier, so the eyes looked darker instead of closed.

Verified in the browser by holding the eyes shut temporarily (skin covers both eyes, brows stay) and checking the normal open state. No console errors.

---

## 2026-12-20 — "MYVERSE!" and a Skip intro button
Requested by the user (`src/intro/Intro.tsx`):
- **Orange "!"** after VERSE: "MYVERSE!". It drops in last with its own clack, in the same accent orange as "MY".
- **Skip intro →**, bottom-right in small mono, available on the Enter screen and while the letters drop. The **Esc** key does the same. It cancels the timers, fades out any sound, and jumps straight to the arrival: the particles fade and the hero plays its entrance.

Verified in the browser: "MYVERSE!" with an orange "!" after the drop, and skipping from the Enter screen lands on the hero in about a second.

---

## 2026-12-20 — Welcome text sizes and an orange "MY"
Requested by the user (`src/intro/Intro.tsx`):
- **"WELCOME TO"** is bigger: `clamp(1rem, 2vw, 1.6rem)`, up from a fixed 13px (about 29px on a 1440px-wide screen).
- **"MYVERSE"** is smaller: `clamp(3rem, 8vw, 7rem)`, down from `clamp(3.5rem, 13vw, 11rem)` (about 115px on a 1440px-wide screen). The two lines now read as one title.
- **"MY"** is the accent orange (#ff5b1f), the same colour as the "+" in the hero stats. `DroppingLetter` got a `className` prop for this.
- The bounces are scaled to the new sizes (10px small, 20px big).

---

## 2026-12-20 — Welcome letters drop in with plastic clacks
Requested by the user: "WELCOME TO MYVERSE" drops from above, left to right, like the 3D letters, with the sound of plastic letters landing.

**New order of the intro** (`src/intro/Intro.tsx`):
1. **Gate first:** "Gurjeet · Portfolio · year", the round **Enter** button, "Enter without sound", and "Best with sound on 🎧". Browsers block sound until a click, so the click now comes before the letters fall; otherwise the clacks would be silent.
2. **Drop:** "WELCOME TO" (small, mono), then "MYVERSE" (big). Each letter falls from above the screen with a slight random tilt, lands, bounces twice and settles, left to right. Small letters are 55 ms apart and big ones 120 ms. Each drop has keyframes for fall, land, bounce, land, small bounce and land (`DROP`, `TIMES`, `IMPACTS`).
3. **Auto warp:** 0.75 s after the last letter settles, the warp and wind start on their own, with no second click. The rest is unchanged.

**Clack sound** (new `src/intro/clack.ts`), made live with the Web Audio API:
- a click of filtered noise, a hollow plastic "tock" (small letters ring higher), and a soft low thump for the big letters;
- pitch and loudness vary slightly on every hit;
- each letter gets three hits, timed exactly to its landings: full, then about a third, then a tenth for the little bounces.

`wind.ts` now uses the intro's shared AudioContext, which is closed once the wind has faded after arrival.

Verified in the browser: the gate shows, letters start 729 px above and land left to right with bounces, everything settles by about 2.7 s, then the warp starts by itself and arrives in the hero.

---

## 2026-12-20 — "Welcome to Myverse" intro with a warp through particles and wind
The site now opens with an intro (new `src/intro/Intro.tsx`):
1. **Welcome:** a dark screen with slowly drifting particles. "Welcome to" settles in with tightening letter-spacing, then **MYVERSE** rises letter by letter out of a blur, with "Gurjeet · Portfolio · year" underneath.
2. **Enter:** a round Enter button with a soft pulsing ring, plus "Enter without sound". The keyboard Enter key also works. A click is needed anyway, because browsers only allow sound after one.
3. **Warp:** on Enter, the words fly past (grow, blur, fade) and the 1,600 particles stretch into streaks (about 4% are orange accents). The trip speeds up for 1.4 s, cruises, then slows down (3.4 s in all).
4. **Arrival:** 2.3 s in, the site starts behind the fading streaks. The room appears, letters drop, the portrait gathers out of its dots, and the hero text plays its entrance.
- Visitors who prefer reduced motion skip straight to the arrival.
- The page can't scroll while the intro is up.

**Wind sound** (new `src/intro/wind.ts`): generated live with the Web Audio API, so no audio file. Looping brown noise goes through a band-pass filter whose pitch and loudness rise with the travel speed. A high hiss layer joins at full speed, and a slow wobble adds gusts. It fades out on arrival and the audio device is released.

**Wiring:** `App.tsx` has a `ready` flag, set when the intro arrives. The 3D room loads behind the intro, but the letters, portrait, top bar, chapter text and timeline only mount or start when `ready` (`Scene.tsx` got a `ready` prop), so their entrance animations play after the trip and not unseen under the overlay.

Verified in the browser: the welcome reveal, the Enter button, the warp streaks, the arrival into the hero, and no new console errors.

---

## 2026-12-20 — Hero polish, and a calmer bust
**Bust:** the sideways follow is roughly halved: `FOLLOW_YAW` went from 0.6 to 0.28 and `FOLLOW_PITCH` from 0.22 to 0.14 (`ParticleBust.tsx`).

**Hero** (`ChapterInfo.tsx`, new `HeroBits.tsx`, `TopBar.tsx`, `content.ts`):
- **Entrance animation:** each headline line slides up from behind a mask, then the intro, button and stats rise in one after another.
- **Availability badge** above the headline ("Open to hackathon teams") with a pulsing accent dot. Text lives in `site.status`.
- **Magnetic button:** "Start the journey" leans towards the cursor. Its arrow sits in a small circle and rolls down on hover.
- **Stats row** under a thin rule: Hackathons, Projects shipped and Coding since. The numbers count up when the hero appears. **They are placeholders (5, 12, 2022), so set real ones in `site.stats`.**
- **Portrait caption** on the right: "Fig. 01 — Gurjeet, in 60,000 dots" with "Hover to light it up / Tap to send a ripple", so visitors discover the interactions. Hidden on small screens.
- **Scrambling name:** "Gurjeet" in the top bar scrambles through random characters and settles, on load and on every hover.
- Reusable pieces in `HeroBits.tsx`: `ScrambleText`, `RevealLines`, `Appear`, `CountUp`, `MagneticButton`.

Verified in the browser: the entrance sequence, badge, stats count-up, caption on one line, and no console errors.

---

## 2026-12-20 — Portrait glows, ripples and follows the cursor
Requested by the user (`src/scene/ParticleBust.tsx`, `src/scene/Scene.tsx`):
- **Follows the cursor more than the platform does:** the bust now turns up to 0.6 rad left/right and 0.22 rad up/down towards the cursor (`FOLLOW_YAW`, `FOLLOW_PITCH`), while the camera's swing around the stage is halved to 0.12 rad (`ORBIT`).
- **Glow instead of a hole:** dots under the cursor no longer get pushed away. They light up, grow and lift slightly towards the viewer (`GLOW_RADIUS`).
- **Tap wave:** clicking or tapping on the portrait sends a bright ring outwards from that spot across the whole image. It travels 3.2 units/s, lasts 2.2 s and can run up to 3 waves at once. Taps outside the portrait, or on chapters where it is hidden, do nothing.
- **Brighter particles:** base brightness up and dots slightly bigger, at full opacity.
- The screen recording sent with this request could not be opened (macOS blocks its temporary folder), so this follows the written description.

Verified in the browser: the glow follows the cursor, the tap wave spreads from where you click, and there are no console errors.

---

## 2026-12-20 — Gurjeet's own dotted portrait, a clearer grid room, and a camera that orbits
**Portrait from a photo:**
- New `scripts/make-portrait.py` (needs only numpy and Pillow) turns a photo on a black background into `public/bust/portrait.png`:
  - **red** is brightness, tone-mapped so the dark turban and beard still get dots;
  - **green** is depth: a "pillow" from the outline, plus a rounded dome over the head and fine relief from light and shade;
  - **blue** is the person's outline.
- To swap the photo later, run `python3 scripts/make-portrait.py photo.jpg`.
- New `src/scene/portraitShape.ts` scatters 60,000 dots over the portrait, with more where the photo is bright. Depth pushes them forward, so the head turns as a real 3D relief.
- Deleted the generic figure (`bustShape.ts`).
- The bust now **stands on the middle of the platform behind the letters**, as in the reference, instead of floating far behind it.

**Grid room** (`Room.tsx`, `palette.ts`):
- Bigger, even squares (step 3), and every room size is a multiple of it, so walls end on whole squares.
- The room is narrower (x ±12), so the side walls are on screen.
- The back-wall frame and the four corner edges are drawn twice as strong, so it reads clearly as a box room.
- Grid lines are slightly brighter on dark chapters (opacity 0.2).

**Camera orbit** (`Scene.tsx`):
- Moving the cursor left or right swings the camera around the platform (up to ±0.24 rad); up and down raises or lowers it a little.
- The whole stage turns with the mouse: room, disc, letters and bust.
- The view is re-framed (looking at y 1.7, distance 20) so the letters no longer cover the "Scroll down" hint.

**Not done:** the screen recording sent with this request could not be opened (macOS blocks access to its temporary folder). The changes above follow the reference frames analysed earlier.

---

## 2026-12-20 — Particle bust (dotted figure)
A head-and-shoulders figure made of about 42,000 dots stands behind the platform, like a 3D scan.

**Shape** (new `src/scene/bustShape.ts`):
- The bust is built from smoothly blended simple shapes (a signed distance function): skull, jaw, brow, nose, lips, chin, eye sockets, ears, hair, neck, shoulders and chest.
- Dots are scattered on its surface once at load (about 100 ms). Each dot gets a random seed, a scatter direction, a surface normal and a light value.
- It is a **generic placeholder figure**. With Gurjeet's photo it can later be swapped for a real face (photo → depth → dots).

**Look and motion** (new `src/scene/ParticleBust.tsx`, a custom shader):
- Lit dots are bright and shaded dots are faint. Dots on the far side of the head are hidden, so the bust reads as 3D instead of a flat silhouette.
- Every dot wobbles slightly and a few sparkle, so it feels alive.
- **The head follows the cursor**, turning around the neck: you see its profile when the mouse goes to the side.
- **Dots part around the cursor** and flow back when it moves away.
- **Shown on the intro and Contact chapters.** On the others the dots blow outwards with a swirl and fade. They gather back into the bust when you return, and also on first load.
- Dark theme uses additive (glowing) dots; light theme uses dark dots.

Wired into `src/scene/Scene.tsx`. Verified in the browser: shading, head turning, the cursor parting dots in the right place, scatter and gather between chapters, Contact chapter, and no console errors.

---

## 2026-12-20 — Hint only on first hover, no drag demo
Requested by the user: no automatic drag-and-drop demo, just a hint when the cursor moves onto the letters.
- **Removed the ghost demo** from `src/scene/Letters.tsx`: the looping DRAG ring that lifted a letter on its own, plus its settings (`DEMO_*`) and timeline (`demoPose`).
- **First-hover hint only:** moving the cursor onto any letter shows the **DRAG** ring (`src/components/CustomCursor.tsx`). As soon as the visitor drags a letter once, the ring never appears again, and hovering shows the normal grab hand (grabbing while held).
- Removed the **THROW** ring that showed while holding a letter. `CursorMode` in `letterStore.ts` is now just `none | drag`.
- Verified in the browser: no demo plays when idle, the first hover shows the DRAG ring, and after one drag hovering shows the plain grab cursor with the ring hidden.

---

## 2026-12-20 — A more professional drag hint
**Why:** the old hint (a cartoon hand bobbing above a letter, with a "Drag & throw me" pill) looked like a tutorial overlay, didn't match the site's thin-line mono style, and never showed what dragging does.

**Ghost demo** (`src/scene/Letters.tsx`):
- A thin cursor ring labelled **DRAG** glides onto the second letter, presses, and **actually lifts the letter**, which then drops back with a bounce. It loops every 4.4 s, starting 1.8 s after load (`DEMO_DELAY`, `DEMO_PERIOD`, `DEMO_LIFT`, and the `demoPose()` timeline).
- The ring is attached to the letter, so it rises and falls with it.
- It pauses whenever the visitor's cursor comes near the letters (so it never fights them), and stops for good after their first real drag.
- Deleted `src/components/DragHint.tsx` (the old hand).

**Custom cursor** (new `src/components/CustomCursor.tsx`):
- Over a letter, the normal cursor is replaced by a ring that springs into place and says **DRAG**. While holding a letter it tightens into a filled ring saying **THROW**. Everywhere else the normal cursor stays.
- `mix-blend-difference` keeps it readable on dark, light, black letters and white letters.
- It is turned off on touch screens.
- `CursorRing` is shared with the ghost demo, so the demo looks exactly like the real thing.
- `letterStore.ts` gained `cursor` (`none | drag | throw`) and `setCursor()`.

**Curve fix for long words:** "HELLO WORLD" wrapped so far round the disc that its end letters turned sideways. Now `MAX_WIDTH` is 9 (was 12) and letters turn only partly to follow the curve (`FACE_FOLLOW = 0.45`), so every word faces the viewer.

Verified in the browser: the demo lifts the letter with the ring on dark and light chapters, long words read clearly, and there are no console errors.

---

## 2026-12-20 — Sound removed, calmer disc
- **Sound effects removed** at the user's request: deleted `src/scene/sound.ts`, the "Sound: on/off" toggle in the top bar, the `muted` field in `letterStore.ts`, and every sound call in `Letters.tsx` and `LetterControls.tsx`.
- **Disc no longer looks like a clock** (`src/scene/Platform.tsx`): removed the 120 rim tick marks and the dashed ring. It now has two subtle **dotted rings** (90 and 150 small dots), like the reference.
- **Slower spin:** 0.22 → 0.08 rad/s (about one turn every 80 s). The drifting dots keep the slow rotation visible without drawing attention.
- Verified in the browser: no console errors, and the dotted rings drift slowly.

---

## 2026-12-20 — Letters: feel, sound, hint, reset, glossy look; spinning disc
Requested after a review session on the live site.

**Letters** (`src/scene/Letters.tsx`, rewritten around four modes: `dropping → resting → physics → returning`):
- **Bigger:** max height 1.7 → 1.85, max length along the curve 12, gap 0.24.
- **Cursor proximity:** standing letters lift (up to 0.3) and lean slightly towards the cursor when it comes close (`HOVER_RADIUS`, `HOVER_LIFT`, `HOVER_TILT`). This only moves the look, not the physics.
- **Calmer drag and throw:** pull strength 14 → 9 (`DRAG_PULL`), max speed 30 → 18 (`MAX_DRAG_SPEED`), and more spin damping while held, so letters are easier to place and stack on top of each other.
- **Falling off the disc:** past the disc's edge a letter can now be dragged and dropped down (before, it was held at disc height everywhere).
- **Gliding home instead of dropping from above:** a letter that falls off, and every moved letter when Reset is pressed, freezes and **glides back to its spot in a small arc**, turning upright on the way (`RETURN_DURATION`, `RETURN_ARC`).
- **More 3D look:** rounder bevel (thickness 0.05, size 0.032, 4 segments) and a glossy `meshPhysicalMaterial` with clearcoat.

**New files:**
- `src/scene/letterStore.ts`: small shared state (has anyone dragged yet, how many letters are out of place, the reset signal, sound on/off) that the 3D letters and the HTML buttons both use.
- `src/scene/sound.ts`: sound effects generated with the Web Audio API, so there are no audio files: a wooden "tock" on pick-up, a "thunk" on impacts (louder for harder hits, at most one every 90 ms per letter), and a "whoosh" on reset. Sound starts after the visitor's first click, as browsers require.
- `src/components/DragHint.tsx`: a **pretend hand cursor** over the middle letter that "grabs" and pulls up on a loop, labelled "Drag & throw me". It fades in after the drop and disappears the first time anyone drags a letter.
- `src/components/LetterControls.tsx`:
  - a **"↺ Reset letters"** button (bottom right) that appears only while any letter is out of place
  - a **"Sound: on/off"** toggle, added to the top bar

**Disc** (`src/scene/Platform.tsx`):
- **Spins slowly** (0.22 rad/s, one turn every 29 s). Only its look spins; the collider is a perfect cylinder, so physics is unchanged.
- Added **120 tick marks** around the rim (every 10th one longer) and a **dashed ring**, so the spin is clearly visible.
- Darker, matte top, so it doesn't reflect the new lighting.

**Lighting** (`src/scene/Scene.tsx`): a rim light from behind, plus soft studio reflections (drei `Environment` with `Lightformer`s, built inside the scene with nothing downloaded) for the glossy letters.

Verified in the browser at 1440×810: the hint shows and then hides after the first drag, the reset button appears, glides letters home and hides, a letter dragged off the edge falls and glides back, the disc spins, and there are no console errors.

---

## 2026-12-20 — Bigger disc, letters curve along its front edge
Matched against a screenshot of the reference:
- `src/scene/palette.ts`: platform radius **4.6 → 6.6** and slightly thinner (0.5), and the room is a bit bigger to fit it.
- `src/scene/Letters.tsx`: letters no longer stand in a straight row. They sit on a **curve that follows the disc's front edge** (`TEXT_RADIUS`), each turned to face outwards. Grabbing, the frozen drop and respawning all keep the curved position and angle. Letter height is now 1.7 and the gap 0.16.
- `src/scene/Scene.tsx`: camera moved back and lower (`[0, 5.2, 18]`, looking at y = 1.5), so the disc spans about 65% of the screen width with room above it for the bust later. The shadow area is bigger to cover the larger disc.
- `src/components/ChapterInfo.tsx`: added the **"Scroll down" mouse icon** (with an animated wheel dot) centred above the timeline on the intro, like the reference.
- Verified in the browser at 1440×810.

---

## 2026-12-20 — Fix: letters now land and stand still
**Problem:** the letters dropped with real physics, so after landing they kept wobbling or tipping over before anyone touched them.

**Fix** (`src/scene/Letters.tsx`):
- Letters now start **frozen** (a kinematic body in Rapier). They follow a scripted drop with a bouncy landing (`easeOutBounce`, 0.9 s, 0.09 s apart from one letter to the next), then stand **perfectly still** in a straight row.
- A letter switches to real physics only when:
  - someone **grabs** it, or
  - a thrown letter **crashes into** it (`onCollisionEnter`), so knocking letters over still works.
- A letter that falls off the platform freezes again and drops back into its spot with the same bounce.
- New settings at the top of the file: `DROP_HEIGHT`, `DROP_DURATION`, `STAGGER`.
- Verified in the browser: the letters land and stay still, a grabbed letter can be thrown, and the letters it hits fall over while untouched letters keep standing.

---

## 2026-12-20 — Steps 3 + 4: 3D stage and throwable letters
- **Name:** set to **Gurjeet** in `src/content.ts` (top bar and intro word) and in the page title.
- **3D font:** added `scripts/make-typeface.mjs`, which converts a font file into the JSON format Three.js needs for 3D text. Used it to make `public/fonts/anton.typeface.json` from **Anton**, a bold poster font (free, OFL licence). Dev dependencies added: `opentype.js`, `@fontsource/anton`.
- **New folder `src/scene/`** (replaces `src/components/Scene.tsx`):
  - `palette.ts`: 3D colours per theme, plus the room and platform sizes.
  - `Room.tsx`: the wireframe grid room (floor, ceiling and three walls), like the reference.
  - `Platform.tsx`: the round pedestal with thin rings on top, plus invisible room walls and a floor so thrown letters stay inside.
  - `Letters.tsx`: the chapter's word as separate 3D letters with **Rapier physics**:
    - letters drop in one by one when a chapter opens
    - **grab any letter with the mouse, drag it, let go to throw it**; letters tumble and knock each other over
    - letters that fall off the platform drop back into their spot
    - a grab/grabbing cursor on hover
  - `Scene.tsx`: canvas with soft shadows, two lights, and a camera that drifts slightly with the mouse and pulls back on narrow (phone) screens so the word fits.
- Each chapter shows its own word (`word` in `content.ts`), and the colours switch with the dark/light theme.
- Verified in the browser at 1280×800 and at a narrow width: letters render, drop in, can be thrown, and land with shadows, with no console errors.

---

## 2026-12-20 — Step 2: Layout, content and chapter scrolling
- **Fonts:** installed Inter Tight (text) and JetBrains Mono (labels) through `@fontsource-variable`, and loaded them in `src/main.tsx`.
- **Themes:** `src/index.css` now defines dark and light colour sets (`--bg`, `--fg`, `--muted`, `--line`) plus the orange accent `#ff5b1f`. The active chapter sets `data-theme` on `<html>`, and colours fade between themes.
- **Content:** added `src/content.ts`, the one file holding all site text: name, headline, links, email, and 6 chapters (Intro, First code, Hackathon, Side project, Now, Contact). Everything is a **placeholder** to be replaced with real details.
- **Scrolling:** added `src/hooks/useChapterScroll.ts`. Each chapter is one screen tall, CSS scroll-snap stops on each one, and the hook tracks the active chapter and overall progress.
- **UI components** (in `src/components/`):
  - `TopBar.tsx`: name on the left, links on the right, in mono.
  - `ChapterInfo.tsx`: the left text column (years, role, summary, description), the right column (What I did, Stack, Projects with `case` badges) and "Next: … ↓". It animates in and out with Motion when the chapter changes. The intro and contact chapters have their own layouts.
  - `Timeline.tsx`: the bottom progress line with a moving dot and clickable chapter labels.
  - `Scene.tsx`: the 3D canvas, fixed behind the UI. It still holds the placeholder knot, now coloured to match the theme, until Step 3.
- `src/App.tsx`: puts it all together.
- `index.html`: page title is now "Your Name — Portfolio".
- Verified: the build passes, and the browser shows correct theme switching, scroll snapping, timeline navigation and the mobile-width layout, with no console errors.

---

## 2026-12-20 — Git and GitHub connected
- Initialized a git repository (branch `main`) with one commit per step so far.
- Installed the GitHub CLI and logged in as `Gurjeet-1002`.
- Created the public repo https://github.com/Gurjeet-1002/portfolio and pushed all commits.
- From now on, every step is committed and pushed to GitHub.

---

## 2026-12-20 — Step 1.5: Reference video analysed
- Studied the reference screen recording (58 frames, one every 3 s).
- Added `DESIGN_PLAN.md`: a full breakdown of the reference design (layout, 3D stage, physics letters, particle bust, tech chips, transitions, case drawer, contact) and a 10-step build plan.
- Decision: copy the style and mechanics only. All names, faces, models and text will be our own.
- No code changed.

---

## 2026-12-20 — Step 1: Tech stack chosen and project set up

### Tech stack (and why)
| Need | Tool |
|---|---|
| Framework | **React 19 + Vite 8 + TypeScript**: fast dev server, the biggest 3D/animation ecosystem, type safety |
| 3D graphics | **Three.js** via **React Three Fiber** (`@react-three/fiber`) |
| 3D helpers | **Drei** (`@react-three/drei`): controls, text, environments, shaders |
| Draggable 3D objects | **Rapier physics** (`@react-three/rapier`): objects you can grab, throw and collide |
| Glow / bloom / effects | **`@react-three/postprocessing`** |
| UI motion | **Motion** (`motion`, formerly Framer Motion): hover, drag, layout and page animations |
| Scroll motion graphics | **GSAP** + ScrollTrigger (`gsap`, `@gsap/react`) |
| Smooth scrolling | **Lenis** (`lenis`) |
| Styling / modern GUI | **Tailwind CSS v4** (`@tailwindcss/vite`): glassmorphism, gradients, blur |

### Changes
- Scaffolded a React + TypeScript project with Vite in `Portfolio/` (`package.json`, `tsconfig*.json`, `index.html`, `src/`, `public/`).
- Ran `npm install` and installed: `three @react-three/fiber @react-three/drei @react-three/rapier @react-three/postprocessing motion gsap @gsap/react lenis`.
- Installed dev dependencies: `@types/three tailwindcss @tailwindcss/vite`.
- `vite.config.ts`: added the Tailwind CSS plugin.
- `src/index.css`: replaced the Vite demo styles with a Tailwind import and a dark full-screen base.
- `src/App.tsx`: replaced the Vite demo with a temporary 3D smoke test (a rotating, draggable torus knot) to confirm the stack works.
- Deleted unused demo files: `src/App.css`, `src/assets/react.svg`, `public/icons.svg`.
- Verified: `npm run build` succeeds, and the 3D scene renders in the browser with no console errors.

---

## 2026-12-20 — Step 0: Project created
- Created the `Portfolio/` folder.
- Added `CHANGELOG.md` (this file) to track every change made to the project.
