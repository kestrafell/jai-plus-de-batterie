import type { View } from '../game/session'

type Child = Node | string

/** French typography: no line break before ? ! : ; » % €, nor after «. */
export function typeset(text: string): string {
  return text.replace(/ ([?!:;»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
}

/** Creates an element. Text children and text attributes are typeset. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, string> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag)
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, name.startsWith('aria-') ? typeset(value) : value)
  }
  element.append(...children.map((child) => (typeof child === 'string' ? typeset(child) : child)))
  return element
}

/** Writes only on change, so that a tick neither redraws nor re-announces. */
export function setText(element: HTMLElement, text: string): void {
  const value = typeset(text)
  if (element.textContent !== value) element.textContent = value
}

export function button(attributes: Record<string, string>, onClick: () => void, ...children: Child[]): HTMLButtonElement {
  const element = h('button', { type: 'button', ...attributes }, ...children)
  element.addEventListener('click', onClick)
  return element
}

export type Offer = View['options'][number]

export type PricedOffer = Pick<Offer, 'text' | 'cost' | 'enabled' | 'reason' | 'warning'>

export interface PricedButton {
  element: HTMLButtonElement
  update(offer: PricedOffer, note?: string): void
}

/** A button with its price at the right edge and, when there is one, the reason of a refusal or a warning. */
export function pricedButton(kind: string, onPress: () => void): PricedButton {
  const label = h('span', { class: 'label' })
  const note = h('span', { class: 'note' })
  const amount = h('span', { 'aria-hidden': 'true' })
  const spoken = h('span', { class: 'sr-only' })
  const element = button(
    { class: `priced ${kind}` },
    onPress,
    h('span', { class: 'words' }, label, ' ', note),
    ' ',
    h('span', { class: 'price' }, amount, spoken),
  )
  return {
    element,
    update({ text, cost, enabled, reason, warning }, extra = '') {
      setText(label, text)
      setText(note, reason ?? warning ?? extra)
      setText(amount, cost === 0 ? '0' : `−${cost}`)
      setText(spoken, cost === 0 ? 'gratuit' : `prix ${cost}`)
      // Not the disabled attribute: it would drop the focus and hide the reason.
      element.setAttribute('aria-disabled', String(!enabled))
    },
  }
}

/** Keeps one button per offer, so that focus survives each tick. */
export function offerList(host: HTMLElement, kind: string, onAct: (key: string) => void) {
  const shown = new Map<string, PricedButton>()
  return (offers: Offer[]): void => {
    const wanted = new Set(offers.map(({ key }) => key))
    for (const [key, { element }] of shown) {
      if (wanted.has(key)) continue
      element.remove()
      shown.delete(key)
    }
    offers.forEach((offer, index) => {
      let item = shown.get(offer.key)
      if (!item) {
        item = pricedButton(kind, () => onAct(offer.key))
        shown.set(offer.key, item)
        host.insertBefore(item.element, host.children[index] ?? null)
      }
      item.update(offer)
    })
    host.hidden = offers.length === 0
  }
}

/** Marks `host` while `box` hides something below, for the arrow of the style sheet. Returns the check, for a box that gets new lines. */
export function cueMore(box: HTMLElement, host: HTMLElement): () => void {
  const show = () => host.classList.toggle('more', box.scrollHeight - box.scrollTop - box.clientHeight > 4)
  box.addEventListener('scroll', show)
  const sizes = new ResizeObserver(show)
  for (const element of [box, ...box.children]) sizes.observe(element)
  return show
}

const DOUBLE_TAP_MS = 400
const DOUBLE_TAP_PX = 24

/**
 * Drops the second tap of a double tap. The button under the finger may have
 * changed in between, and that one would be paid too.
 */
export function ignoreDoubleTaps(root: HTMLElement): void {
  let last: { target: Element; time: number; x: number; y: number } | null = null
  root.addEventListener('click', (event) => {
    const target = (event.target as Element).closest('button, summary')
    if (!target) return
    const { timeStamp: time, clientX: x, clientY: y } = event
    // A keyboard click has no position.
    const near = event.detail > 0 && last !== null && Math.hypot(x - last.x, y - last.y) < DOUBLE_TAP_PX
    if (last && time - last.time < DOUBLE_TAP_MS && (near || target === last.target)) {
      event.preventDefault()
      event.stopImmediatePropagation()
      last.time = time
      return
    }
    last = { target, time, x, y }
  }, true)
  // Holding Enter down would press again and again.
  root.addEventListener('keydown', (event) => {
    if (event.repeat && event.key === 'Enter') event.preventDefault()
  })
}
