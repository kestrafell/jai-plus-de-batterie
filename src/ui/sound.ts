/** Every sound is made here and repeats a caption or a message on screen. */

let context: AudioContext | null = null

/** Browsers only allow sound after a tap, so this is called by Jouer. */
export function startSound(enabled: boolean): void {
  try {
    if (enabled) {
      context ??= new AudioContext()
      void context.resume()
    } else {
      void context?.close()
      context = null
    }
  } catch {
    context = null
  }
}

export function playVibration(delay = 0): void {
  for (const offset of [0, 0.22]) tone([145, 152], 'square', delay + offset, 0.14, 0.05)
}

/** Which sound a caption describes. Voices and laughs stay in writing. */
const CAPTION_SOUNDS: [RegExp, (delay: number) => void][] = [
  [/klaxon/, (delay) => { for (const offset of [0, 0.3]) tone([392, 494], 'sawtooth', delay + offset, 0.16, 0.05) }],
  [/souffle|respiration/, (delay) => { for (const offset of [0, 0.7]) breath(delay + offset, 0.55) }],
  [/tonalité/, (delay) => { for (const offset of [0, 0.6]) tone([440], 'sine', delay + offset, 0.4, 0.07) }],
  [/bips/, (delay) => { for (const offset of [0, 0.2]) tone([440], 'sine', delay + offset, 0.12, 0.07) }],
  [/vibration/, playVibration],
]
const SECONDS_PER_CAPTION = 1.3

/** Plays the sounds of these captions one after the other. */
export function playCaptions(captions: string[]): void {
  let delay = 0
  for (const caption of captions) {
    const sound = CAPTION_SOUNDS.find(([words]) => words.test(caption))
    if (!sound) continue
    sound[1](delay)
    delay += SECONDS_PER_CAPTION
  }
}

function tone(frequencies: number[], type: OscillatorType, delay: number, length: number, volume: number): void {
  if (!context) return
  const start = context.currentTime + delay
  const gain = envelope(context, start, length, volume)
  for (const frequency of frequencies) {
    const oscillator = new OscillatorNode(context, { type, frequency })
    oscillator.connect(gain)
    oscillator.start(start)
    oscillator.stop(start + length)
  }
}

function breath(delay: number, length: number): void {
  if (!context) return
  const start = context.currentTime + delay
  const buffer = new AudioBuffer({ length: Math.ceil(length * context.sampleRate), sampleRate: context.sampleRate })
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const noise = new AudioBufferSourceNode(context, { buffer })
  noise
    .connect(new BiquadFilterNode(context, { type: 'bandpass', frequency: 900, Q: 0.7 }))
    .connect(envelope(context, start, length, 0.12))
  noise.start(start)
}

/** Fades in and out, which avoids clicks. */
function envelope(audio: AudioContext, start: number, length: number, volume: number): GainNode {
  const gain = new GainNode(audio, { gain: 0 })
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + length * 0.2)
  gain.gain.setValueAtTime(volume, start + length * 0.7)
  gain.gain.linearRampToValueAtTime(0, start + length)
  gain.connect(audio.destination)
  return gain
}
