import type { Words } from './types'

/** For the nights where someone lies. */
export const ACCUSATIONS: Words = {
  howTo: 'Ouvre les conversations, questionne, vérifie, puis choisis qui rejoindre avant que la barre soit vide. Chaque bouton affiche son prix.',
  goal: 'Ouvre une conversation pour questionner, vérifier, accuser ou partir.',
  over: 'Tu n\'as plus d\'accusation. Ouvre une conversation pour partir.',
  left: [
    'Tu n\'as plus d\'accusation. Choisis qui rejoindre.',
    'Il te reste une accusation.', 'Il te reste deux accusations.', 'Il te reste trois accusations.',
  ],
  invite: (name) => `Accuse ${name} : une phrase, un fait.`,
  once: (name) => `Tu n'as droit qu'à une accusation avec ${name}.`,
  factHint: 'touche ce qui la contredit.',
  closed: (name) => `${name} ne répond plus aux accusations`,
  none: 'Tu n\'as plus d\'accusation',
}
