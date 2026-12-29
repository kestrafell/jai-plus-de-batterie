import { isCounted } from '../count'
import { button, h } from './dom'
// Written into the code, so that the game still fits in one file.
import icon from './kestrafell/icone.png?inline'
import logo from './kestrafell/logo.png?inline'

/** What the game is and who makes it, over the entry. */
export function aboutPanel(): { opener: HTMLButtonElement; panel: HTMLDialogElement } {
  const panel = h('dialog', { class: 'about', 'aria-labelledby': 'about-title' },
    h('div', { class: 'page' },
      h('h2', { id: 'about-title' }, 'À propos'),
      h('img', { class: 'about-logo', src: logo, width: '720', height: '167', alt: 'Kestrafell, jeux libres, open games' }),
      h('p', {}, '« J\'ai plus de batterie » est un jeu d\'enquête en quatre nuits. Il te reste 1 % de batterie, et quelqu\'un se trompe, ou ment. Parfois, c\'est toi.'),
      h('p', {}, isCounted()
        ? 'Aucune annonce, aucun achat. Tes réglages et tes fins restent dans ce navigateur. Le site compte seulement les parties de chaque nuit, commencées, réussies ou ratées, sans cookie et sans savoir qui joue.'
        : 'Aucune annonce, aucun achat. Rien n\'est envoyé : tes réglages et tes fins restent dans ce navigateur.'),
      h('p', {}, 'C\'est un jeu libre, sans garantie : tu peux le copier, le modifier et le partager, sous licence GPL 3 ou ultérieure. Seuls le nom et les logos Kestrafell n\'en font pas partie.'),
      // Written by the build: there is no such file in development.
      ...(import.meta.env.PROD ? [h('p', { class: 'hint' }, h('a', { href: 'licences.txt' }, 'Lire les licences'))] : []),
      h('p', { class: 'about-maker' },
        h('img', { src: icon, width: '192', height: '192', alt: '' }),
        h('a', { href: 'https://kestrafell.com/', target: '_blank', rel: 'noopener' }, 'kestrafell.com')),
      h('p', { class: 'hint' }, '© 2026 Kestrafell'),
      button({ class: 'go' }, () => panel.close(), 'Fermer')))
  return { opener: button({ class: 'quiet' }, () => { panel.showModal(); panel.scrollTop = 0 }, 'À propos'), panel }
}
