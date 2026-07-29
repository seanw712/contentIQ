/**
 * Audio: spoken letters/digits via the Web Speech API, plus subtle UI tones
 * via WebAudio. Everything degrades silently — the tasks remain fully
 * playable on screen with sound off or unsupported.
 */

let ctx: AudioContext | null = null

function audioCtx(): AudioContext | null {
  try {
    if (!ctx) ctx = new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

export function speak(text: string, enabled: boolean): void {
  if (!enabled) return
  try {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.rate = 0.95
    u.pitch = 1
    u.volume = 0.9
    window.speechSynthesis.speak(u)
  } catch {
    /* silent */
  }
}

function tone(freq: number, durationMs: number, volume: number, type: OscillatorType = 'sine'): void {
  const ac = audioCtx()
  if (!ac) return
  try {
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    osc.type = type
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0, ac.currentTime)
    gain.gain.linearRampToValueAtTime(volume, ac.currentTime + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + durationMs / 1000)
    osc.connect(gain).connect(ac.destination)
    osc.start()
    osc.stop(ac.currentTime + durationMs / 1000 + 0.05)
  } catch {
    /* silent */
  }
}

export function playCorrect(enabled: boolean): void {
  if (!enabled) return
  tone(660, 140, 0.045)
  setTimeout(() => tone(880, 160, 0.04), 70)
}

export function playIncorrect(enabled: boolean): void {
  if (!enabled) return
  tone(220, 180, 0.05, 'triangle')
}

export function playTick(enabled: boolean): void {
  if (!enabled) return
  tone(520, 60, 0.025)
}

/**
 * Voice availability must be checked, not just API presence: on platforms
 * without a TTS backend (Linux Chromium sans speech-dispatcher, some
 * WebViews) the API exists but speak() is a silent no-op — exercises would
 * neither speak nor display their stimuli. Voices also load asynchronously,
 * so track the voiceschanged event.
 */
let voicesKnown = false

function refreshVoices(): void {
  try {
    voicesKnown = window.speechSynthesis.getVoices().length > 0
  } catch {
    voicesKnown = false
  }
}

try {
  if ('speechSynthesis' in window) {
    refreshVoices()
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices)
  }
} catch {
  /* non-browser environment */
}

export function speechAvailable(): boolean {
  try {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return false
    if (!voicesKnown) refreshVoices()
    return voicesKnown
  } catch {
    return false
  }
}
