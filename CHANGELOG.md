# Portfolio — Change Log

Every change made to this project is recorded here, newest first.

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
