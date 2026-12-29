import type { Ask, Episode, ExcuseId, PointId } from '../episodes/types'
import { isProven } from '../game/rules'
import type { View } from '../game/session'
import { challenge, challengeText } from './challenge'
import { bubbleTail, fromMarkup, type Mood } from './parts'
import { button, h } from './dom'
import { seenEndings } from './entry'
import type { Settings } from './settings'
import { appendLines, contactOf } from './thread'

interface Ways {
  onReplay(): void
  onHome(): void
  /** The place of this night in the game, from 1. */
  number: number
  /** The night this ending has just opened, by its number, and the way to it. */
  opened?: { number: number; onSee(): void }
}

/** What happened, then what the player earned: the contradictions, who lied, or nothing. */
export function endScreen(episode: Episode, view: View, settings: Settings, { onReplay, onHome, number, opened }: Ways) {
  const { night, went } = view.state
  const ending = view.state.ending!
  // With a single lie, whoever follows the liar after finding it only learns who lied. Where hours decide,
  // nobody lied: finding the mistake and going to the wrong place are two things, and the page shows both.
  const found = ending === 'arnaque' && night.lies.length === 1 && !episode.notebook ? [] : view.state.proven
  // A whole proof tells all. Otherwise, only the one the player went to gives themselves away.
  const absent = episode.look.reveal(night, view.state.proven)
    .filter(({ who }) => isProven(view.state) || (ending === 'arnaque' && who === went))
  const epilogue = h('div', { class: 'epilogue' })
  appendLines(episode, epilogue, view.epilogue)

  const heading = h('h1', { tabindex: '-1' }, episode.endings[ending])
  // The story ends on an offer: the button comes right after it.
  const again = episode.ask && ending === 'arnaque'
  const element = h('div', { class: `page end ${ending}` },
    heading,
    h('p', { class: 'result' }, episode.results[ending]),
    fromMarkup(episode.look.endPanel(ending, night.right, went, night.flavour)),
    epilogue,
    ...(again ? [button({ class: 'go' }, onReplay, episode.ask!.words.again)] : []),
    ...(episode.ask ? [h('h2', {}, view.state.questions.length > 0 ? episode.ask.words.questions : episode.ask.words.answers), ...answers(episode, episode.ask, view)] : []),
    ...(found.length > 0 ? [h('h2', {}, 'Ce qui ne collait pas'), ...contradictions(episode, view, found)] : []),
    // The story of « Rentré, sans savoir » already says it.
    ...(found.length > 0 && !isProven(view.state) && ending !== 'hasard' ? [h('p', {}, 'Une autre phrase était fausse. Elle t\'a échappé.')] : []),
    ...absent.flatMap(({ title, panel, story }) => [h('h2', {}, title), fromMarkup(panel), h('p', {}, story)]),
    ...(again ? [] : [button({ class: 'go' }, onReplay, 'Rejouer')]),
    ...(opened ? [
      h('p', { class: 'opened' }, `La nuit ${opened.number} est ouverte.`),
      button({ class: 'quiet' }, () => opened.onSee(), `Voir la nuit ${opened.number}`),
    ] : []),
    ...challenge(challengeText(ending, number, episode.title)),
    button({ class: 'quiet' }, onHome, 'Accueil et réglages'),
    h('p', { class: 'hint' }, seenEndings(episode, settings)),
  )
  return { element, focus: () => heading.focus() }
}

/** Each false phrase next to the fact that gave it away. Two phrases about the same fact share it. */
function contradictions(episode: Episode, { phrases, facts }: View, lies: PointId[]): HTMLElement[] {
  const factOf = (lie: PointId) => episode.points[lie].lyingFact
  const phraseOf = (lie: PointId) => {
    const { speaker: who } = episode.points[lie]
    return h('p', { class: `line bubble first ${who}` }, fromMarkup(episode.look.portrait(who)), fromMarkup(bubbleTail()),
      h('b', { class: 'sender' }, contactOf(episode, who).name), ' ', h('span', {}, phrases[who].find(({ id }) => id === lie)!.text))
  }
  return [...new Set(lies.map(factOf))].map((factId) => h('div', { class: 'clash' },
    ...lies.filter((lie) => factOf(lie) === factId).map(phraseOf),
    h('p', { class: 'line recit' }, h('b', { class: 'sender' }, 'Ce que tu as trouvé'), ' ',
      h('span', {}, facts.find(({ id }) => id === factId)!.text))))
}

/** Each question: the refused excuses with what they ran into, then the one that held, with a word about it after a clean night. */
function answers(episode: Episode, { by, questions, holds, words }: Ask, { state, excuses, clashes, opinions }: View): HTMLElement[] {
  const held = holds(state.night)
  const bubble = (from: string, text: string, mood?: Mood) => h('p', { class: `line bubble first ${from}` },
    ...(from === 'moi' ? [] : [fromMarkup(episode.look.portrait(from, mood))]), fromMarkup(bubbleTail()),
    h('b', { class: 'sender' }, from === 'moi' ? 'Toi' : contactOf(episode, by).name), ' ', h('span', {}, text))
  const refused = (excuse: ExcuseId) => clashes.filter((clash) => clash.excuse === excuse).flatMap(({ said, facts, why }) => [
    h('div', { class: 'clash' }, bubble('moi', said),
      h('div', { class: 'line recit' }, h('b', { class: 'sender' }, words.known), ...facts.map((fact) => h('p', {}, fact)))),
    h('p', { class: 'why' }, why),
  ])
  return questions.map(({ id, title, excuses: choices }) => {
    const opinion = opinions.find(({ excuse }) => excuse === held[id])
    return h('section', { class: 'answered' },
      h('h3', {}, title),
      ...choices.flatMap(refused),
      h('p', { class: 'held' }, `${words.held} : `, h('b', {}, excuses[held[id]])),
      ...(opinion ? [h('div', { class: 'clash' }, bubble(by, opinion.text, 'smile'))] : []))
  })
}
