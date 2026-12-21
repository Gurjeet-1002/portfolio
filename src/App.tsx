import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { ChapterInfo } from './components/ChapterInfo'
import { CustomCursor } from './components/CustomCursor'
import { FpsMeter, showFps } from './components/FpsMeter'
import { ResetLetters } from './components/LetterControls'
import { Timeline } from './components/Timeline'
import { TopBar } from './components/TopBar'
import { chapters, type Certificate, type Project } from './content'
import { useChapterScroll } from './hooks/useChapterScroll'
import { Intro } from './intro/Intro'
import { ResumePanel } from './components/ResumePanel'
import { JourneyMapPanel } from './components/JourneyMap'
import { CertificatePanel } from './components/CertificatePanel'
import { ProjectPanel } from './components/ProjectPanel'
import { isSoundEnabled, playScrollAir } from './sound/sound'
import { loadVisit, saveVisit } from './visit'

/** A project's place among the projects that have a showcase, from 1 */
const projectNumber = (p: Project | null) =>
  chapters.flatMap((c) => c.projects ?? []).filter((x) => x.showcase).findIndex((x) => x === p) + 1

// The 3D (three.js, physics, glow) is a separate download: the start screen needs none of it, so it
// shows at once and the 3D loads while the visitor is on it.
const Scene = lazy(() => import('./scene/Scene').then((m) => ({ default: m.Scene })))

/** Every certificate page and project screenshot, so they can be fetched before anyone clicks */
const certImages = chapters.flatMap((c) => c.certificates ?? []).flatMap((c) => c.pages.map((p) => p.image))
const shotImages = chapters.flatMap((c) => c.projects ?? []).flatMap((p) => p.showcase?.shots.map((s) => s.image) ?? [])
const preloaded = new Map<string, HTMLImageElement>()
// Fetched and decoded ahead, and kept in memory (the Map holds on to them), so a pop-up can draw
// the picture on its very first frame instead of waiting for it to download and decode.
const preload = (urls: string[]) =>
  urls.forEach((url) => {
    if (preloaded.has(url)) return
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    img.decode().catch(() => {})
    preloaded.set(url, img)
  })

export default function App() {
  const { index, progress, goTo } = useChapterScroll(chapters.length)
  const chapter = chapters[index]
  const next = chapters[index + 1]
  // False while the "Welcome to Myverse" intro plays. The 3D room loads behind it, but the letters,
  // the portrait and the text only start their entrance once we arrive.
  const [ready, setReady] = useState(false)
  const arrive = useCallback(() => {
    setReady(true)
    saveVisit({ sound: isSoundEnabled() }) // so coming back in this tab skips the intro
    // As the portrait gathers out of the warp: the same gust of air and dust as changing slides
    playScrollAir(1)
  }, [])
  // The resume pop-up. While it is open the portrait blasts apart behind it.
  // If the visitor left from inside the resume (a link in it) and came back, it is still open.
  const [resumeOpen, setResumeOpen] = useState(() => loadVisit()?.resume ?? false)
  useEffect(() => {
    if (ready) saveVisit({ resume: resumeOpen })
  }, [ready, resumeOpen])
  const closeResume = useCallback(() => setResumeOpen(false), [])
  // The journey map pop-up (JOURNEY slide). The mountain blasts apart behind it, like the portrait does for the resume.
  const [mapOpen, setMapOpen] = useState(false)
  const closeMap = useCallback(() => setMapOpen(false), [])
  // A certificate pop-up (TECH STACK slide)
  const [cert, setCert] = useState<Certificate | null>(null)
  const closeCert = useCallback(() => setCert(null), [])
  // A project's 3D showcase pop-up (PROJECTS slide)
  const [project, setProject] = useState<Project | null>(null)
  const closeProject = useCallback(() => setProject(null), [])

  // A gust of air and dust each time the slide changes (not on load, and not before the intro ends).
  const lastIndex = useRef(index)
  useEffect(() => {
    if (index === lastIndex.current) return
    const direction = index > lastIndex.current ? 1 : -1
    lastIndex.current = index
    if (ready) playScrollAir(direction)
  }, [index, ready])

  // Pop-ups open instantly: the certificates are fetched a few seconds after arriving, while the
  // visitor reads the first slide, and a slide's own pictures as soon as it is reached.
  useEffect(() => {
    if (!ready) return
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1))
    const t = window.setTimeout(() => idle(() => preload([...certImages, ...shotImages])), 3000)
    return () => window.clearTimeout(t)
  }, [ready])
  useEffect(() => {
    preload([
      ...(chapter.certificates ?? []).flatMap((c) => c.pages.map((p) => p.image)),
      ...(chapter.projects ?? []).flatMap((p) => p.showcase?.shots.map((s) => s.image) ?? []),
    ])
  }, [chapter])

  // Each chapter decides whether the page is dark or light.
  useEffect(() => {
    document.documentElement.dataset.theme = chapter.theme
  }, [chapter.theme])

  return (
    <>
      <Suspense fallback={null}>
        <Scene chapter={chapter} ready={ready} burst={resumeOpen || mapOpen || !!cert || !!project} />
      </Suspense>

      {/* Invisible full-screen blocks that give the page its scroll height and snap points. */}
      <div aria-hidden className="pointer-events-none relative">
        {chapters.map((c) => (
          <section key={c.id} className="h-screen snap-start" />
        ))}
      </div>

      {/* Fixed UI on top of the 3D scene. */}
      <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
        {ready && (
          <>
            <TopBar />
            <ChapterInfo
              chapter={chapter}
              next={next}
              onNext={() => goTo(next ? index + 1 : 0)}
              onResume={() => setResumeOpen(true)}
              onOpenMap={() => setMapOpen(true)}
              onOpenCert={setCert}
              onOpenProject={setProject}
            />
            <ResetLetters />
            <Timeline chapters={chapters} active={index} progress={progress} onSelect={goTo} />
          </>
        )}
      </div>

      <ResumePanel open={resumeOpen} onClose={closeResume} />
      <CertificatePanel cert={cert} onClose={closeCert} />
      <ProjectPanel project={project} number={projectNumber(project)} onClose={closeProject} />
      <JourneyMapPanel open={mapOpen} onClose={closeMap} stops={chapters.find((c) => c.stops)?.stops ?? []} />
      <CustomCursor />
      {/* a speed meter for testing on other laptops: only with ?fps on the link */}
      {showFps && <FpsMeter />}
      <Intro onArrive={arrive} />
    </>
  )
}
