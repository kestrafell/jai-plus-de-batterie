import { pointsTo, type CheckId, type Ending, type Night } from '../game/rules'
import type { View } from '../game/session'
import { Story } from '../story/story'
import { endPanel, liarPanel } from './art'
import { button, h } from './dom'
import { seenEndings } from './entry'
import { fromMarkup } from './parts'
import { ENDING_TITLES, type Settings } from './settings'
import { appendLines } from './thread'

const CLUES: [CheckId, string][] = [
  ['hist', 'L\'historique de Léo'],
  ['photo', 'La photo d\'Inès'],
  ['vocal', 'Le vocal de Léo'],
  ['carte', 'La carte'],
  ['appel', 'L\'appel à Léo'],
]

const LIARS: Record<Night['truth'], { name: string; story: string }> = {
  A: { name: 'Inès mentait.', story: 'C\'était un robot. Léo était bien Léo.' },
  B: { name: '« Léo » mentait.', story: 'Quelqu\'un avait volé son téléphone. Inès était bien Inès.' },
}

/** The reveal: what happened, who lied, then the five clues. */
export function endScreen(view: View, settings: Settings, onReplay: () => void, onHome: () => void) {
  const { night, checks } = view.state
  const ending = view.state.ending as Ending
  // The epilogue closes on the wrong clue's explanation, which belongs to that clue here.
  const explanation = new Story(night).play(`explique_${night.wrong}`)
  const epilogue = h('div', { class: 'epilogue' })
  appendLines(epilogue, view.epilogue.slice(0, -explanation.length))

  const clue = ([id, name]: [CheckId, string]) => {
    const found = checks.includes(id)
    const wrong = id === night.wrong
    return h('li', { class: `clue ${found ? 'found' : 'missed'}${wrong ? ' wrong' : ''}` },
      h('span', { class: 'clue-name' }, name), ' ',
      h('span', { class: 'clue-state' }, found ? 'Trouvée' : 'Manquée'), ' ',
      h('span', { class: 'clue-target' }, pointsTo(night, id) === 'A' ? 'Accusait Inès.' : 'Accusait Léo.'),
      ...(wrong
        ? [' ', h('p', { class: 'clue-wrong' }, h('b', {}, 'Fausse'), ' ', ...explanation.map((line) => line.text))]
        : []),
    )
  }

  const heading = h('h1', { tabindex: '-1' }, ENDING_TITLES[ending])
  const liar = LIARS[night.truth]
  const element = h('div', { class: `page end ${ending}` },
    heading,
    fromMarkup(endPanel(ending, night.truth)),
    epilogue,
    h('h2', {}, liar.name),
    fromMarkup(liarPanel(night.truth)),
    h('p', {}, liar.story),
    h('h2', {}, 'Les cinq vérifications'),
    h('ul', { class: 'clues' }, ...CLUES.map(clue)),
    button({ class: 'go' }, onReplay, 'Rejouer'),
    button({ class: 'quiet' }, onHome, 'Accueil et réglages'),
    h('p', { class: 'hint' }, seenEndings(settings)),
  )
  return { element, focus: () => heading.focus() }
}
