/**
 * Parts any drawing can use: the pen, the bubble tail, the panel. Everything is markup,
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

export const shape = (colour: Colour, d: string) => `<path class="${colour}" d="${d}"/>`
export const line = (d: string) => `<path d="${d}"/>`
export const disc = (colour: Colour, x: number, y: number, r: number) => `<circle class="${colour}" cx="${x}" cy="${y}" r="${r}"/>`
/** A patch of colour without an outline, such as light on the ground. */
export const patch = (colour: Colour, d: string) => `<path class="${colour} bare" d="${d}"/>`

/** A board with drawn letters. In a drawing of its own, so that the tests measure the letters against their board. */
export const sign = (board: string, letters: string) =>
  `<svg class="sign">${board}<path class="letters" data-drawn-text="" d="${letters}"/></svg>`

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
