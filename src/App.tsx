import { useEffect } from 'react'
import { ChapterInfo } from './components/ChapterInfo'
import { Scene } from './components/Scene'
import { Timeline } from './components/Timeline'
import { TopBar } from './components/TopBar'
import { chapters } from './content'
import { useChapterScroll } from './hooks/useChapterScroll'

export default function App() {
  const { index, progress, goTo } = useChapterScroll(chapters.length)
  const chapter = chapters[index]
  const next = chapters[index + 1]

  // Each chapter decides whether the page is dark or light.
  useEffect(() => {
    document.documentElement.dataset.theme = chapter.theme
  }, [chapter.theme])

  return (
    <>
      <Scene theme={chapter.theme} />

      {/* Invisible full-screen blocks that give the page its scroll height and snap points. */}
      <div aria-hidden className="pointer-events-none relative">
        {chapters.map((c) => (
          <section key={c.id} className="h-screen snap-start" />
        ))}
      </div>

      {/* Fixed UI on top of the 3D scene. */}
      <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
        <TopBar />
        <ChapterInfo chapter={chapter} next={next} onNext={() => goTo(next ? index + 1 : 0)} />
        <Timeline chapters={chapters} active={index} progress={progress} onSelect={goTo} />
      </div>
    </>
  )
}
