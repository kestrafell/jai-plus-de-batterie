/** Every sound is made here and repeats a caption or a message on screen. */

let context: AudioContext | null = null

/** Browsers only allow sound after a tap, so this is called by Jouer. Nothing is left of the game before. */
export function startSound(enabled: boolean): void {
  stopSound()
  if (!enabled) return
  try {
    context = new AudioContext()
    void context.resume()
  } catch {
    context = null
  }
}

/** Cuts what is playing, and what was about to. */
export function stopSound(): void {
  const former = context
  context = null
  former?.close().catch(() => {})
}

export function playVibration(): void {
  for (const offset of [0, 0.22]) tone([145, 152], 'square', offset, 0.14, 0.05)
}

type Play = (delay: number) => void
const SECONDS_PER_SOUND = 0.8

/** The sound of each thing a caption names, in the order it names them. Voices stay in writing. */
const CAPTION_SOUNDS: [RegExp, Play][] = [
  [/tissu/, (delay) => { for (const offset of [0, 0.35]) noise(delay + offset, 0.3, 2400, 0.05) }],
  [/portière/, (delay) => { noise(delay, 0.12, 180, 0.4); tone([70], 'sine', delay, 0.16, 0.2) }],
  [/porte\b/, (delay) => { for (const [i, pitch] of [310, 350, 330, 390].entries()) tone([pitch], 'sawtooth', delay + i * 0.13, 0.12, 0.02) }],
  [/musique/, (delay) => { for (const [i, pitch] of [262, 330, 392, 330].entries()) tone([pitch], 'triangle', delay + i * 0.18, 0.16, 0.08) }],
  [/enceintes/, (delay) => { for (const offset of [0, 0.25, 0.5]) tone([62], 'sine', delay + offset, 0.16, 0.25) }],
  [/pas\b/, (delay) => { for (const offset of [0, 0.35]) for (const [echo, volume] of [[0, 0.3], [0.12, 0.1]]) noise(delay + offset + echo, 0.05, 700, volume) }],
  [/sèche-mains/, (delay) => noise(delay, 1.2, 1500, 0.12)],
  [/moteur/, (delay) => { for (const [i, pitch] of [58, 54, 46, 36].entries()) tone([pitch], 'sawtooth', delay + i * 0.17, 0.16, 0.09) }],
  [/guitares/, (delay) => { for (const [i, pitch] of [110, 147, 165].entries()) tone([pitch, pitch * 1.5], 'sawtooth', delay + i * 0.22, 0.2, 0.03) }],
  [/foule/, (delay) => { for (const [i, pitch] of [220, 247, 220].entries()) tone([pitch, pitch * 1.26, pitch * 1.51], 'triangle', delay + i * 0.25, 0.24, 0.04) }],
]

/** The sounds a caption describes, such as « [portière, musique, puis une voix de radio] ». */
export const soundsOf = (caption: string): Play[] =>
  caption.split(',').flatMap((part) => CAPTION_SOUNDS.find(([words]) => words.test(part))?.[1] ?? [])

/** Plays the sounds of these captions one after the other. */
export function playCaptions(captions: string[]): void {
  captions.flatMap(soundsOf).forEach((play, i) => play(i * SECONDS_PER_SOUND))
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

function noise(delay: number, length: number, frequency: number, volume: number): void {
  if (!context) return
  const start = context.currentTime + delay
  const buffer = new AudioBuffer({ length: Math.ceil(length * context.sampleRate), sampleRate: context.sampleRate })
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const source = new AudioBufferSourceNode(context, { buffer })
  source
    .connect(new BiquadFilterNode(context, { type: 'bandpass', frequency, Q: 0.7 }))
    .connect(envelope(context, start, length, volume))
  source.start(start)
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
