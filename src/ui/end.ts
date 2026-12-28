import type { Episode, PointId } from '../episodes/types'
import { isProven } from '../game/rules'
import type { View } from '../game/session'
import { bubbleTail, fromMarkup } from './parts'
import { button, h } from './dom'
import { seenEndings } from './entry'
import type { Settings } from './settings'
import { appendLines, contactOf } from './thread'

/** What happened, then what the player earned: the contradictions, who lied, or nothing. */
export function endScreen(episode: Episode, view: View, settings: Settings, onReplay: () => void, onHome: () => void) {
  const { night, went } = view.state
  const ending = view.state.ending!
  // A proof tells all, unless the player followed the liar anyway. Without one, only the liar gives themselves away.
  const showsProof = isProven(view.state) && ending !== 'arnaque'
  const namesLiar = showsProof || ending === 'arnaque'
  const epilogue = h('div', { class: 'epilogue' })
  appendLines(episode, epilogue, view.epilogue)

  const heading = h('h1', { tabindex: '-1' }, episode.endings[ending])
  const element = h('div', { class: `page end ${ending}` },
    heading,
    fromMarkup(episode.look.endPanel(ending, night.right, went)),
    epilogue,
    ...(showsProof ? [h('h2', {}, 'Ce qui ne collait pas'), ...night.lies.map((lie) => contradiction(episode, view, lie))] : []),
    ...(namesLiar ? episode.look.reveal(night.right).flatMap(({ title, panel, story }) =>
      [h('h2', {}, title), fromMarkup(panel), h('p', {}, story)]) : []),
    button({ class: 'go' }, onReplay, 'Rejouer'),
    button({ class: 'quiet' }, onHome, 'Accueil et réglages'),
    h('p', { class: 'hint' }, seenEndings(episode, settings)),
  )
  return { element, focus: () => heading.focus() }
}

/** The false phrase next to the fact that gave it away. */
function contradiction(episode: Episode, { phrases, facts }: View, lie: PointId): HTMLElement {
  const { speaker: who, lyingFact } = episode.points[lie]
  const phrase = phrases[who].find(({ id }) => id === lie)!
  const fact = facts.find(({ id }) => id === lyingFact)!
  return h('div', { class: 'clash' },
    h('p', { class: `line bubble first ${who}` }, fromMarkup(episode.look.portrait(who)), fromMarkup(bubbleTail()),
      h('b', { class: 'sender' }, contactOf(episode, who).name), ' ', h('span', {}, phrase.text)),
    h('p', { class: 'line recit' }, h('b', { class: 'sender' }, 'Ce que tu as trouvé'), ' ', h('span', {}, fact.text)))
}
