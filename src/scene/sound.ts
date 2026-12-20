import { letterStore } from './letterStore'

/**
 * Sound effects made with the Web Audio API, so there are no audio files to load.
 * Browsers only allow sound after the visitor clicks, so the first grab unlocks it.
 */
let ctx: AudioContext | null = null
let noise: AudioBuffer | null = null

function audio() {
  if (letterStore.get().muted) return null
  if (!ctx) {
    ctx = new AudioContext()
    // A short burst of white noise, reused for the "thud" texture.
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** Quick wooden "tock" when a letter is picked up. */
export function playPickup() {
  const a = audio()
  if (!a) return
  const t = a.currentTime
  const osc = a.createOscillator()
  const gain = a.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(520, t)
  osc.frequency.exponentialRampToValueAtTime(260, t + 0.08)
  gain.gain.setValueAtTime(0.18, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1)
  osc.connect(gain).connect(a.destination)
  osc.start(t)
  osc.stop(t + 0.12)
}

/** Low "thunk" when a letter lands or hits something. strength goes from 0 to 1. */
export function playImpact(strength: number) {
  const a = audio()
  if (!a || !noise) return
  const t = a.currentTime
  const volume = 0.08 + strength * 0.32

  // Body of the sound: a falling low tone.
  const osc = a.createOscillator()
  const og = a.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(140 + Math.random() * 30, t)
  osc.frequency.exponentialRampToValueAtTime(55, t + 0.18)
  og.gain.setValueAtTime(volume, t)
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.22)
  osc.connect(og).connect(a.destination)
  osc.start(t)
  osc.stop(t + 0.25)

  // Texture: filtered noise for the "knock".
  const src = a.createBufferSource()
  src.buffer = noise
  const filter = a.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 900 + strength * 1200
  const ng = a.createGain()
  ng.gain.setValueAtTime(volume * 0.6, t)
  ng.gain.exponentialRampToValueAtTime(0.001, t + 0.08)
  src.connect(filter).connect(ng).connect(a.destination)
  src.start(t)
  src.stop(t + 0.1)
}

/** Soft rising "whoosh" when letters glide back after a reset. */
export function playReset() {
  const a = audio()
  if (!a || !noise) return
  const t = a.currentTime
  const src = a.createBufferSource()
  src.buffer = noise
  src.loop = true
  const filter = a.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = 2
  filter.frequency.setValueAtTime(300, t)
  filter.frequency.exponentialRampToValueAtTime(2000, t + 0.5)
  const g = a.createGain()
  g.gain.setValueAtTime(0.001, t)
  g.gain.exponentialRampToValueAtTime(0.12, t + 0.2)
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.6)
  src.connect(filter).connect(g).connect(a.destination)
  src.start(t)
  src.stop(t + 0.65)
}
