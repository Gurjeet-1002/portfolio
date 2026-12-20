/**
 * Rushing-wind sound, made live in the browser (no audio file).
 *
 * Noise is passed through a band-pass filter whose pitch and loudness follow the travel speed:
 * slow = a low, soft breeze; fast = a bright, loud rush. A slow wobble adds gusts.
 * Browsers only allow sound after the visitor clicks, so this must be started from a click.
 */
export interface Wind {
  /** 0 = still, 1 = full warp speed */
  setSpeed: (speed: number) => void
  /** Fade out over `seconds`, then release the audio device. */
  stop: (seconds?: number) => void
}

export function createWind(): Wind | null {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  const ctx = new Ctx()

  // Two seconds of "brown" noise (smoother and deeper than white noise), looped.
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
    data[i] = last * 3.5
  }
  const noise = ctx.createBufferSource()
  noise.buffer = buffer
  noise.loop = true

  // Main body of the wind
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 0.9
  band.frequency.value = 250

  // A thin, airy whistle on top that only shows up at speed
  const hiss = ctx.createBiquadFilter()
  hiss.type = 'highpass'
  hiss.frequency.value = 2200
  const hissGain = ctx.createGain()
  hissGain.gain.value = 0

  const gain = ctx.createGain()
  gain.gain.value = 0

  // Gusts: a slow wobble on the loudness
  const gust = ctx.createOscillator()
  gust.frequency.value = 0.35
  const gustDepth = ctx.createGain()
  gustDepth.gain.value = 0.12
  gust.connect(gustDepth).connect(gain.gain)

  const master = ctx.createGain()
  master.gain.value = 0.9

  noise.connect(band).connect(gain).connect(master)
  noise.connect(hiss).connect(hissGain).connect(master)
  master.connect(ctx.destination)
  noise.start()
  gust.start()

  let stopped = false
  return {
    setSpeed(speed) {
      if (stopped) return
      const s = Math.max(0, Math.min(1, speed))
      const t = ctx.currentTime
      band.frequency.setTargetAtTime(220 + s * 1300, t, 0.08)
      gain.gain.setTargetAtTime(0.12 + s * 0.75, t, 0.08)
      hissGain.gain.setTargetAtTime(s * s * 0.35, t, 0.08)
      gust.frequency.setTargetAtTime(0.35 + s * 1.2, t, 0.2)
    },
    stop(seconds = 1.2) {
      if (stopped) return
      stopped = true
      const t = ctx.currentTime
      master.gain.setTargetAtTime(0, t, seconds / 4)
      setTimeout(() => {
        noise.stop()
        gust.stop()
        void ctx.close()
      }, seconds * 1000 + 200)
    },
  }
}
