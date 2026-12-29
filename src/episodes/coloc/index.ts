import story from '../../story/coloc.json'
import type { Episode } from '../types'
import { look } from './look'
import { PHRASES, allNights, drawNight, parseNight } from './nights'

const PLACES = { malo: 'Chez la voisine', jeanne: 'La sacoche du vélo', idriss: 'La laverie' }

/** Night 3. Nobody lies, one phone is wrong. H for the hour of the key, O for something else; then who speaks: M, J, I. */
export const coloc: Episode = {
  id: 'coloc',
  title: 'La coloc',
  intro: ['Il est 23:50, tu es devant ta porte. Ton téléphone est à 1 %.',
    'Une clé pour quatre, cachée trois fois ce soir, jamais au même endroit. Entre deux cachettes, quelqu\'un est allé la chercher, a ouvert, et l\'a oubliée sur la porte.'],
  rule: [
    'Tout le monde dit ce qu\'il croit vrai. Chacun te donne l\'heure exacte que son téléphone affichait.',
    'Mais un des trois téléphones a une heure d\'avance, ou une heure de retard.',
    'La clé est là où on l\'a laissée en dernier.',
    'Pour vérifier ton idée, renvoie à quelqu\'un sa phrase et le fait qui ne va pas avec.',
    'Tu n\'as droit qu\'à un seul envoi.',
    'Un détail bizarre peut être vrai.',
  ],
  contacts: [
    { id: 'malo', name: 'Malo', detail: 'coloc' },
    { id: 'jeanne', name: 'Jeanne', detail: 'coloc' },
    { id: 'idriss', name: 'Idriss', detail: 'coloc' },
  ],
  notices: [{ id: 'zen', name: 'Zen+' }, { id: 'syndic', name: 'Syndic' }],
  sources: [
    { id: 'cuisine', name: 'La photo de la cuisine', thread: 'malo' },
    { id: 'cour', name: 'La photo de la cour', thread: 'jeanne' },
    { id: 'laverie', name: 'L\'appli de la laverie', thread: 'idriss', textOnly: true },
    { id: 'tram', name: 'Les horaires du tram' },
  ],
  points: {
    HM: { speaker: 'malo', lyingFact: 'tram' },
    OM: { speaker: 'malo', lyingFact: 'four', oddFact: 'four' },
    HJ: { speaker: 'jeanne', lyingFact: 'affiche' },
    OJ: { speaker: 'jeanne', lyingFact: 'horloge', oddFact: 'horloge' },
    HI: { speaker: 'idriss', lyingFact: 'machine' },
    OI: { speaker: 'idriss', lyingFact: 'montre', oddFact: 'montre' },
  },
  facts: {
    four: { source: 'cuisine', about: ['OM'] },
    frigo: { source: 'cuisine', about: [] },
    affiche: { source: 'cour', about: ['HJ', 'OJ'] },
    horloge: { source: 'cour', about: ['OJ'] },
    public: { source: 'cour', about: [] },
    machine: { source: 'laverie', about: ['HI', 'OI'] },
    montre: { source: 'laverie', about: ['OI'] },
    avis: { source: 'laverie', about: [] },
    tram: { source: 'tram', about: ['HM'] },
    tarif: { source: 'tram', about: [] },
  },
  accusations: 1,
  words: {
    howTo: 'Ouvre les conversations, questionne, vérifie, range les heures dans ton carnet, puis choisis une cachette avant que la barre soit vide. Chaque bouton affiche son prix.',
    goal: 'Ouvre une conversation pour questionner, vérifier, renvoyer une phrase ou partir.',
    over: 'Tu as fait ton envoi. Ouvre une conversation pour partir.',
    left: ['Tu as fait ton envoi. Choisis une cachette.', 'Tu n\'as droit qu\'à un seul envoi.'],
    once: () => 'Tu n\'as droit qu\'à un seul envoi, pour toute la nuit.',
    factHint: 'touche le fait qui ne va pas avec.',
    closed: () => 'Tu as fait ton envoi',
    none: 'Tu as fait ton envoi',
  },
  notebook: ({ values = {} }) => Object.entries(PLACES).map(([who, place]) => {
    const [hours, minutes] = values[`heure_${who}`].split(':').map(Number)
    return { who, place, phrase: PHRASES[who][0], minutes: hours * 60 + minutes }
  }),
  prices: { confront: 12, ecoExit: 4 },
  batteries: { timed: 100, untimed: 68 },
  // 23:50 to 00:15, in seven and a half minutes.
  clock: { start: 23 * 60 + 50, minutes: 25, seconds: 450 },
  arrivals: [
    { knot: 'malo_0', thread: 'malo', seconds: 0, actions: 0 },
    { knot: 'jeanne_0', thread: 'jeanne', seconds: 10, actions: 0 },
    { knot: 'idriss_0', thread: 'idriss', seconds: 20, actions: 0 },
    { knot: 'zen_0', thread: 'zen', seconds: 50, actions: 1 },
    { knot: 'jeanne_1', thread: 'jeanne', seconds: 80, actions: 2 },
    { knot: 'malo_1', thread: 'malo', seconds: 110, actions: 3 },
    { knot: 'idriss_1', thread: 'idriss', seconds: 140, actions: 4 },
    { knot: 'syndic_0', thread: 'syndic', seconds: 180, actions: 5 },
    { knot: 'malo_2', thread: 'malo', seconds: 220, actions: 6 },
    { knot: 'jeanne_2', thread: 'jeanne', seconds: 260, actions: 7 },
    { knot: 'zen_1', thread: 'zen', seconds: 300, actions: 8 },
    { knot: 'idriss_2', thread: 'idriss', seconds: 340, actions: 9 },
    { knot: 'dernier_appel', thread: 'syndic', seconds: 405 },
  ],
  allNights,
  drawNight,
  parseNight,
  story,
  endings: {
    arnaque: 'Pas de clé',
    rentre: 'Rentré',
    eteint: 'Rentré, éteint',
    hasard: 'Rentré, sans savoir',
    vu: 'Vu',
  },
  results: {
    rentre: 'Réussi : la clé est là, et tu sais quel téléphone se trompait.',
    eteint: 'Réussi : tu sais quel téléphone se trompait. Le tien a lâché en route.',
    hasard: 'À moitié réussi : la clé est là, mais tu ne sais pas quel téléphone se trompait.',
    arnaque: 'Raté : la clé n\'était pas là.',
    vu: 'Raté : plus de batterie, ou plus de temps.',
  },
  look,
}
