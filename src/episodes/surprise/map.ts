import type { Fact } from '../../game/rules'
import { EXCUSES } from './nights'

export type PlaceId = 'piscine' | 'supermarche' | 'bibliotheque'
export type LandmarkId = 'poste' | 'cinema' | 'fontaine'
export type SignId = 'porte' | 'tele' | 'enfants' | 'chant' | 'bus' | 'velos' | 'passerelle'

/** What the map says of one place, in the words of the story. */
export interface PlaceCard {
  id: PlaceId
  name: string
  landmark: LandmarkId
  /** The door, then the noises, then the ways back: a name and what is true of it. */
  notices: { sign: SignId; name: string; text: string }[]
}

const LANDMARKS: [RegExp, LandmarkId][] = [[/poste/, 'poste'], [/cinéma/, 'cinema'], [/fontaine/, 'fontaine']]
const SIGNS: Record<string, SignId> = { Télé: 'tele', Enfants: 'enfants', Chant: 'chant', Bus: 'bus', Vélos: 'velos', Passerelle: 'passerelle' }

/** The cards of the map, read from the facts the player was given: the drawing knows nothing more. Always in the same order. */
export function readPlaces(facts: Fact[]): PlaceCard[] {
  return EXCUSES.lieu.map((id) => {
    const textOf = (about: string) => facts.find((fact) => fact.id === `plan_${id}_${about}`)?.text ?? ''
    const [, name, door] = /^(\S+) : une seule porte, (.+)$/.exec(textOf('porte')) ?? []
    const landmark = LANDMARKS.find(([words]) => words.test(door ?? ''))?.[1]
    // « Piscine. Télé : une seule ici, éteinte dès 19 h. Enfants : tous partis à 20 h. »
    const others = ['bruit', 'retour'].flatMap((about) => textOf(about).replace(`${name}. `, '').split(/(?<=\.) (?=\p{L}+ : )/u).map((notice) => {
      const [label, text] = notice.split(' : ')
      return { sign: SIGNS[label], name: label, text }
    }))
    if (!landmark || others.length !== 4 || others.some(({ sign }) => !sign)) throw new Error(`The map cannot read its facts about « ${id} »`)
    return { id: id as PlaceId, name, landmark, notices: [{ sign: 'porte', name: 'Porte', text: `une seule, ${door}` }, ...others] }
  })
}
