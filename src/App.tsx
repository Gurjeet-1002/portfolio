import { useCallback, useEffect, useState } from 'react'
import { ChapterInfo } from './components/ChapterInfo'
import { CustomCursor } from './components/CustomCursor'
import { ResetLetters } from './components/LetterControls'
import { Scene } from './scene/Scene'
import { Timeline } from './components/Timeline'
import { TopBar } from './components/TopBar'
import { chapters } from './content'
import { useChapterScroll } from './hooks/useChapterScroll'
import { Intro } from './intro/Intro'

export default function App() {
  const { index, progress, goTo } = useChapterScroll(chapters.length)
  const chapter = chapters[index]
  const next = chapters[index + 1]
  // False while the "Welcome to Myverse" intro plays. The 3D room loads behind it, but the letters,
  // the portrait and the text only start their entrance once we arrive.
  const [ready, setReady] = useState(false)
  const arrive = useCallback(() => setReady(true), [])

  // Each chapter decides whether the page is dark or light.
  useEffect(() => {
    document.documentElement.dataset.theme = chapter.theme
  }, [chapter.theme])

  return (
    <>
      <Scene chapter={chapter} ready={ready} />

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
            <ChapterInfo chapter={chapter} next={next} onNext={() => goTo(next ? index + 1 : 0)} />
            <ResetLetters />
            <Timeline chapters={chapters} active={index} progress={progress} onSelect={goTo} />
          </>
        )}
      </div>

      <CustomCursor />
      <Intro onArrive={arrive} />
    </>
  )
}
