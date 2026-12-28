import { button, h } from './dom'
import { dotMatrix } from './dots'
import { applySettings, ENDINGS, saveSettings, type Settings } from './settings'

/** The page before the game. Changes the settings it is given, and saves them. */
export function entryScreen(settings: Settings, onPlay: () => void): HTMLElement {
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
    h('header', { class: 'shelter' },
      h('h1', { class: 'display', tabindex: '-1' }, h('span', { class: 'sr-only' }, 'Bouge pas'), dotMatrix('Bouge\npas', 36)),
      h('div', { class: 'street', 'aria-hidden': 'true' }, h('i', { class: 'bench' })),
    ),
    h('p', { class: 'kind' }, 'Un jeu. Environ 3 minutes.'),
    h('p', {}, 'Tu as raté le dernier bus. Ton téléphone est à 1 %. Deux personnes te disent où aller, et l\'une des deux ment.'),
    h('p', { class: 'rule' }, 'Cinq vérifications. Une seule se trompe. Deux qui concordent font une preuve.'),
    h('p', { class: 'hint' }, 'Chaque bouton affiche son prix en batterie.'),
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
    h('p', { class: 'hint' }, seenEndings(settings)),
  )
}

export function seenEndings({ endings }: Settings): string {
  return `Fins vues : ${endings.length} sur ${ENDINGS.length}`
}
