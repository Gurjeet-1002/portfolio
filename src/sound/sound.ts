/**
 * Site-wide sound settings and the sounds used after the intro.
 *
 * - The visitor's choice on the intro ("Enter" or "Enter without sound") is remembered here,
 *   so no sound ever plays for someone who said no.
 * - One shared AudioContext is created the first time a sound plays. That always happens inside a
 *   click or tap, which is when browsers allow sound.
 */

let enabled = true
let ctx: AudioContext | null = null

export function setSoundEnabled(on: boolean) {
  enabled = on
}

function audio() {
  if (!enabled) return null
  if (!ctx) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    ctx = new Ctx()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/**
 * Tap on the portrait: a water drop landing in still water, then a soft glassy shimmer
 * that fades as the ripple of light spreads across the face (about as long as the wave lasts).
 * `pan` is -1 (left) to 1 (right), so the sound comes from where you tapped.
 */
export function playRipple(pan = 0) {
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime
  const vary = (v: number, amount: number) => v * (1 + (Math.random() * 2 - 1) * amount)

  const out = ac.createGain()
  out.gain.value = 0.55
  const panner = ac.createStereoPanner()
  panner.pan.value = Math.max(-1, Math.min(1, pan * 0.7))
  out.connect(panner).connect(ac.destination)

  // 1. The drop: a quick upward "plip" (a water drop's pitch rises as the bubble closes)
  const drop = ac.createOscillator()
  drop.type = 'sine'
  const f0 = vary(520, 0.08)
  drop.frequency.setValueAtTime(f0, t)
  drop.frequency.exponentialRampToValueAtTime(f0 * 2.7, t + 0.06)
  const dropGain = ac.createGain()
  dropGain.gain.setValueAtTime(0, t)
  dropGain.gain.linearRampToValueAtTime(0.7, t + 0.004)
  dropGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18)
  drop.connect(dropGain).connect(out)
  drop.start(t)
  drop.stop(t + 0.2)

  // 2. The shimmer: three soft glassy tones that ring and fade with the wave
  const chords = [
    [1046.5, 1568, 2093], // C6 G6 C7
    [1174.7, 1760, 2349.3], // D6 A6 D7
    [987.8, 1480, 1975.5], // B5 F#6 B6
  ]
  const chord = chords[Math.floor(Math.random() * chords.length)]
  chord.forEach((f, i) => {
    const osc = ac.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = f
    // a gentle wobble, like light moving on water
    const lfo = ac.createOscillator()
    lfo.frequency.value = 4 + i * 1.3
    const lfoDepth = ac.createGain()
    lfoDepth.gain.value = f * 0.004
    lfo.connect(lfoDepth).connect(osc.frequency)
    const g = ac.createGain()
    const start = t + 0.03 + i * 0.05
    g.gain.setValueAtTime(0, start)
    g.gain.linearRampToValueAtTime(0.09 / (i + 1), start + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0005, start + 1.9 - i * 0.3)
    osc.connect(g).connect(out)
    osc.start(start)
    lfo.start(start)
    osc.stop(start + 2)
    lfo.stop(start + 2)
  })

  // 3. The spread: a soft airy swish that gets duller as the ring travels outwards
  const len = Math.floor(ac.sampleRate * 1.6)
  const buf = ac.createBuffer(1, len, ac.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
  const noise = ac.createBufferSource()
  noise.buffer = buf
  const lp = ac.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(4000, t)
  lp.frequency.exponentialRampToValueAtTime(500, t + 1.4)
  const ng = ac.createGain()
  ng.gain.setValueAtTime(0, t)
  ng.gain.linearRampToValueAtTime(0.05, t + 0.05)
  ng.gain.exponentialRampToValueAtTime(0.0005, t + 1.5)
  noise.connect(lp).connect(ng).connect(out)
  noise.start(t)
  noise.stop(t + 1.6)
}
