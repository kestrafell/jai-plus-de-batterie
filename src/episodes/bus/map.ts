import type { Fact } from '../../game/rules'
import type { Plan } from './art'

/** What the map check said, in the words of the story: the drawing knows nothing more than the player. */
export function readPlan(facts: Fact[]): Plan {
  const read = (id: string, words: RegExp): RegExpExecArray => {
    const found = words.exec(facts.find((fact) => fact.id === id)?.text ?? '')
    if (!found) throw new Error(`The map cannot read the fact "${id}"`)
    return found
  }
  const street = (name: string) => (name === 'du Port' ? 'port' : 'lilas')
  const [, closed] = read('niveau', /(profond|surface) est fermé/)
  const [, place, time] = read('position', /sur (le parking|la salle).* (\d\d:\d\d)/)
  const [, where, moved] = read('arret', /: rue (du Port|des Lilas)\..*?(?:déplacé rue (du Port|des Lilas)|$)/)
  return {
    closedLevel: closed === 'profond' ? 2 : 1,
    leo: { at: place === 'le parking' ? 'parking' : 'salle', time },
    stop: { street: street(where), movedTo: moved ? street(moved) : null },
  }
}
