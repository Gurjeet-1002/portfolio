import { useEffect, useState } from 'react'

/** Only shown when the link ends in ?fps (e.g. https://gurjeetsingh-dev.vercel.app/?fps) */
export const showFps = new URLSearchParams(window.location.search).has('fps')

/** What the 3D scene reports about itself: quality mode, pixel ratio and the graphics chip */
export const renderInfo = { quality: 'high', dpr: 1, gpu: '' }

/**
 * A small speed meter for testing on other laptops: frames per second (and the slowest frame),
 * whether the 3D is in full or lite quality, its pixel ratio and which graphics chip it runs on.
 * Visitors never see it; it only appears with ?fps on the link.
 */
export function FpsMeter() {
  const [stats, setStats] = useState({ fps: 0, worst: 0 })
  useEffect(() => {
    let frames = 0
    let worst = 0
    let last = performance.now()
    let start = last
    let raf = 0
    const tick = (now: number) => {
      frames++
      worst = Math.max(worst, now - last)
      last = now
      if (now - start >= 500) {
        setStats({ fps: Math.round((frames * 1000) / (now - start)), worst: Math.round(worst) })
        frames = 0
        worst = 0
        start = now
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  // green when smooth, orange when okay, red when choppy
  const color = stats.fps >= 50 ? '#4cc46a' : stats.fps >= 30 ? '#ff9a3d' : '#ff4d4d'
  return (
    <div className="pointer-events-none fixed top-16 right-4 z-[60] rounded-md border border-white/15 bg-black/80 px-3 py-2 font-mono text-[11px] leading-relaxed text-white/80 backdrop-blur-sm md:right-6">
      <p>
        <span className="text-lg font-semibold tabular-nums" style={{ color }}>
          {stats.fps}
        </span>{' '}
        fps <span className="text-white/45">· slowest frame {stats.worst} ms</span>
      </p>
      <p>
        {renderInfo.quality === 'lite' ? <span className="text-[#ff9a3d]">lite mode</span> : 'high quality'}
        <span className="text-white/45"> · pixels ×{renderInfo.dpr}</span>
      </p>
      {renderInfo.gpu && <p className="max-w-[16rem] truncate text-white/45" title={renderInfo.gpu}>{renderInfo.gpu}</p>}
    </div>
  )
}
