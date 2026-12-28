/** The players of night 1 who send without judging, and how often they may succeed. */
import { improviser, matching, matchingPlanner } from './players'

/** Facts that only link two others. */
const LINKS = ['quiz', 'rues']

const isBeyondSeven = (phrase: string, fact: string) => LINKS.includes(fact) || (phrase === 'L3' && fact === 'position')

/** Three readings of « the same subject », from the widest to the one that already knows how the game is made, then a plan. */
export const MATCHERS = {
  'every pair the game itself calls related': improviser(15, matching()),
  'all but the facts that only link two others': improviser(15, matching((_phrase, fact) => LINKS.includes(fact))),
  'only the seven pairs that can hold a lie or an odd detail': improviser(15, matching(isBeyondSeven)),
  'the same seven pairs, sources in the best order': matchingPlanner(['hist', 'photo', 'vocal', 'carte'], isBeyondSeven),
}

/**
 * Share of the nights where trying every pair, without judging, may bring home with a proof.
 * One guess among the liar's three phrases gives a third. The limit was chosen with the measures known.
 */
export const MATCHER_LIMIT = 0.36
