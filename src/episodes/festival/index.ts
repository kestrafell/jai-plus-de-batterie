import story from '../../story/festival.json'
import type { Episode } from '../types'
import { ACCUSATIONS } from '../words'
import { look } from './look'
import { allNights, drawNight, parseNight } from './nights'

/**
 * Night 2. Three people say they are waiting, one is. Points: first the subject, T for the tents, V for the car,
 * N for the shuttle, P for personal; then who speaks, Z for Zoé, K for Karim, F for Info Festival.
 */
export const festival: Episode = {
  id: 'festival',
  title: 'Le festival',
  intro: ['Il est 02:10, le dernier concert est fini. Ton groupe s\'est perdu dans la boue. Ton téléphone est à 1 %.'],
  rule: [
    'Trois personnes disent t\'attendre. Une seule est vraiment là.',
    'Chacune des deux autres a dit une phrase fausse, une seule. Trouve-la, et le fait qui la contredit.',
    'Attention, chacun parle aussi des autres, et un témoin peut se tromper.',
    'Un détail bizarre peut être vrai.',
    'Tu as deux accusations en tout, une par personne au plus.',
  ],
  contacts: [
    { id: 'zoe', name: 'Zoé', detail: 'dans tes contacts' },
    { id: 'karim', name: 'Karim', detail: 'covoiturage' },
    { id: 'info', name: 'Info Festival', detail: 'compte du festival' },
  ],
  notices: [{ id: 'meteo', name: 'Météo' }, { id: 'objets', name: 'Objets trouvés' }],
  sources: [
    { id: 'video', name: 'Les vidéos de Zoé', thread: 'zoe' },
    { id: 'app', name: 'L\'appli de covoiturage', thread: 'karim', textOnly: true },
    { id: 'billet', name: 'Le dos du billet', thread: 'info' },
    { id: 'plan', name: 'Le plan' },
  ],
  points: {
    TZ: { speaker: 'zoe', lyingFact: 'camping' },
    VZ: { speaker: 'zoe', lyingFact: 'voiture' },
    PZ: { speaker: 'zoe', lyingFact: 'concert', oddFact: 'concert' },
    VK: { speaker: 'karim', lyingFact: 'voiture' },
    NK: { speaker: 'karim', lyingFact: 'navettes' },
    PK: { speaker: 'karim', lyingFact: 'trajet', oddFact: 'trajet' },
    NF: { speaker: 'info', lyingFact: 'navettes' },
    TF: { speaker: 'info', lyingFact: 'camping' },
    PF: { speaker: 'info', lyingFact: 'manege', oddFact: 'manege' },
  },
  facts: {
    concert: { source: 'video', about: ['PZ'] },
    poche: { source: 'video', about: [] },
    danse: { source: 'video', about: [] },
    voiture: { source: 'app', about: ['VK', 'VZ'] },
    trajet: { source: 'app', about: ['PK'] },
    preferences: { source: 'app', about: [] },
    navettes: { source: 'billet', about: ['NF', 'NK'] },
    interdits: { source: 'billet', about: [] },
    mention: { source: 'billet', about: [] },
    camping: { source: 'plan', about: ['TZ', 'TF'] },
    manege: { source: 'plan', about: ['PF'] },
    stand: { source: 'plan', about: [] },
  },
  accusations: 2,
  words: ACCUSATIONS,
  prices: { confront: 4, ecoExit: 4 },
  batteries: { timed: 100, untimed: 74 },
  // 02:10 to 02:35, in seven and a half minutes: before either shuttle.
  clock: { start: 2 * 60 + 10, minutes: 25, seconds: 450 },
  arrivals: [
    { knot: 'zoe_0', thread: 'zoe', seconds: 0, actions: 0 },
    { knot: 'karim_0', thread: 'karim', seconds: 10, actions: 0 },
    { knot: 'info_0', thread: 'info', seconds: 20, actions: 0 },
    { knot: 'meteo_0', thread: 'meteo', seconds: 50, actions: 1 },
    { knot: 'karim_1', thread: 'karim', seconds: 80, actions: 2 },
    { knot: 'zoe_1', thread: 'zoe', seconds: 110, actions: 3 },
    { knot: 'info_1', thread: 'info', seconds: 140, actions: 4 },
    { knot: 'objets_0', thread: 'objets', seconds: 180, actions: 5 },
    { knot: 'zoe_2', thread: 'zoe', seconds: 220, actions: 6 },
    { knot: 'karim_2', thread: 'karim', seconds: 260, actions: 7 },
    { knot: 'meteo_1', thread: 'meteo', seconds: 300, actions: 8 },
    { knot: 'info_2', thread: 'info', seconds: 340, actions: 9 },
    { knot: 'dernier_appel', thread: 'objets', seconds: 405 },
  ],
  allNights,
  drawNight,
  parseNight,
  story,
  endings: {
    arnaque: 'Personne',
    rentre: 'Rentré',
    eteint: 'Rentré, éteint',
    hasard: 'Rentré, sans savoir',
    vu: 'Vu',
  },
  results: {
    rentre: 'Réussi : bon choix, et tu as trouvé tout ce qui était faux.',
    eteint: 'Réussi : tu as trouvé tout ce qui était faux. Ta batterie a lâché en route.',
    hasard: 'À moitié réussi : bon choix, mais il te manque une preuve.',
    arnaque: 'Raté : tu as suivi la mauvaise personne.',
    vu: 'Raté : plus de batterie, ou plus de temps.',
  },
  look,
}
