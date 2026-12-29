import type { Episode, Moment } from '../episodes/types'
import { clockTime } from '../game/clock'
import { cueMore, button, h, setText } from './dom'
import { drawing, fromMarkup, line } from './parts'
import { contactOf, type GameActions, type Screen } from './thread'

/** What the player may think of an hour, in minutes to add to it. */
const SHIFTS = [
  { minutes: -60, words: 'une heure plus\u00a0tôt' },
  { minutes: 0, words: 'telle quelle' },
  { minutes: 60, words: 'une heure plus\u00a0tard' },
]
const DAY = 24 * 60

const rings = () => drawing('rings', [0, 0, 80, 20], Array.from({ length: 4 }, (_, i) =>
  line(`M${8 + 20 * i} 17V7C${8 + 20 * i} 1 ${15 + 20 * i} 1 ${15 + 20 * i} 7V11`)).join(''))

/**
 * The hours the player heard, each as announced or moved by an hour, and the order that makes.
 * It only sorts: whatever is chosen, it says the same words. What is chosen stays until the end of the night.
 */
export function notebookScreen(episode: Episode, moments: Moment[], actions: GameActions): Screen {
  const heading = h('h1', { tabindex: '-1' }, 'Carnet')
  let known: Moment[] = []
  const lines = moments.map((moment) => hourLine(episode, moment, () => sort()))
  const list = h('ol', { class: 'order' })
  const none = h('p', { class: 'none' }, 'Aucune heure pour l\'instant. Ouvre les conversations.')
  const scroller = h('div', { class: 'scroller', role: 'region', tabindex: '0', 'aria-label': 'Les heures' },
    h('p', { class: 'notebook-rule' }, 'Le carnet range. Il ne sait pas si c\'est juste.'), ...lines.map(({ element }) => element))
  const dock = h('div', { class: 'dock', role: 'group', 'aria-label': 'Ton ordre', tabindex: '-1' },
    fromMarkup(rings()), fromMarkup(rings()), h('h2', {}, 'Ton ordre, du premier au dernier'), h('div', { role: 'status' }, none, list))
  const element = h('section', { class: 'screen notebook' },
    h('header', { class: 'top' }, button({ class: 'back' }, actions.back, 'Retour'), heading), scroller, dock)
  cueMore(scroller, element)

  /** By the minutes, not by what is written: a little after midnight comes last. */
  function sort(): void {
    const hours = lines.filter(({ moment }) => known.includes(moment))
      .map(({ moment, shift }) => ({ ...moment, minutes: moment.minutes + shift() }))
      .sort((one, other) => one.minutes - other.minutes)
    none.hidden = hours.length > 0
    list.replaceChildren(...hours.map(({ minutes, place }) =>
      h('li', {}, h('b', {}, clockTime(minutes)), ' ', h('span', {}, place))))
  }

  return {
    element,
    dock,
    reads: [],
    focus() {
      heading.focus()
    },
    update({ state }) {
      const heard = moments.filter(({ phrase }) => state.heard.includes(phrase))
      if (heard.length === known.length) return
      known = heard
      for (const line of lines) line.update(known.includes(line.moment))
      sort()
    },
  }
}

/** Someone's hour and the three ways to take it. */
function hourLine(episode: Episode, moment: Moment, onChange: () => void) {
  const { who, place, minutes } = moment
  const { name } = contactOf(episode, who)
  const told = h('span', { class: 'told' })
  const radios = SHIFTS.map(({ minutes: shift, words }) => {
    const input = h('input', { type: 'radio', name: `heure-${who}`, value: String(shift) })
    input.checked = shift === 0
    return { input, element: h('label', { class: 'choice' }, input, h('span', {}, words)) }
  })
  const choices = h('div', { class: 'shifts' }, ...radios.map(({ element }) => element))
  choices.addEventListener('change', onChange)
  const element = h('fieldset', { class: `hour ${who}` },
    h('legend', {}, fromMarkup(episode.look.portrait(who)), h('b', {}, place), ' ', told), choices)
  const update = (isHeard: boolean) => {
    setText(told, isHeard ? `${name} dit ${clockTime(minutes)}.` : `${name} n'a pas encore donné d'heure.`)
    choices.hidden = !isHeard
  }
  update(false)
  return {
    moment,
    element,
    update,
    shift: () => Number(radios.find(({ input }) => input.checked)!.input.value),
  }
}
