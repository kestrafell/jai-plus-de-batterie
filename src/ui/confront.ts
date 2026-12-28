import type { Contact, Episode, PointId } from '../episodes/types'
import type { View } from '../game/session'
import { button, cueMore, h, pricedButton, setText } from './dom'
import { bubbleTail, fromMarkup } from './parts'
import { before, contactOf, countAccusations, decorBox, type GameActions, type Screen } from './thread'

/** How much of a screen « Relire » moves. */
const SCREEN_STEP = 0.8

/** One phrase of this person and one fact, sent together. The player's choice stays until the end of the game. */
export function confrontScreen(episode: Episode, who: Contact, actions: GameActions): Screen {
  const { name } = contactOf(episode, who)
  const heading = h('h1', { tabindex: '-1' }, 'Ça ne colle pas')
  const decor = decorBox()
  const phrases = choices(`phrase-${who}`, `Ce ${before('que', name)} t'a dit`, `Rien à lui renvoyer pour l'instant. Pose-lui des questions.`)
  // The same whoever lies: it only looks at what was heard and asked.
  const askMore = h('p', { class: 'ask-more', hidden: '' },
    'Il te reste des questions à lui poser.')
  const facts = choices(`fait-${who}`, 'Ce que tu as trouvé', 'Rien trouvé pour l\'instant. Vérifie quelque chose.')
  const list = h('div', { class: 'scroller', role: 'region', tabindex: '0', 'aria-label': 'Phrases et faits' },
    h('p', { class: 'once' }, `Tu n'as droit qu'à une accusation avec ${name}.`),
    decor.element, phrases.element, askMore, facts.element)

  const phrasePart = previewPart('Phrase', `touche une phrase ${before('de', name)}.`)
  const factPart = previewPart('Fait', 'touche ce qui la contredit.')
  const preview = h('div', { class: 'preview', role: 'group', 'aria-label': 'Ce que tu vas envoyer' },
    phrasePart.element, factPart.element)
  const previewFrame = h('div', { class: 'preview-frame' }, preview)
  cueMore(preview, previewFrame)
  preview.addEventListener('scroll', () => refresh())
  const others = othersBox(episode, who)
  const left = h('p', { class: 'left', hidden: '' })
  const low = h('p', { class: 'low', id: `reste-${who}` })
  const send = pricedButton('send', () => {
    const phrase = phrases.chosen()
    const fact = facts.chosen()
    if (!phrase || !fact) return
    if (!read) {
      readOn()
      refresh()
      return
    }
    if (actions.confront(who, phrase, fact)) actions.go(who)
  })
  send.element.setAttribute('aria-describedby', low.id)
  const foot = h('div', { class: 'foot' }, left, low, send.element)
  const dock = h('div', { class: 'dock', role: 'group', 'aria-label': 'Envoi', tabindex: '-1' }, previewFrame, foot)

  const element = h('section', { class: `screen confront ${who}` },
    h('header', { class: 'top' },
      button({ class: 'back' }, () => actions.go(who), 'Retour'),
      heading,
      h('span', { class: 'detail' }, `Avec ${name}`)),
    list, dock)

  let latest: View | null = null
  /** The pair now chosen, and whether the end of its preview has been in view: nothing is sent before. */
  let pair = ''
  let read = false
  const hold = holdStill(element, list, () => [facts.element, phrases.element], refresh)
  for (const { element: group } of [phrases, facts]) {
    group.addEventListener('change', () => {
      refresh()
      // What the others say comes under the choice: what follows is where it should be.
      hold.note()
      reveal(group.querySelector<HTMLElement>('.choice:has(:checked)')!)
    })
    group.addEventListener('focusin', (event) => reveal((event.target as Element).closest<HTMLElement>('.choice')!))
  }

  /** The preview scrolls in its own box beside the button, or with the lists when it comes after them. */
  const isBeside = () => dock.getClientRects().length > 0

  function isEndInView(): boolean {
    if (preview.getClientRects().length === 0) return false
    const hidden = isBeside()
      ? preview.scrollHeight - preview.scrollTop - preview.clientHeight
      : preview.getBoundingClientRect().bottom - foot.getBoundingClientRect().top
    return hidden <= 4
  }

  /** To the start of the preview, then one screen at a time. */
  function readOn(): void {
    const box = isBeside() ? preview : hold.scroller()
    const height = isBeside() ? preview.clientHeight : foot.getBoundingClientRect().top
    const ahead = isBeside() ? 0 : preview.getBoundingClientRect().top - 8
    // The last line seen stays in view.
    box.scrollTop += ahead > 4 ? ahead : height * SCREEN_STEP
  }

  /** The bottom of the screen may cover a choice that was just made. */
  function reveal(choice: HTMLElement): void {
    // The dock has no box of its own when the text is very large.
    const cover = isBeside() ? dock : foot
    const { top } = choice.getBoundingClientRect()
    const { bottom } = (choice.nextElementSibling === others.element ? others.element : choice).getBoundingClientRect()
    const covered = bottom + 8 - cover.getBoundingClientRect().top
    const room = top - 8 - hold.scroller().getBoundingClientRect().top
    if (covered > 0) hold.scroller().scrollTop += Math.min(covered, Math.max(0, room))
  }

  function refresh(): void {
    if (!latest) return
    const { state, confronting, options } = latest
    const phrase = phrases.chosen()
    const fact = facts.chosen()
    phrasePart.update(phrase && latest.phrases[who].find(({ id }) => id === phrase)?.text)
    factPart.update(fact && latest.facts.find(({ id }) => id === fact)?.text)
    others.update(latest, phrase, phrases.element)
    preview.classList.toggle('ready', Boolean(phrase && fact))

    const { cost, enabled, reason } = confronting[who]
    const missing = phrase ? fact ? undefined : 'Choisis un fait.' : fact ? 'Choisis une phrase.' : 'Choisis une phrase et un fait.'
    if (pair !== `${phrase} ${fact}`) {
      pair = `${phrase} ${fact}`
      read = false
    }
    read ||= !missing && isEndInView()
    if (enabled && !missing && !read) send.update({ text: 'Relire avant d\'envoyer', cost: 0, enabled })
    else send.update({ text: `Envoyer à ${name}`, cost, enabled: enabled && !missing, reason: enabled ? missing : reason })

    const count = countAccusations(episode, latest)
    left.hidden = !count
    if (count) setText(left, count.words)
    const walk = options.find(({ action }) => action.kind === 'leave')
    setText(low, !enabled || !walk || state.battery - cost >= walk.cost ? ''
      : state.battery < walk.cost ? 'Tu n\'as déjà plus de quoi arriver avec un écran allumé.'
        : 'Après ça, tu n\'auras plus de quoi arriver avec un écran allumé.')
    low.hidden = low.textContent === ''
  }

  return {
    element,
    dock,
    reads: [],
    focus() {
      heading.focus({ preventScroll: true })
      hold.back()
    },
    update(view) {
      latest = view
      decor.update(view)
      phrases.add('', view.phrases[who])
      for (const { id, source, text } of view.facts) facts.add(episode.sources.find((known) => known.id === source)!.name, [{ id, text }])
      const said = Object.values(episode.points).filter(({ speaker }) => speaker === who).length
      const heard = view.phrases[who].length
      // Once every phrase is heard, the questions left bring nothing to send back.
      askMore.hidden = heard === 0 || heard === said
        || !view.options.some(({ action }) => action.kind === 'reply' && action.to === who)
      refresh()
      hold.check()
    },
  }
}

/** A list where one text can be chosen. It only grows, in the order things were heard or found. */
function choices(name: string, title: string, empty: string) {
  const shown = new Set<string>()
  const groups = new Map<string, HTMLElement>()
  const none = h('p', { class: 'none' }, empty)
  const heading = h('h2', { id: name }, title)
  const element = h('div', { class: 'choices', role: 'radiogroup', 'aria-labelledby': name }, heading, none)

  const groupOf = (label: string): HTMLElement => {
    let group = groups.get(label)
    if (!group) {
      const id = `${name}-${groups.size}`
      group = label === ''
        ? h('div', { class: 'choice-group' })
        : h('div', { class: 'choice-group', role: 'group', 'aria-labelledby': id }, h('h3', { id }, label))
      groups.set(label, group)
      element.append(group)
    }
    return group
  }

  return {
    element,
    add(label: string, texts: { id: string; text: string }[]): void {
      for (const { id, text } of texts) {
        if (shown.has(id)) continue
        shown.add(id)
        none.hidden = true
        groupOf(label).append(h('label', { class: 'choice' },
          h('input', { type: 'radio', name, value: id }), h('span', {}, text)))
      }
    },
    chosen: (): string | undefined => element.querySelector<HTMLInputElement>(':checked')?.value,
  }
}

/**
 * What the others said on the subject of the chosen phrase, once the player heard it. To read, not to send,
 * and with no word on whether they agree.
 */
function othersBox(episode: Episode, who: Contact) {
  const element = h('div', { class: 'others', id: `autres-${who}` })
  let shown = ''
  const aboutSame = (point: PointId) => episode.facts[episode.points[point].lyingFact].about
    .filter((other) => episode.points[other].speaker !== who)
  return {
    element,
    /** Under the phrase, in the list that holds it. */
    update({ phrases }: View, point: PointId | undefined, list: HTMLElement): void {
      const said = point ? aboutSame(point).flatMap((other) => {
        const { speaker } = episode.points[other]
        return phrases[speaker].filter(({ id }) => id === other).map(({ text }) => ({ speaker, text }))
      }) : []
      const wanted = said.length > 0 ? `${point} ${said.map(({ speaker }) => speaker).join(' ')}` : ''
      if (wanted === shown) return
      shown = wanted
      list.querySelector('[aria-describedby]')?.removeAttribute('aria-describedby')
      element.remove()
      if (!wanted) return
      element.replaceChildren(
        h('p', { class: 'others-title' }, h('b', {}, 'Ce que les autres en disent'), ' ', h('small', {}, 'À lire. Ça ne s\'envoie pas.')),
        ...said.map(({ speaker, text }) => h('p', { class: 'line bubble' },
          fromMarkup(episode.look.portrait(speaker)), fromMarkup(bubbleTail()),
          h('b', { class: 'sender' }, contactOf(episode, speaker).name), ' ', h('span', {}, text))))
      const radio = list.querySelector(':checked')!
      radio.setAttribute('aria-describedby', element.id)
      radio.closest('.choice')!.after(element)
    },
  }
}

/** One half of the message to come, or what to touch to fill it. */
function previewPart(title: string, hint: string) {
  const words = h('span', {})
  const element = h('p', { class: 'part' }, h('b', {}, title), ' ', words)
  return {
    element,
    update(text: string | undefined): void {
      element.classList.toggle('blank', !text)
      setText(words, text ?? hint)
    },
  }
}

/**
 * Keeps the choices under the finger when a banner or a new phrase comes above them.
 * Safari has no scroll anchoring, so the style sheet turns it off and this does it everywhere.
 */
function holdStill(screen: HTMLElement, list: HTMLElement, anchors: () => HTMLElement[], onMove: () => void) {
  /** Where the lists were, and how far the player had scrolled. */
  let noted: { anchor: HTMLElement; top: number; scrolled: number } | null = null
  let place = 0
  // When there is too little height for a list of its own, the whole phone scrolls.
  const scroller = () => (getComputedStyle(list).overflowY === 'visible' ? screen.parentElement! : list)
  const isHidden = () => screen.getClientRects().length === 0
  const note = () => {
    const box = scroller()
    // The facts when they are in sight, otherwise the phrases above them.
    const anchor = anchors().find((candidate) => candidate.getBoundingClientRect().top < box.getBoundingClientRect().bottom)
    noted = anchor ? { anchor, top: anchor.getBoundingClientRect().top, scrolled: box.scrollTop } : null
    place = box.scrollTop
  }
  const onScroll = () => {
    if (isHidden()) return
    note()
    onMove()
  }
  list.addEventListener('scroll', onScroll)
  return {
    scroller,
    note,
    check(): void {
      if (isHidden()) return
      const box = scroller()
      if (noted) {
        const drift = noted.anchor.getBoundingClientRect().top - noted.top + box.scrollTop - noted.scrolled
        if (Math.abs(drift) >= 1) box.scrollTop += drift
      }
      note()
    },
    /** Shown again: where the player left it. */
    back(): void {
      // The same listener is only added once.
      screen.parentElement!.addEventListener('scroll', onScroll)
      scroller().scrollTop = place
      note()
    },
  }
}
