import { outcomeOf } from '../count'
import type { Ending } from '../episodes/types'
import { button, h, setText } from './dom'

/** Says how it went, never why: the friend still has everything to find. */
export function challengeText(ending: Ending, number: number, title: string): string {
  const night = `la nuit ${number}, « ${title} »`
  const result = {
    reussi: `j'ai réussi ${night}. Et toi, tu y arriverais ?`,
    moitie: `j'ai réussi ${night}, mais à moitié. Tu fais mieux ?`,
    rate: `j'ai raté ${night}. Tu ferais mieux ?`,
  }[outcomeOf(ending)]
  return `Mon téléphone était à 1 % et ${result} « J'ai plus de batterie », un jeu gratuit de moins de 8 minutes :`
}

/** The sharing menu of the phone. Elsewhere the message is copied, or shown when even that is refused. */
export function challenge(text: string): [HTMLButtonElement, HTMLElement] {
  const url = location.href.split(/[?#]/)[0]!
  const status = h('p', { class: 'hint challenge', role: 'status' })
  const send = async () => {
    if ('share' in navigator && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ text, url })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    const message = `${text} ${url}`
    try {
      await navigator.clipboard.writeText(message)
      setText(status, 'Message copié. Colle-le à ton ami.')
    } catch {
      setText(status, `À copier pour ton ami : ${message}`)
    }
  }
  return [button({ class: 'quiet' }, () => void send(), 'Défier un ami'), status]
}
