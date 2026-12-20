import { useCallback, useEffect, useState } from 'react'

/**
 * Tracks which chapter is on screen. Every chapter is one screen tall,
 * and CSS scroll-snap makes the page stop on each one.
 * Returns the active index, overall progress (0 → 1) and a goTo() helper.
 */
export function useChapterScroll(count: number) {
  const [index, setIndex] = useState(0)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const onScroll = () => {
      const h = window.innerHeight
      const max = document.documentElement.scrollHeight - h
      setIndex(Math.min(count - 1, Math.max(0, Math.round(window.scrollY / h))))
      setProgress(max > 0 ? window.scrollY / max : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [count])

  const goTo = useCallback((i: number) => {
    window.scrollTo({ top: i * window.innerHeight, behavior: 'smooth' })
  }, [])

  return { index, progress, goTo }
}
