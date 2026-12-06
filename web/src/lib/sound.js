import { useSyncExternalStore } from 'react'

// Game sound effects, synthesized with the Web Audio API (no audio files to load).
// The audio context is created on the first sound, which always follows a click,
// so browsers' autoplay rules are satisfied.

const MUTE_KEY = 'lc-muted'
let ctx = null
let muted = readMuted()
const listeners = new Set()

function readMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === '1'
  } catch {
    return false
  }
}

function audio() {
  if (muted || typeof window === 'undefined') return null
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!ctx) ctx = new AC()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

/** One enveloped oscillator note. `at` is seconds from now; `to` glides the pitch. */
function tone(freq, { at = 0, dur = 0.12, type = 'sine', vol = 0.18, to, out } = {}) {
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + at
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(gain).connect(out || ac.destination)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

/** A short burst of filtered noise: rattles and thuds. */
function noise({ at = 0, dur = 0.08, vol = 0.12, freq = 1800, to, out } = {}) {
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + at
  const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = ac.createBufferSource()
  src.buffer = buf
  const filter = ac.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(freq, t)
  if (to) filter.frequency.exponentialRampToValueAtTime(to, t + dur)
  const gain = ac.createGain()
  gain.gain.setValueAtTime(vol, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(filter).connect(gain).connect(out || ac.destination)
  src.start(t)
}

export const sfx = {
  pick: () => tone(660, { to: 990, dur: 0.09, type: 'triangle' }),
  unpick: () => tone(520, { to: 340, dur: 0.09, type: 'triangle', vol: 0.14 }),
  lucky: () => [523, 659, 784, 880, 1047, 1319].forEach((f, i) => tone(f, { at: i * 0.05, dur: 0.08, type: 'triangle', vol: 0.12 })),
  clear: () => tone(700, { to: 180, dur: 0.22, type: 'sawtooth', vol: 0.06 }),
  click: () => tone(880, { dur: 0.05, type: 'triangle', vol: 0.08 }),
  // Coin "cha-ching" for paying a ticket.
  bet: () => {
    tone(988, { dur: 0.08, type: 'square', vol: 0.07 })
    tone(1319, { at: 0.08, dur: 0.3, type: 'square', vol: 0.07 })
  },
  // Balls rattling in the drum, between reveals.
  rattle: () => [0, 0.07, 0.15, 0.22, 0.3].forEach((at) => noise({ at, dur: 0.05, vol: 0.08, freq: 1400 + Math.random() * 1600 })),
  // One ball drops; a matching number rings brighter.
  reveal: (hit) => {
    noise({ dur: 0.06, vol: 0.15, freq: 400 })
    if (hit) {
      tone(1047, { at: 0.03, dur: 0.25, vol: 0.16 })
      tone(1568, { at: 0.03, dur: 0.25, vol: 0.08 })
    } else {
      tone(392, { at: 0.03, dur: 0.14, type: 'triangle', vol: 0.12 })
    }
  },
  // Sad trombone.
  lose: () => {
    ;[392, 370, 349].forEach((f, i) => tone(f, { at: i * 0.32, dur: 0.3, type: 'sawtooth', vol: 0.06 }))
    tone(330, { at: 0.96, dur: 0.8, to: 300, type: 'sawtooth', vol: 0.06 })
  },
  // Jackpot fanfare.
  win: () => {
    const notes = [523, 659, 784, 1047, 784, 1047, 1319]
    notes.forEach((f, i) => tone(f, { at: i * 0.12, dur: 0.18, type: 'square', vol: 0.08 }))
    tone(1568, { at: notes.length * 0.12, dur: 0.9, type: 'square', vol: 0.08 })
  },
  // "Lose faster": a fast slot-machine ticker.
  bulk: () => {
    for (let i = 0; i < 16; i++) tone(600 + Math.random() * 900, { at: i * 0.035, dur: 0.03, type: 'square', vol: 0.05 })
    tone(220, { at: 0.6, dur: 0.35, to: 140, type: 'sawtooth', vol: 0.07 })
  },
}

/**
 * The landing intro's jingle, timed to the animation in animations.css:
 * "Lotto tayo?" pops in at 0.2 s and bursts at 1.5 s, "LuckCheck!" at 1.75 s,
 * the curtain slides up at 3.1 s. Returns a function that stops it (for a skip).
 * Browsers keep audio off until the visitor's first click, so on a fresh page
 * load this may stay silent; Replay intro always plays it.
 */
export function playIntro() {
  const ac = audio()
  if (!ac) return () => {}
  // Everything goes through one gain node, so a skip can cut it all at once.
  const out = ac.createGain()
  out.connect(ac.destination)
  const o = { out }

  // Drumroll under the bouncing balls, building to the question.
  for (let i = 0; i < 12; i++) noise({ ...o, at: i * 0.016, dur: 0.03, vol: 0.05 + i * 0.006, freq: 900 })
  // "Lotto tayo?": a bouncy question riff rising at the end.
  ;[523, 659, 784, 659].forEach((f, i) => tone(f, { ...o, at: 0.2 + i * 0.13, dur: 0.12, type: 'square', vol: 0.06 }))
  tone(784, { ...o, at: 0.75, dur: 0.35, to: 1175, type: 'square', vol: 0.06 })
  // The question bursts.
  noise({ ...o, at: 1.5, dur: 0.25, vol: 0.18, freq: 3000, to: 300 })
  // "LuckCheck!": a fanfare and a bright chord.
  ;[784, 988, 1175].forEach((f, i) => tone(f, { ...o, at: 1.75 + i * 0.09, dur: 0.12, type: 'square', vol: 0.07 }))
  ;[523, 659, 784, 1047].forEach((f) => tone(f, { ...o, at: 2.05, dur: 0.9, type: 'triangle', vol: 0.09 }))
  tone(1568, { ...o, at: 2.05, dur: 0.9, type: 'sine', vol: 0.05 })
  // The curtain whooshes up.
  noise({ ...o, at: 3.1, dur: 0.6, vol: 0.12, freq: 300, to: 4000 })

  return () => {
    out.gain.setTargetAtTime(0, ac.currentTime, 0.03)
    setTimeout(() => out.disconnect(), 300)
  }
}

export function setMuted(next) {
  muted = next
  try {
    localStorage.setItem(MUTE_KEY, next ? '1' : '0')
  } catch {
    // storage blocked: the choice lasts until reload
  }
  listeners.forEach((fn) => fn())
  if (!next) sfx.click()
}

/** React hook: the current mute state, re-rendering when it changes. */
export function useMuted() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    () => muted,
    () => false,
  )
}
