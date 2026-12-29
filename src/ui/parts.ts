/**
 * Parts any drawing can use: the pen, the bubble tail, the panel, then the player and the sky,
 * which are the same every night. Everything is markup,
 * with no text from outside. Colours are the class names of style.css.
 */
export type Colour = 'paper' | 'ink' | 'sky' | 'lamp' | 'red' | 'pale' | 'ground' | 'light-skin' | 'dark-skin' | 'hair' | 'hat'

/** Must be the same as the outline of `.art` in style.css. */
const OUTLINE = 3

/** Moves a part, and may resize it. The outline keeps its weight. */
export function at(x: number, y: number, part: string, scale = 1): string {
  const resized = scale === 1 ? '' : ` scale(${scale})`
  return `<g transform="translate(${x} ${y})${resized}">${part}</g>`
}

export const turned = (x: number, y: number, degrees: number, part: string) =>
  `<g transform="translate(${x} ${y}) rotate(${degrees})">${part}</g>`

export const shape = (colour: Colour, d: string) => `<path class="${colour}" d="${d}"/>`
export const line = (d: string) => `<path d="${d}"/>`
export const disc = (colour: Colour, x: number, y: number, r: number) => `<circle class="${colour}" cx="${x}" cy="${y}" r="${r}"/>`
/** A patch of colour without an outline, such as light on the ground. */
export const patch = (colour: Colour, d: string) => `<path class="${colour} bare" d="${d}"/>`

/** A board with drawn letters. In a drawing of its own, so that the tests measure the letters against their board. */
export const sign = (board: string, letters: string) =>
  `<svg class="sign">${board}<path class="letters" data-drawn-text="" d="${letters}"/></svg>`

/** Words on a map. */
export const label = (x: number, y: number, words: string) => `<text x="${x}" y="${y}">${words}</text>`

/** A crossbar in two colours. */
export const stripes = (d: string, width: number) =>
  limb('paper', d, width) + `<path class="stripes" style="stroke-width:${width}px" d="${d}"/>`

/** An arm, a leg or a road: a thick line with an outline. Its width does not follow the scale. */
export function limb(colour: Colour, d: string, width: number): string {
  return `<path style="stroke-width:${width + 2 * OUTLINE}px" d="${d}"/>`
    + `<path class="along-${colour}" style="stroke-width:${width}px" d="${d}"/>`
}

/** What is outside the box still shows when the place given to the drawing is wider or higher. */
export function drawing(name: string, [x, y, width, height]: readonly number[], content: string, align = 'xMidYMid'): string {
  return `<svg class="art ${name}" viewBox="${x} ${y} ${width} ${height}" preserveAspectRatio="${align} meet" aria-hidden="true">${content}</svg>`
}

/** From the edge of a bubble to its speaker on the left. Mirrored by the style sheet for the player. */
export const bubbleTail = () => drawing('tail', [0, 0, 22, 22],
  '<path class="bubble-fill" d="M22 2C16 7 9 9 2 9c5 6 12 9 20 9"/>')

/** One frame of the comic, 328 wide: the width of a phone without its margins. */
export const panel = (name: string, height: number, content: string) =>
  `<div class="panel">${drawing(name, [0, 0, 328, height], content)}</div>`

/** The only way in for markup written here. */
export function fromMarkup(markup: string): Element {
  const template = document.createElement('template')
  template.innerHTML = markup
  return template.content.firstElementChild!
}

// ---------- Faces. The chin is on (0, 0) ----------

export type Mood = 'flat' | 'calm' | 'smile' | 'asleep' | 'surprised' | 'sorry' | 'laughing' | 'dozing' | 'astonished' | 'doubting' | 'blowing' | 'playing'

const OPEN_EYES = 'M-8 -22v4M8 -22v4'
const FLAT_MOUTH = 'M-5 -9h10'
const MOODS: Record<Mood, [eyes: string, mouth: string]> = {
  flat: [OPEN_EYES, FLAT_MOUTH],
  // Seen from afar, a wider mouth looks like a moustache.
  calm: [OPEN_EYES, 'M-2 -10h4'],
  smile: [OPEN_EYES, 'M-6 -11c3 5 9 5 12 0'],
  asleep: ['M-12 -20c2 3 5 3 7 0M5 -20c2 3 5 3 7 0', 'M-2 -9h5'],
  // One eye open.
  dozing: ['M-12 -20c2 3 5 3 7 0M8 -23v5', 'M-2 -9h5'],
  surprised: [OPEN_EYES, 'M-2 -9c0 -4 4 -4 4 0s-4 4 -4 0z'],
  sorry: [OPEN_EYES, 'M-6 -7c3 -5 9 -5 12 0'],
  astonished: ['M-8 -23v5M8 -23v5M-12 -30c2 -2 4 -3 7 -2M12 -30c-2 -2 -4 -3 -7 -2', 'M-5 -9c0 -8 10 -8 10 0s-10 8 -10 0z'],
  // One eyebrow up.
  doubting: [`${OPEN_EYES}M-12 -27h7M4 -30l8 -2`, 'M-5 -8l10 -2'],
  blowing: ['M-12 -20c2 3 5 3 7 0M5 -20c2 3 5 3 7 0', 'M-2 -9c0 -3 4 -3 4 0s-4 3 -4 0zM-9 -11c-2 1 -2 3 0 4M9 -11c2 1 2 3 0 4'],
  // Surprised, with a wink.
  playing: ['M-8 -23v5M5 -19c2 -4 5 -4 7 0M-12 -30c2 -2 4 -3 7 -2', 'M-4 -9c0 -6 8 -6 8 0s-8 6 -8 0z'],
  laughing: ['M-12 -18c2 -4 5 -4 7 0M5 -18c2 -4 5 -4 7 0', 'M-6 -12h12c0 9 -12 9 -12 0z'],
}

/** During the game, the flat mood is the only one: a face must never hint at who lies. */
export const features = (mood: Mood, look = 0) =>
  `<g class="features" transform="translate(${look} 0)">${MOODS[mood].map(line).join('')}</g>`

export const FACE = 'M-19 -34C-10 -36 -3 -42 0 -48C3 -42 10 -36 19 -34C19 -10 12 0 0 0S-19 -10 -19 -34z'

/** The player, in a yellow raincoat with the hood up. Yellow is also the colour of their messages. */
export const playerHead = (mood: Mood | null = 'flat', look = 0) =>
  shape('lamp', 'M-19 3C-28 -20 -21 -44 -4 -50C0 -56 8 -57 13 -54C11 -51 11 -49 12 -46C25 -38 27 -17 19 3C8 8 -8 8 -19 3z')
  + '<ellipse class="paper" cx="0" cy="-20" rx="14" ry="15"/>'
  + (mood ? at(0, -7, features(mood, look), 0.72) : line('M-5 -22v3M5 -22v3'))

export const FACE_BOX = [-34, -81, 68, 96] as const

// ---------- People. They stand on (0, 0) ----------

export interface Arm {
  /** From the shoulder. */
  path: string
  hand: [x: number, y: number]
  holds?: string
}

export interface Person {
  head: string
  coat: Colour
  skin: Colour
  arms: Arm[]
  legs?: string[]
  /** Rubber boots over the legs. */
  boots?: Colour
  /** Drawn on the coat. */
  pattern?: string
  scale?: number
}

const STANDING = ['M-8 -36L-9 -7', 'M8 -36L9 -7']
export const LEFT_SHOULDER = 'M-17 -60'
export const RIGHT_SHOULDER = 'M17 -60'

const shoe = (leg: string) => {
  const [x, y] = leg.split('L')[1].split(' ').map(Number)
  return shape('ink', `M${x - 6} ${y + 6}C${x - 6} ${y - 2} ${x + 5} ${y - 2} ${x + 7} ${y + 6}z`)
}

const boot = (leg: string, colour: Colour) => {
  const [x, y] = leg.split('L')[1].split(' ').map(Number)
  return shape(colour, `M${x - 6} ${y - 14}H${x + 6}L${x + 6} ${y - 4}C${x + 12} ${y - 3} ${x + 13} ${y + 2} ${x + 12} ${y + 6}H${x - 6}z`)
}

export function person({ head, coat, skin, arms, legs = STANDING, boots, pattern = '', scale = 1 }: Person): string {
  return legs.map((leg) => limb('paper', leg, 7 * scale) + (boots ? boot(leg, boots) : shoe(leg))).join('')
    + shape(coat, 'M-15 -70C-21 -60 -23 -46 -24 -29C-10 -25 10 -25 24 -29C23 -46 21 -60 15 -70z') + pattern
    + arms.map(({ path, hand: [x, y], holds = '' }) => limb(coat, path, 8 * scale) + holds + disc(skin, x, y, 5)).join('')
    + at(0, -66, head)
}

export const phone = (x: number, y: number, lit: boolean) =>
  shape('ink', `M${x - 7} ${y - 12}h14v22h-14z`)
  + (lit ? `<path class="paper bare screen-light" d="M${x - 4} ${y - 8}h8v14h-8z"/>` : '')

/** Switched off, in the dark. */
export const offPhone = (x: number, y: number) => `<g class="inverse">${phone(x, y, false)}</g>`

/** Without a mood, seen from too far for a mouth. */
export const player = (arms: Arm[], mood: Mood | null = 'flat', look = 0, more: Partial<Person> = {}) =>
  person({ head: playerHead(mood, look), coat: 'lamp', skin: 'paper', arms, ...more })

export const armDown = (side: 'left' | 'right'): Arm => side === 'left'
  ? { path: `${LEFT_SHOULDER}C-24 -52 -25 -46 -25 -38`, hand: [-25, -34] }
  : { path: `${RIGHT_SHOULDER}C24 -52 25 -46 25 -38`, hand: [25, -34] }
export const holdsPhone = (lit: boolean): Arm => ({ path: `${RIGHT_SHOULDER}C26 -48 30 -46 33 -52`, hand: [34, -52], holds: phone(36, -62, lit) })

/** Facing us, the phone in both hands: the player leans towards neither place. */
export const lookingAtPhone = (scale: number, boots?: Colour) => player([
  { path: `${LEFT_SHOULDER}C-24 -50 -20 -44 -11 -44`, hand: [-11, -42] },
  { path: `${RIGHT_SHOULDER}C24 -50 20 -44 11 -44`, hand: [11, -42], holds: at(0, -50, phone(0, 0, true), 1.4) },
], null, 0, { scale, boots })

// ---------- What any night may hold ----------

/** Letters for a sign, centred on (0, 0). */
export const LETTER_P = 'M-3 7V-7H1C7 -7 7 1 1 1H-3'

/** Everyone else is asleep. */
export const moon = () => disc('paper', 0, 0, 16) + line('M-9 -2c2 2 4 2 6 0M3 -2c2 2 4 2 6 0M-1 6h2')
export const cloud = () => shape('paper', 'M-24 8C-32 6 -30 -6 -20 -5C-18 -16 -2 -17 2 -8C10 -13 20 -8 18 -1C28 -2 28 8 20 8z')

export const sky = (colour: Colour = 'sky') => patch(colour, 'M-600 -600H960V400H-600z')

export const wheel = (x: number) => disc('ink', x, -13, 13) + disc('paper', x, -13, 4)

export const puddle = (x: number, y: number, scale = 1) =>
  at(x, y, shape('sky', 'M-22 0C-28 -7 -8 -6 -2 -8C12 -11 30 -6 22 0C16 6 -14 6 -22 0z'), scale)
export const snores = (x: number, y: number) => line(`M${x} ${y}h7l-7 8h7M${x + 12} ${y - 14}h9l-9 10h9`)

/** Something still bothers the player, on the way home. */
export const wondering = (x: number, y: number) =>
  at(x, y, disc('paper', -13, 37, 3.5) + disc('paper', -7, 26, 5.5)
    + sign(shape('paper', 'M-21 15C-33 13 -33 -4 -23 -6C-24 -20 -7 -25 0 -17C9 -26 25 -19 23 -7C34 -3 32 14 20 15C13 23 -13 23 -21 15z'),
      'M-7 -6C-7 -14 8 -14 7 -5C7 1 0 0 0 6M0 12v0'))
