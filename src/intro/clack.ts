/**
 * The sound of a hard plastic letter landing on a table, made live with the Web Audio API.
 *
 * Three layers, all very short:
 * - a click of filtered noise (the hard edge hitting the surface),
 * - a hollow "tock" tone (the plastic body ringing for a moment; small letters ring higher),
 * - a soft low thump (only for the big letters).
 * Each hit gets slightly different pitch and loudness, so a row of letters never sounds repetitive.
 */
export function createClacker(ctx: AudioContext) {
  const out = ctx.createGain()
  out.gain.value = 0.7
  out.connect(ctx.destination)

  // A short burst of white noise, reused for every click.
  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.08), ctx.sampleRate)
  const d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1

  const vary = (v: number, amount: number) => v * (1 + (Math.random() * 2 - 1) * amount)

  /** Schedule a hit `delay` seconds from now. strength 0–1 (later bounces are softer). */
  return function clack(delay: number, strength: number, size: 'big' | 'small') {
    const t = ctx.currentTime + Math.max(0, delay)
    const s = Math.max(0, Math.min(1, strength))
    const big = size === 'big'

    // Click
    const src = ctx.createBufferSource()
    src.buffer = noise
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = vary(big ? 2200 : 3400, 0.15)
    band.Q.value = 1.4
    const clickGain = ctx.createGain()
    clickGain.gain.setValueAtTime(0, t)
    clickGain.gain.linearRampToValueAtTime(0.9 * s, t + 0.002)
    clickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.05)
    src.connect(band).connect(clickGain).connect(out)
    src.start(t)
    src.stop(t + 0.08)

    // Tock: hollow plastic ring, pitch dips a little as it fades
    const tone = ctx.createOscillator()
    tone.type = 'triangle'
    const f = vary(big ? 520 : 1050, 0.12)
    tone.frequency.setValueAtTime(f, t)
    tone.frequency.exponentialRampToValueAtTime(f * 0.82, t + 0.09)
    const toneGain = ctx.createGain()
    toneGain.gain.setValueAtTime(0, t)
    toneGain.gain.linearRampToValueAtTime((big ? 0.35 : 0.18) * s, t + 0.002)
    toneGain.gain.exponentialRampToValueAtTime(0.001, t + (big ? 0.11 : 0.07))
    tone.connect(toneGain).connect(out)
    tone.start(t)
    tone.stop(t + 0.14)

    // Thump (big letters only)
    if (big) {
      const thump = ctx.createOscillator()
      thump.type = 'sine'
      thump.frequency.setValueAtTime(vary(140, 0.1), t)
      thump.frequency.exponentialRampToValueAtTime(70, t + 0.08)
      const thumpGain = ctx.createGain()
      thumpGain.gain.setValueAtTime(0, t)
      thumpGain.gain.linearRampToValueAtTime(0.45 * s, t + 0.003)
      thumpGain.gain.exponentialRampToValueAtTime(0.001, t + 0.1)
      thump.connect(thumpGain).connect(out)
      thump.start(t)
      thump.stop(t + 0.12)
    }
  }
}

export type Clacker = ReturnType<typeof createClacker>
