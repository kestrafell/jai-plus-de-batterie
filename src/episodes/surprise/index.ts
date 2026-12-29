import story from '../../story/surprise.json'
import type { Episode, FactInfo } from '../types'
import { look } from './look'
import { EXCUSES, against, allNights, drawNight, holds, parseNight } from './nights'

const TITLES: Record<string, string> = { lieu: 'Où tu étais', bruit: 'Le bruit', retour: 'Le retour' }

const onPlan = Object.fromEntries(EXCUSES.lieu.flatMap((place) =>
  ['porte', 'bruit', 'retour'].map((about): [string, FactInfo] => [`plan_${place}_${about}`, { source: 'plan', about: [] }])))

/** Night 4. The player lies, for a surprise party, and Inès checks. */
export const surprise: Episode = {
  id: 'surprise',
  title: 'La surprise',
  intro: ['Il est 19:40. Tout le monde est caché dans ton salon pour l\'anniversaire d\'Inès. Elle est dans le quartier, et elle veut te voir. Ton téléphone est à 1 %.'],
  rule: [
    'Inès ne doit pas monter avant 20:00.',
    'Elle va te poser trois questions. À chaque fois, tu as trois excuses. Une seule tient.',
    'Où que tu dises être, tu y es depuis 19:15, et tu en repars à 20:00. Le bruit et le retour doivent aller avec.',
    'Elle croit tout, sauf ce qui contredit ce qu\'elle sait déjà.',
    'Ce qu\'elle ne sait pas ne compte pas.',
    'Au premier faux pas, elle doute. Au deuxième, elle monte.',
  ],
  contacts: [
    { id: 'ines', name: 'Inès', detail: 'dehors, tout près' },
    { id: 'salon', name: 'Le salon', detail: 'groupe, 6 personnes', members: [
      { id: 'leo', name: 'Léo' }, { id: 'zoe', name: 'Zoé' }, { id: 'karim', name: 'Karim' },
      { id: 'malo', name: 'Malo' }, { id: 'jeanne', name: 'Jeanne' }, { id: 'idriss', name: 'Idriss' },
    ] },
  ],
  notices: [],
  sources: [
    { id: 'photo', name: 'La photo d\'Inès', thread: 'ines' },
    { id: 'capture', name: 'La capture de Karim', thread: 'salon', textOnly: true },
    { id: 'vocal', name: 'Le vocal parti chez Inès', thread: 'salon' },
    { id: 'plan', name: 'Le plan du quartier' },
  ],
  points: {},
  facts: {
    photo_repere: { source: 'photo', about: [] },
    message_repere: { source: 'capture', about: [] },
    message_retour: { source: 'capture', about: [] },
    vocal_bruit: { source: 'vocal', about: [] },
    ...onPlan,
  },
  accusations: 0,
  words: {
    howTo: 'Ouvre les conversations, vérifie ce qu\'Inès sait déjà, puis réponds-lui. Garde de quoi lui dire de monter. Chaque bouton affiche son prix.',
    goal: 'Ouvre une conversation pour vérifier ou répondre à Inès.',
    over: 'Tes trois réponses tiennent. Dis à Inès de monter.',
    left: ['Ce soir, c\'est elle qui vérifie.'],
    once: () => 'Ce soir, c\'est elle qui vérifie.',
    factHint: 'rien à renvoyer ce soir.',
    closed: () => 'Ce soir, c\'est elle qui vérifie',
    none: 'Ce soir, c\'est elle qui vérifie',
  },
  ask: {
    by: 'ines',
    questions: Object.entries(EXCUSES).map(([id, excuses]) => ({ id, title: TITLES[id], excuses })),
    slips: 2,
    price: 10,
    against,
    holds,
    words: {
      trusts: 'Elle te croit.',
      doubts: 'Elle doute : encore un faux pas et elle monte.',
      comes: 'Elle ne te croit plus. Elle monte.',
      dark: 'Batterie vide. Ton écran s\'éteint.',
      told: 'Tu lui as dit',
      date: 'Vendredi 14 janvier',
      refused: 'elle n\'y croit plus',
      prices: (slip, departure) => `Un faux pas coûte ${slip}. Lui dire de monter, ${departure}.`,
      lastPrice: 'Un faux pas viderait la batterie, et elle monterait.',
      another: 'Trouver autre chose',
      next: 'La suite',
      chat: 'Bavarder',
      known: 'Ce qu\'elle sait',
      nothing: 'Tu n\'as encore rien vérifié. Les photos, les captures et les vocaux s\'ouvrent dans les conversations, le plan depuis l\'écran verrouillé.',
      write: 'Écrire à Inès',
      answers: 'Tes trois réponses',
      questions: 'Les trois questions',
      held: 'Ce qui tenait',
      again: 'On la refait',
    },
  },
  prices: { confront: 0, ecoExit: 4 },
  batteries: { timed: 100, untimed: 66 },
  // 19:40 to 20:00, in a little under eight minutes: half a minute more than the other nights, for all there is to read.
  clock: { start: 19 * 60 + 40, minutes: 20, seconds: 470 },
  arrivals: [
    { knot: 'ines_0', thread: 'ines', seconds: 0, actions: 0 },
    { knot: 'salon_0', thread: 'salon', seconds: 0, actions: 0 },
    { knot: 'jamais_envoye', thread: 'salon', seconds: 15, actions: 0 },
    { knot: 'salon_1', thread: 'salon', seconds: 60, actions: 1 },
    { knot: 'salon_2', thread: 'salon', seconds: 110, actions: 2 },
    { knot: 'ines_1', thread: 'ines', seconds: 160, actions: 3 },
    { knot: 'salon_3', thread: 'salon', seconds: 210, actions: 4 },
    { knot: 'salon_4', thread: 'salon', seconds: 270, actions: 5 },
    { knot: 'ines_2', thread: 'ines', seconds: 330, actions: 6 },
    { knot: 'dernier_appel', thread: 'salon', seconds: 425 },
  ],
  allNights,
  drawNight,
  parseNight,
  story,
  endings: {
    rentre: 'Surprise !',
    eteint: 'Surprise, dans le noir',
    hasard: 'Elle a fait semblant',
    arnaque: 'Trop tôt',
    vu: 'Vu',
  },
  results: {
    rentre: 'Réussi : tes trois excuses ont tenu du premier coup.',
    eteint: 'Réussi : tes trois excuses ont tenu. Ta batterie, non.',
    hasard: 'À moitié réussi : une de tes excuses n\'a pas tenu.',
    arnaque: 'Raté : deux de tes excuses n\'ont pas tenu.',
    vu: 'Raté : Inès n\'a jamais reçu ton « monte ».',
  },
  look,
}
