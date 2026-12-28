import { lyingFact, speakerOf, type Ending, type Night } from '../game/rules'
import type { View } from '../game/session'
import { bubbleTail, fromMarkup } from './parts'
import { endPanel, liarPanel, portrait } from './art'
import { button, h } from './dom'
import { seenEndings } from './entry'
import { ENDING_TITLES, type Settings } from './settings'
import { appendLines, CONTACTS } from './thread'

const LIARS: Record<Night['truth'], { name: string; story: string }> = {
  A: { name: 'Inès mentait.', story: 'C\'était un robot. Léo était bien Léo.' },
  B: { name: '« Léo » mentait.', story: 'Quelqu\'un avait volé son téléphone. Inès était bien Inès.' },
}

/** What each ending tells. The others keep quiet about who lied. */
const TELLS: Partial<Record<Ending, { liar: true; proof: boolean }>> = {
  rentre: { liar: true, proof: true },
  eteint: { liar: true, proof: true },
  arnaque: { liar: true, proof: false },
}

/** What happened, then what the player earned: the contradiction, the liar, or nothing. */
export function endScreen(view: View, settings: Settings, onReplay: () => void, onHome: () => void) {
  const { night } = view.state
  const ending = view.state.ending as Ending
  const told = TELLS[ending]
  const epilogue = h('div', { class: 'epilogue' })
  appendLines(epilogue, view.epilogue)

  const heading = h('h1', { tabindex: '-1' }, ENDING_TITLES[ending])
  const liar = LIARS[night.truth]
  const element = h('div', { class: `page end ${ending}` },
    heading,
    fromMarkup(endPanel(ending, night.truth)),
    epilogue,
    ...(told?.proof ? contradiction(view) : []),
    ...(told ? [h('h2', {}, liar.name), fromMarkup(liarPanel(night.truth)), h('p', {}, liar.story)] : []),
    button({ class: 'go' }, onReplay, 'Rejouer'),
    button({ class: 'quiet' }, onHome, 'Accueil et réglages'),
    h('p', { class: 'hint' }, seenEndings(settings)),
  )
  return { element, focus: () => heading.focus() }
}

/** The false phrase next to the fact that gave it away. */
function contradiction({ state: { night }, phrases, facts }: View): HTMLElement[] {
  const who = speakerOf(night.lie)
  const phrase = phrases[who].find(({ id }) => id === night.lie)!
  const fact = facts.find(({ id }) => id === lyingFact(night))!
  return [
    h('h2', {}, 'Ce qui ne collait pas'),
    h('div', { class: 'clash' },
      h('p', { class: `line bubble first ${who}` }, fromMarkup(portrait(who)), fromMarkup(bubbleTail()),
        h('b', { class: 'sender' }, CONTACTS[who].name), ' ', h('span', {}, phrase.text)),
      h('p', { class: 'line recit' }, h('b', { class: 'sender' }, 'Ce que tu as trouvé'), ' ', h('span', {}, fact.text))),
  ]
}
