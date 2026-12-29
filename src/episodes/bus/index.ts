import story from '../../story/bus.json'
import type { Episode } from '../types'
import { ACCUSATIONS } from '../words'
import { campusMap, cover, endPanel, liarPanel, portrait, streetScene } from './art'
import { readPlan } from './map'
import { allNights, drawNight, parseNight } from './nights'

/** Night 1. Léo or Inès lies: L for what Léo says, I for Inès. */
export const bus: Episode = {
  id: 'bus',
  title: 'Le dernier bus',
  intro: ['Il est 23:47, la fête est finie. Ton téléphone est à 1 %.'],
  rule: [
    'Deux personnes te disent où aller. L\'une ment.',
    'Parmi les phrases que tu peux leur renvoyer, une seule est fausse : trouve-la, et trouve le fait qui la contredit.',
    'Attention, chacun a aussi un détail bizarre, mais vrai.',
    'Tu ne peux les accuser qu\'une fois chacun.',
  ],
  contacts: [
    { id: 'leo', name: 'Léo', detail: 'dans tes contacts' },
    { id: 'ines', name: 'Inès', detail: 'numéro inconnu' },
  ],
  notices: [{ id: 'nuit', name: 'Nuit+' }, { id: 'pub', name: 'Publicité' }],
  sources: [
    { id: 'hist', name: 'L\'historique de Léo', thread: 'leo', textOnly: true, brings: 'leo_1' },
    { id: 'photo', name: 'La photo d\'Inès', thread: 'ines', brings: 'ines_1' },
    { id: 'vocal', name: 'Le vocal de Léo', thread: 'leo' },
    { id: 'carte', name: 'La carte' },
  ],
  points: {
    L1: { speaker: 'leo', lyingFact: 'niveau', oddFact: 'position' },
    L2: { speaker: 'leo', lyingFact: 'famille', oddFact: 'famille' },
    L3: { speaker: 'leo', lyingFact: 'son', oddFact: 'son' },
    I1: { speaker: 'ines', lyingFact: 'selfie', oddFact: 'selfie' },
    I2: { speaker: 'ines', lyingFact: 'soiree', oddFact: 'soiree' },
    I3: { speaker: 'ines', lyingFact: 'arret', oddFact: 'arret' },
  },
  facts: {
    quiz: { source: 'hist', about: ['L2'] },
    famille: { source: 'hist', about: ['L2'] },
    chargeur: { source: 'hist', about: [] },
    soiree: { source: 'hist', about: ['I2'] },
    guirlande: { source: 'photo', about: [] },
    selfie: { source: 'photo', about: ['I1'] },
    gobelet: { source: 'photo', about: [] },
    son: { source: 'vocal', about: ['L3'] },
    avis: { source: 'vocal', about: [] },
    rues: { source: 'carte', about: ['I3'] },
    niveau: { source: 'carte', about: ['L1'] },
    position: { source: 'carte', about: ['L1', 'L3'] },
    etoiles: { source: 'carte', about: [] },
    arret: { source: 'carte', about: ['I3'] },
  },
  accusations: 2,
  words: ACCUSATIONS,
  prices: { confront: 12, ecoExit: 4 },
  batteries: { timed: 100, untimed: 82 },
  // 23:47 to 00:12, in seven and a half minutes.
  clock: { start: 23 * 60 + 47, minutes: 25, seconds: 450 },
  arrivals: [
    { knot: 'leo_0', thread: 'leo', seconds: 0, actions: 0 },
    { knot: 'ines_0', thread: 'ines', seconds: 15, actions: 0 },
    { knot: 'nuit_0', thread: 'nuit', seconds: 37.5, actions: 1 },
    { knot: 'leo_1', thread: 'leo', seconds: 67.5, actions: 1 },
    { knot: 'pub_0', thread: 'pub', seconds: 90, actions: 3 },
    { knot: 'ines_1', thread: 'ines', seconds: 120, actions: 2 },
    { knot: 'leo_2', thread: 'leo', seconds: 180, actions: 4 },
    { knot: 'ines_2', thread: 'ines', seconds: 225, actions: 5 },
    { knot: 'nuit_1', thread: 'nuit', seconds: 270, actions: 6 },
    { knot: 'leo_3', thread: 'leo', seconds: 315, actions: 7 },
    { knot: 'ines_3', thread: 'ines', seconds: 337.5, actions: 8 },
    { knot: 'dernier_appel', thread: 'nuit', seconds: 405 },
  ],
  allNights,
  drawNight,
  parseNight,
  story,
  endings: {
    arnaque: 'Arnaqué',
    rentre: 'Rentré',
    eteint: 'Rentré, éteint',
    hasard: 'Rentré, sans savoir',
    vu: 'Vu',
  },
  results: {
    rentre: 'Réussi : bon choix, et tu as démasqué qui mentait.',
    eteint: 'Réussi : tu as démasqué qui mentait. Ta batterie a lâché en route.',
    hasard: 'À moitié réussi : bon choix, mais sans preuve.',
    arnaque: 'Raté : tu as suivi la mauvaise personne.',
    vu: 'Raté : plus de batterie, ou plus de temps.',
  },
  look: {
    cover,
    scene: streetScene,
    portrait,
    map: {
      title: 'Carte',
      again: 'Revoir la carte',
      region: 'Plan du campus',
      log: 'Ce que montre la carte',
      you: 'Toi : à la sortie de la salle des fêtes.',
      draw: (facts) => campusMap(readPlan(facts)),
    },
    endPanel,
    reveal: ({ right }) => [right === 'leo'
      ? { who: 'ines', title: 'Inès mentait.', panel: liarPanel(right), story: 'C\'était un robot. Léo était bien Léo.' }
      : { who: 'leo', title: '« Léo » mentait.', panel: liarPanel(right), story: 'Quelqu\'un avait volé son téléphone. Inès était bien Inès.' }],
  },
}
