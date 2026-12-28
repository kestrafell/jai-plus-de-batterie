import type { Episode } from '../episodes/types'
import { button, h } from './dom'
import { fromMarkup } from './parts'
import { applySettings, saveSettings, type Settings } from './settings'

/** The page before the game. Changes the settings it is given, and saves them. */
export function entryScreen(episode: Episode, settings: Settings, onPlay: () => void): HTMLElement {
  const toggle = (title: string, detail: string, checked: boolean, set: (checked: boolean) => void) => {
    const box = h('input', { type: 'checkbox' })
    box.checked = checked
    box.addEventListener('change', () => {
      set(box.checked)
      applySettings(settings)
      saveSettings(settings)
    })
    return h('label', { class: 'setting' }, box, h('span', {}, h('b', {}, title), ' ', h('small', {}, detail)))
  }

  return h('div', { class: 'page entry' },
    fromMarkup(episode.look.scene()),
    h('h1', { tabindex: '-1' }, 'Bouge pas'),
    h('p', {}, 'Un jeu. Moins de 8 minutes.'),
    ...episode.intro.map((sentence) => h('p', {}, sentence)),
    h('ul', { class: 'rule' }, ...episode.rule.map((sentence) => h('li', {}, sentence))),
    h('p', { class: 'hint' }, 'Ouvre les conversations, questionne, vérifie, puis choisis qui rejoindre avant que la barre soit vide. Chaque bouton affiche son prix.'),
    button({ class: 'go' }, onPlay, 'Jouer'),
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
    ),
    h('p', { class: 'hint' }, seenEndings(episode, settings)),
    // Written by the build: there is no such file in development.
    ...(import.meta.env.PROD ? [h('p', { class: 'hint' }, h('a', { href: 'licences.txt' }, 'Licences'))] : []),
  )
}

export function seenEndings({ id, endings }: Episode, settings: Settings): string {
  return `Fins vues : ${settings.endings[id].length} sur ${Object.keys(endings).length}`
}
