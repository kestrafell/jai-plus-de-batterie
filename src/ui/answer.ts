/** What a night of questions adds to the phone: whether the player is still believed, and the answers to choose from. */
import type { Episode, ExcuseId } from '../episodes/types'
import type { View } from '../game/session'
import { button, h, setText } from './dom'
import { fromMarkup } from './parts'

/** The question still open, in the words of the one who asks. Null once every answer has held. */
export function openQuestion({ ask }: Episode, { state, threads }: View): string | null {
  const [id] = state.questions
  if (!ask || !id) return null
  return threads[ask.by].find(({ question }) => question === id)?.text ?? null
}

/** Believed or doubted, in words, under the name. */
export function trustStrip(episode: Episode) {
  const { by, words } = episode.ask!
  const text = h('span', { role: 'status' })
  const faces = { trusts: fromMarkup(episode.look.portrait(by, 'calm')), doubts: fromMarkup(episode.look.portrait(by, 'doubting')) }
  const element = h('div', { class: 'trust' }, faces.trusts, faces.doubts, text)
  return {
    element,
    update({ state }: View) {
      const doubts = state.slips.length > 0
      element.classList.toggle('doubts', doubts)
      faces.trusts.toggleAttribute('hidden', doubts)
      faces.doubts.toggleAttribute('hidden', !doubts)
      const { ending } = state
      setText(text, ending ? (state.battery === 0 && ending === 'vu' ? words.dark : words.comes) : doubts ? words.doubts : words.trusts)
    },
  }
}

/** The answers that held so far, in the order given. */
export function toldList({ ask }: Episode) {
  const list = h('ul')
  const element = h('div', { class: 'told-so-far' }, h('span', {}, `${ask!.words.told} :`), ' ', list)
  return {
    element,
    update({ state, excuses }: View) {
      for (const excuse of state.answers.slice(list.children.length)) list.append(h('li', {}, excuses[excuse]))
      element.hidden = state.answers.length === 0
    },
  }
}

/** The question and its three excuses. A refused one stays there, struck out. */
export function answerPanel(episode: Episode, onAnswer: (excuse: ExcuseId) => void) {
  const { words, price, questions } = episode.ask!
  const told = toldList(episode)
  const question = h('h2', { class: 'question', tabindex: '-1' })
  const list = h('div', { class: 'excuses' })
  const prices = h('p', { class: 'prices' })
  const element = h('div', { class: 'answer' }, told.element, h('p', { class: 'date' }, words.date), question, list, prices)
  const buttons = new Map(questions.flatMap(({ excuses }) => excuses).map((excuse) => {
    const label = h('span', { class: 'label' })
    const note = h('span', { class: 'note' })
    const choice = button({ class: 'excuse' }, () => {
      if (choice.getAttribute('aria-disabled') !== 'true') onAnswer(excuse)
    }, label, ' ', note)
    return [excuse, { choice, label, note }]
  }))
  let shown = ''
  return {
    element,
    question,
    /** While `resting`, nothing can be sent: the excuses have just changed under the finger. */
    update(view: View, resting: boolean) {
      const { state, excuses, departure } = view
      told.update(view)
      const asked = openQuestion(episode, view)
      element.hidden = asked === null
      if (asked === null) return
      setText(question, asked)
      const [id] = state.questions
      const open = questions.find((candidate) => candidate.id === id)!.excuses
      if (shown !== id) {
        shown = id
        list.replaceChildren(...open.map((excuse) => buttons.get(excuse)!.choice))
      }
      for (const excuse of open) {
        const { choice, label, note } = buttons.get(excuse)!
        const refused = state.slips.includes(excuse)
        setText(label, excuses[excuse])
        setText(note, refused ? words.refused : '')
        choice.classList.toggle('refused', refused)
        choice.setAttribute('aria-disabled', String(refused || resting))
      }
      setText(prices, state.battery <= price ? words.lastPrice : words.prices(price, departure))
    },
  }
}
