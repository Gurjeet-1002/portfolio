/**
 * Site-wide sound settings and the sounds used after the intro.
 *
 * - The visitor's choice on the intro ("Enter" or "Enter without sound") is remembered here,
 *   so no sound ever plays for someone who said no.
 * - One shared AudioContext. Browsers (Safari above all) keep it muted unless it is started inside a
 *   click, tap or key press, and the first sounds (the portrait forming, letters dropping) play seconds
 *   after the Enter click, with no click of their own. So `unlockSound()` starts it during the Enter
 *   click, and as a fallback (e.g. a returning visitor, who skips the intro) the first click, tap or
 *   key press anywhere on the page does it too.
 */

let enabled = true
let ctx: AudioContext | null = null

export function setSoundEnabled(on: boolean) {
  enabled = on
}

export function isSoundEnabled() {
  return enabled
}

function audio() {
  if (!enabled) return null
  if (!ctx) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    ctx = new Ctx()
  }
  if (ctx.state !== 'running') void ctx.resume()
  return ctx
}

/** Call inside a click or tap (the Enter button): starts the shared audio so later sounds are heard. */
export function unlockSound() {
  const ac = audio()
  if (!ac) return
  // older Safari only counts the context as started once something has actually played
  const blip = ac.createBufferSource()
  blip.buffer = ac.createBuffer(1, 1, 22050)
  blip.connect(ac.destination)
  blip.start(0)
}

// Fallback: the first click, tap or key press anywhere starts the audio (until it is running),
// and coming back to the tab wakes it if the browser paused it.
if (typeof window !== 'undefined') {
  const onGesture = () => {
    if (!enabled) return
    unlockSound()
    if (ctx?.state === 'running') {
      for (const e of ['pointerdown', 'touchend', 'keydown'] as const) window.removeEventListener(e, onGesture, true)
    }
  }
  for (const e of ['pointerdown', 'touchend', 'keydown'] as const) window.addEventListener(e, onGesture, true)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx && ctx.state !== 'running' && enabled) void ctx.resume()
  })
}

/**
 * Tap on the portrait: a water drop landing in still water, then a soft glassy shimmer
 * that fades as the ripple of light spreads across the face (about as long as the wave lasts).
 * `pan` is -1 (left) to 1 (right), so the sound comes from where you tapped.
 */
export function playRipple(pan = 0) {
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + 0.01 // a hair ahead, so the start of every envelope is never in the past
  const vary = (v: number, amount: number) => v * (1 + (Math.random() * 2 - 1) * amount)

  const out = ac.createGain()
  out.gain.value = 0.9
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
  dropGain.gain.linearRampToValueAtTime(0.75, t + 0.004)
  dropGain.gain.exponentialRampToValueAtTime(0.001, t + 0.28)
  drop.connect(dropGain).connect(out)
  drop.start(t)
  drop.stop(t + 0.3)

  // 1b. Body: a soft low "bloop" under the plip, so it is heard on laptop and phone speakers too
  const body = ac.createOscillator()
  body.type = 'sine'
  body.frequency.setValueAtTime(vary(260, 0.06), t)
  body.frequency.exponentialRampToValueAtTime(130, t + 0.22)
  const bodyGain = ac.createGain()
  bodyGain.gain.setValueAtTime(0, t)
  bodyGain.gain.linearRampToValueAtTime(0.45, t + 0.01)
  bodyGain.gain.exponentialRampToValueAtTime(0.001, t + 0.3)
  body.connect(bodyGain).connect(out)
  body.start(t)
  body.stop(t + 0.32)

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
    g.gain.linearRampToValueAtTime(0.16 / (i + 1), start + 0.02)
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
  ng.gain.linearRampToValueAtTime(0.08, t + 0.05)
  ng.gain.exponentialRampToValueAtTime(0.0005, t + 1.5)
  noise.connect(lp).connect(ng).connect(out)
  noise.start(t)
  noise.stop(t + 1.6)
}

/* ---------- Resume panel: opening and closing a digital notebook ---------- */

/** A short burst of white noise, made once and reused. */
let noiseBuffer: AudioBuffer | null = null
function noise(ac: AudioContext) {
  if (!noiseBuffer) {
    noiseBuffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
    const d = noiseBuffer.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const src = ac.createBufferSource()
  src.buffer = noiseBuffer
  return src
}

/** Filtered noise whose filter slides from `from` to `to` Hz: a whoosh, a swish or a page swell. */
function sweep(
  ac: AudioContext,
  out: AudioNode,
  at: number,
  length: number,
  type: BiquadFilterType,
  from: number,
  to: number,
  volume: number,
  q = 1.2,
) {
  const src = noise(ac)
  const filter = ac.createBiquadFilter()
  filter.type = type
  filter.Q.value = q
  filter.frequency.setValueAtTime(from, at)
  filter.frequency.exponentialRampToValueAtTime(to, at + length)
  const g = ac.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(volume, at + length * 0.35)
  g.gain.exponentialRampToValueAtTime(0.0001, at + length)
  src.connect(filter).connect(g).connect(out)
  src.start(at, Math.random())
  src.stop(at + length + 0.05)
}

/** A tone gliding from one pitch to another, with a soft attack and release. */
function glide(
  ac: AudioContext,
  out: AudioNode,
  at: number,
  length: number,
  type: OscillatorType,
  from: number,
  to: number,
  volume: number,
) {
  const osc = ac.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(from, at)
  osc.frequency.exponentialRampToValueAtTime(to, at + length)
  const g = ac.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.04, length * 0.3))
  g.gain.exponentialRampToValueAtTime(0.0001, at + length)
  osc.connect(g).connect(out)
  osc.start(at)
  osc.stop(at + length + 0.05)
}

/** A short bell-like ping, for the "ready" chime. */
function ping(ac: AudioContext, out: AudioNode, at: number, freq: number, volume: number) {
  glide(ac, out, at, 0.5, 'sine', freq, freq, volume)
  glide(ac, out, at, 0.25, 'triangle', freq * 2, freq * 2, volume * 0.25) // a little sparkle on top
}

function panelOut(ac: AudioContext, volume: number) {
  const out = ac.createGain()
  out.gain.value = volume
  out.connect(ac.destination)
  return out
}

/**
 * Resume opens, timed to the panel's animation (ResumePanel.tsx):
 * 0.00 s  the portrait blasts apart: a rising whoosh
 * 0.15 s  the orange line stretches across: a power-on tone sliding up
 * 0.53 s  the line splits open: a crisp page snap, then the page unfolding (a brightening swell)
 * 1.00 s  the content appears: a three-note "ready" chime, like a digital notebook switching on
 */
export function playPanelOpen() {
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + 0.01
  const out = panelOut(ac, 0.5)

  sweep(ac, out, t, 0.6, 'bandpass', 350, 2600, 0.5)
  glide(ac, out, t + 0.15, 0.42, 'sine', 180, 880, 0.12)
  sweep(ac, out, t + 0.53, 0.09, 'highpass', 2500, 5000, 0.45, 0.7)
  sweep(ac, out, t + 0.55, 0.65, 'lowpass', 700, 6000, 0.18, 0.6)
  // E6, G#6, B6: a bright major arpeggio
  ping(ac, out, t + 1.0, 1318.5, 0.09)
  ping(ac, out, t + 1.08, 1661.2, 0.08)
  ping(ac, out, t + 1.16, 1975.5, 0.08)
}

/**
 * Resume closes (0.75 s): the same sounds backwards. A falling whoosh and a tone sliding down
 * as the panel folds into a line, then a soft low "tock" as it shrinks to a dot and is gone.
 */
export function playPanelClose() {
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + 0.01
  const out = panelOut(ac, 0.5)

  sweep(ac, out, t, 0.6, 'bandpass', 2600, 300, 0.45)
  glide(ac, out, t + 0.1, 0.55, 'sine', 880, 160, 0.11)
  glide(ac, out, t + 0.68, 0.12, 'sine', 320, 140, 0.25)
}

/* ---------- Scrolling between slides: air and dust ---------- */

let lastScrollSound = 0

/**
 * Moving to another slide: a gust of air sweeping across (left to right going down, right to left
 * going up), a cloud of tiny dust grains crackling and drifting with it, and a soft low "whump" as the
 * next page settles. Every play is a little different (random grains and pitch).
 * `direction`: 1 = scrolling down, -1 = scrolling up.
 */
export function playScrollAir(direction: 1 | -1 = 1) {
  const ac = audio()
  if (!ac) return
  // Fast scrolling across several slides: one gust, not a pile-up.
  const now = performance.now()
  if (now - lastScrollSound < 280) return
  lastScrollSound = now

  const t = ac.currentTime + 0.01
  const out = ac.createGain()
  out.gain.value = 0.5
  out.connect(ac.destination)

  // 1. The gust: airy band of noise that rises (down) or falls (up), travelling across the speakers.
  const gust = noise(ac)
  const band = ac.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 0.8
  const [f0, f1] = direction === 1 ? [500, 2200] : [2200, 500]
  band.frequency.setValueAtTime(f0, t)
  band.frequency.exponentialRampToValueAtTime(f1, t + 0.9)
  const soften = ac.createBiquadFilter()
  soften.type = 'lowpass'
  soften.frequency.value = 5000
  const gustGain = ac.createGain()
  gustGain.gain.setValueAtTime(0.0001, t)
  gustGain.gain.exponentialRampToValueAtTime(0.42, t + 0.3)
  gustGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1)
  const travel = ac.createStereoPanner()
  travel.pan.setValueAtTime(-0.6 * direction, t)
  travel.pan.linearRampToValueAtTime(0.6 * direction, t + 1.1)
  gust.connect(band).connect(soften).connect(gustGain).connect(travel).connect(out)
  gust.start(t, Math.random())
  gust.stop(t + 1.2)

  // 2. Dust: 40 tiny grains of bright noise scattered through the gust, each from a random side.
  for (let i = 0; i < 40; i++) {
    const at = t + 0.05 + Math.pow(Math.random(), 0.8) * 1.0
    const grain = noise(ac)
    const hp = ac.createBiquadFilter()
    hp.type = 'bandpass'
    hp.frequency.value = 3000 + Math.random() * 6000
    hp.Q.value = 4
    const g = ac.createGain()
    const peak = 0.05 + Math.random() * 0.12
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(peak, at + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.03 + Math.random() * 0.05)
    const p = ac.createStereoPanner()
    p.pan.value = Math.random() * 2 - 1
    grain.connect(hp).connect(g).connect(p).connect(out)
    grain.start(at, Math.random() * 1.5)
    grain.stop(at + 0.1)
  }

  // 3. The page settling: a soft, low "whump".
  glide(ac, out, t + 0.45, 0.35, 'sine', 120, 60, 0.22)
}

/* ---------- Journey map: one note per stop ---------- */

// A major pentatonic scale climbing up, one note per stop, so walking the path sounds like rising
const STEP_NOTES = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5]

/**
 * Reaching a stop on the journey map: a soft plucked note (higher for each later stop),
 * a little sparkle on top and a tiny swish of the line moving. Going back plays it softer.
 */
export function playMapStep(index: number, direction: 1 | -1) {
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + 0.01
  const out = panelOut(ac, direction === 1 ? 0.55 : 0.35)
  const f = STEP_NOTES[Math.max(0, Math.min(STEP_NOTES.length - 1, index))]
  sweep(ac, out, t, 0.35, 'bandpass', direction === 1 ? 900 : 2400, direction === 1 ? 2400 : 900, 0.12)
  glide(ac, out, t + 0.12, 0.7, 'triangle', f, f, 0.22)
  glide(ac, out, t + 0.12, 0.4, 'sine', f * 2, f * 2, 0.06)
}

/* ---------- Terminal: a soft key tick ---------- */

let lastTick = 0
/** One key of the dotted terminal being typed: a tiny, soft click (a short tap of filtered noise and a low knock). */
export function playKeyTick() {
  const ac = audio()
  if (!ac) return
  const now = performance.now()
  if (now - lastTick < 40) return
  lastTick = now
  const t = ac.currentTime + 0.005
  const out = panelOut(ac, 0.22 + Math.random() * 0.08)
  const src = noise(ac)
  const bp = ac.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = 2600 + Math.random() * 1400
  bp.Q.value = 1.4
  const g = ac.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.5, t + 0.003)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035)
  src.connect(bp).connect(g).connect(out)
  src.start(t, Math.random() * 1.5)
  src.stop(t + 0.05)
  glide(ac, out, t, 0.04, 'sine', 180, 120, 0.12)
}

/* ---------- Hackathon clock ---------- */

/** One of the last ten seconds on the hackathon clock: a short, clean "tock", higher as it nears zero. */
export function playClockTick(left: number) {
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + 0.005
  const out = panelOut(ac, 0.3)
  const f = 880 + (10 - Math.max(0, Math.min(10, left))) * 45
  glide(ac, out, t, 0.09, 'square', f, f * 0.98, 0.05)
  glide(ac, out, t, 0.05, 'sine', 240, 160, 0.14)
}

/** The clock hits zero and the work is in: a soft rising three-note "submitted" chime with a shimmer. */
export function playSubmit() {
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + 0.01
  const out = panelOut(ac, 0.5)
  ;[659.3, 830.6, 987.8].forEach((f, i) => {
    glide(ac, out, t + i * 0.09, 0.9 - i * 0.1, 'triangle', f, f, 0.2)
    glide(ac, out, t + i * 0.09, 0.5, 'sine', f * 2, f * 2, 0.05)
  })
  sweep(ac, out, t + 0.2, 0.9, 'bandpass', 1800, 6000, 0.08)
}
