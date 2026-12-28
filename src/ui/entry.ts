import type { Episode } from '../episodes/types'
import { button, h, setText } from './dom'
import { fromMarkup } from './parts'
import { applySettings, saveSettings, type Settings } from './settings'

interface Entry {
  /** In the order they are played. */
  episodes: readonly Episode[]
  settings: Settings
  /** The night that is chosen first. */
  first: Episode
  /** Whether this night can be played now. */
  isOpen(episode: Episode): boolean
  onPlay(episode: Episode): void
}

/** The page before the game: the albums, the rule of the chosen night, the settings. Changes the settings it is given, and saves them. */
export function entryScreen({ episodes, settings, first, isOpen, onPlay }: Entry): HTMLElement {
  let chosen = first
  const covers = episodes.map((episode, i) => albumCover(episode, i, settings, () => {
    if (!isOpen(episode) || episode === chosen) return
    chosen = episode
    update()
  }))
  const night = h('div', { class: 'night' })
  let told: Episode | null = null

  const toggle = (title: string, detail: string, checked: boolean, set: (checked: boolean) => void) => {
    const box = h('input', { type: 'checkbox' })
    box.checked = checked
    box.addEventListener('change', () => {
      set(box.checked)
      applySettings(settings)
      saveSettings(settings)
      update()
    })
    return h('label', { class: 'setting' }, box, h('span', {}, h('b', {}, title), ' ', h('small', {}, detail)))
  }

  const page = h('div', { class: 'page entry' },
    h('h1', { tabindex: '-1' }, 'Bouge pas'),
    h('p', {}, 'Un jeu. Moins de 8 minutes.'),
    h('div', { class: 'covers', role: 'group', 'aria-label': 'Choisis ta nuit' }, ...covers.map(({ element }) => element)),
    night,
    button({ class: 'go' }, () => onPlay(chosen), 'Jouer'),
    h('fieldset', {},
      h('legend', {}, 'Réglages'),
      toggle('Sans limite de temps', 'Moins de batterie, mais elle ne baisse que quand tu agis.', !settings.timed,
        (checked) => { settings.timed = !checked }),
      toggle('Contraste élevé', 'Noir, blanc, et un jaune franc.', settings.contrast,
        (checked) => { settings.contrast = checked }),
      toggle('Mouvements réduits', 'Plus rien ne bouge.', settings.reducedMotion,
        (checked) => { settings.reducedMotion = checked }),
      toggle('Sons', 'Jamais nécessaires. Tout est sous-titré.', settings.sound,
        (checked) => { settings.sound = checked }),
      toggle('Ouvrir toutes les nuits', 'Dans l\'ordre que tu veux.', settings.allNights,
        (checked) => { settings.allNights = checked }),
    ),
    // Written by the build: there is no such file in development.
    ...(import.meta.env.PROD ? [h('p', { class: 'hint' }, h('a', { href: 'licences.txt' }, 'Licences'))] : []),
  )
  update()
  return page

  function update(): void {
    // Locked again by the settings: back to the last one that is open.
    if (!isOpen(chosen)) chosen = episodes.filter(isOpen).at(-1)!
    covers.forEach((cover, i) => cover.update(isOpen(episodes[i]), episodes[i] === chosen))
    if (told === chosen) return
    // A shorter text must not pull the page down under the finger.
    if (told) page.style.minHeight = `${scrollY + innerHeight}px`
    told = chosen
    night.replaceChildren(
      h('h2', { class: 'sr-only' }, chosen.title),
      ...chosen.intro.map((sentence) => h('p', {}, sentence)),
      h('ul', { class: 'rule' }, ...chosen.rule.map((sentence) => h('li', {}, sentence))),
      h('p', { class: 'hint' }, 'Ouvre les conversations, questionne, vérifie, puis choisis qui rejoindre avant que la barre soit vide. Chaque bouton affiche son prix.'))
  }
}

/** The cover of a night. While it is locked, its drawing has no colour yet and says what opens it. */
function albumCover(episode: Episode, index: number, settings: Settings, onChoose: () => void) {
  const lock = h('span', { class: 'cover-lock' })
  const element = button({ class: 'cover' }, onChoose,
    h('span', { class: 'cover-title' },
      h('small', {}, `Nuit ${index + 1}`), ' ', h('b', {}, episode.title), h('i', { class: 'mark' })),
    ' ', h('span', { class: 'cover-art' }, fromMarkup(episode.look.cover()), lock),
    ' ', h('span', { class: 'cover-seen' }, seenEndings(episode, settings)))
  return {
    element,
    update(isOpen: boolean, isChosen: boolean): void {
      element.setAttribute('aria-pressed', String(isChosen))
      element.setAttribute('aria-disabled', String(!isOpen))
      setText(lock, isOpen ? '' : `Termine la nuit ${index}, bien ou mal, pour ouvrir celle-ci.`)
      lock.hidden = isOpen
    },
  }
}

export function seenEndings({ id, endings }: Episode, settings: Settings): string {
  return `Fins vues : ${settings.endings[id].length} sur ${Object.keys(endings).length}`
}
