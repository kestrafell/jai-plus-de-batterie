import type { Contact, Episode, PointId, ThreadId } from '../episodes/types'
import { accusationsLeft } from '../game/rules'
import type { View } from '../game/session'
import type { Line } from '../story/story'
import { button, cueMore, h, offerList, pricedButton, type Offer } from './dom'
import { answerPanel, trustStrip } from './answer'
import { bubbleTail, fromMarkup, type Mood } from './parts'

/** 'lock', 'map', a contact for their conversation, their accusation, or the notebook or the known facts as opened from any of these. */
export type ScreenId = string

const ACCUSATION = 'confront-'
export const accusationOf = (who: Contact): ScreenId => ACCUSATION + who

const NOTEBOOK = 'notebook-'
/** One notebook for the whole night, and one id for each way in: « Retour » goes back there. */
export const notebookOf = (screen: ScreenId): ScreenId => NOTEBOOK + screen

const KNOWN = 'known-'
/** In the same way, one list of the known facts. */
export const knownOf = (screen: ScreenId): ScreenId => KNOWN + screen

/** Where « Retour » leads. */
export function parentOf(screen: ScreenId): ScreenId {
  const prefix = [NOTEBOOK, KNOWN, ACCUSATION].find((start) => screen.startsWith(start))
  return prefix ? screen.slice(prefix.length) : 'lock'
}

export interface GameActions {
  /** Tells whether the action was accepted. */
  act(key: string): boolean
  /** Tells whether the pair was sent. */
  confront(to: Contact, phrase: PointId, fact: string): boolean
  toggleEco(): void
  /** Up to the lock screen or a conversation, this goes back in the history. */
  go(screen: ScreenId): void
  /** To the screen that led to this one. */
  back(): void
  /** To the end, once its last messages are read. */
  finish(): void
}

/** One screen of the phone, built once per game and updated in place. */
export interface Screen {
  element: HTMLElement
  /** Takes the focus when the focused button goes away. */
  dock: HTMLElement
  /** The threads whose messages can be read here. */
  reads: ThreadId[]
  focus(from: ScreenId): void
  update(view: View, unread: Record<ThreadId, number>): void
}

export const contactOf = ({ contacts }: Episode, who: Contact) => contacts.find(({ id }) => id === who)!

/** Whoever writes in this thread, apart from the player: the contact, or the members of the group. */
const writersOf = ({ contacts }: Episode, thread: ThreadId) => {
  const contact = contacts.find(({ id }) => id === thread)
  return contact ? contact.members ?? [contact] : []
}
export const isWrittenIn = (episode: Episode, thread: ThreadId, { from }: Line): boolean =>
  from === thread || writersOf(episode, thread).some(({ id }) => id === from)

/** Empty for the narration, and for a text that already opens with its sender. */
export function senderOf({ contacts, notices }: Episode, { from, text }: Line): string {
  if (from === 'moi') return 'Toi'
  const name = [...contacts, ...contacts.flatMap(({ members = [] }) => members), ...notices].find(({ id }) => id === from)?.name ?? ''
  return text.startsWith(`${name} :`) ? '' : name
}

/** The same away from the conversation: a member of a group comes with its name. */
export function senderIn(episode: Episode, thread: ThreadId, line: Line): string {
  const group = episode.contacts.find(({ id, members }) => id === thread && members)
  return [...(group && line.from !== 'recit' ? [group.name] : []), senderOf(episode, line)].filter(Boolean).join(', ')
}

/** Room above the first new line, for its outline and the face beside it. */
const ABOVE_NEW = 8
/** What a contact writes when accused: the answer, then the closing line. */
const ANSWER_LINES = 2
const SAFE_RETURN_MS = 1000

/** During the game a face says nothing, but for the one who has just accepted or refused an answer in words. */
const MOODS: Partial<Record<NonNullable<Line['beat']>, Mood>> = { accepts: 'smile', refuses: 'doubting' }

/** Adds the lines not shown yet: a thread only grows. */
export function appendLines(episode: Episode, log: HTMLElement, lines: Line[]): void {
  const shown = log.children.length
  // Only what arrives under the player's eyes moves, and Éco never does.
  const arriving = log.getClientRects().length > 0 && !document.documentElement.hasAttribute('data-eco')
  lines.slice(shown).forEach((line, i) => {
    const { from, text, caption, beat } = line
    // Someone's face and name come once, with the first of their messages in a row.
    const first = lines[shown + i - 1]?.from !== from
    // What was just judged has a face of its own.
    const mood = beat && MOODS[beat]
    const sender = senderOf(episode, line)
    const isContact = episode.contacts.some(({ id }) => isWrittenIn(episode, id, line))
    const inBubble = isContact || from === 'moi'
    const element = h('p', { class: `line ${from}${inBubble ? ' bubble' : ''}${first ? ' first' : ''}${beat ? ` ${beat}` : ''}${arriving ? ' arriving' : ''}` },
      ...(first && isContact ? [fromMarkup(episode.look.portrait(from, mood))] : []),
      ...(first && inBubble ? [fromMarkup(bubbleTail())] : []),
      ...(sender ? [h('b', { class: inBubble && (!first || from === 'moi') ? 'sender sr-only' : 'sender' }, sender), ' '] : []),
      h('span', {}, text),
      ...(caption ? [' ', h('small', { class: 'caption' }, caption)] : []),
    )
    // Otherwise it would play again each time the thread is opened.
    for (const end of ['animationend', 'animationcancel']) element.addEventListener(end, () => element.classList.remove('arriving'))
    log.append(element)
  })
}

/** What the night says from the start. It never changes afterwards. */
export function decorBox() {
  const element = h('p', { class: 'recit decor' })
  return {
    element,
    update({ decor }: View) {
      if (!element.hasChildNodes()) element.append(...decor.flatMap(({ text }) => [h('span', {}, text), ' ']))
    },
  }
}

/** The word before a name: whole, cut before a vowel, or melted into the article of a group. */
export const before = (word: 'de' | 'que', name: string): string =>
  word === 'de' && name.startsWith('Le ') ? `du ${name.slice(3)}` : /^[AEIOUYÉÈI]/.test(name) ? `${word.slice(0, -1)}'${name}` : `${word} ${name}`

/** How many accusations are left, in words. Null when there is one for each person: then each conversation says it. */
export function countAccusations(episode: Episode, { state }: View): { left: number; words: string } | null {
  if (episode.ask || episode.accusations >= episode.contacts.length) return null
  const left = accusationsLeft(episode, state)
  return { left, words: episode.words.left[left] }
}

/** The top of a screen about a contact. With a notebook, or a list of what is known, a third thing fits there: the name goes above its detail. */
export function topBar(episode: Episode, actions: GameActions, heading: HTMLElement, detail: string, screen: ScreenId) {
  const back = button({ class: 'back' }, actions.back, 'Retour')
  const small = h('span', { class: 'detail' }, detail)
  const aside = episode.notebook ? { words: 'Carnet', screen: notebookOf(screen) } : episode.ask ? { words: episode.ask.words.known, screen: knownOf(screen) } : null
  if (!aside) return { element: h('header', { class: 'top' }, back, heading, small), notebook: null }
  const notebook = button({ class: 'to-notebook' }, () => actions.go(aside.screen), aside.words)
  return { element: h('header', { class: 'top with-notebook' }, back, h('div', { class: 'names' }, heading, small), notebook), notebook }
}

/** The conversation with a contact, and all that can be done about it. */
export function threadScreen(episode: Episode, who: Contact, actions: GameActions): Screen {
  const { name, detail } = contactOf(episode, who)
  const heading = h('h1', { tabindex: '-1' }, name)
  const log = h('div', { class: 'scroller log', role: 'log', tabindex: '0', 'aria-label': `Messages ${before('de', name)}` })

  const checks = h('div', { class: 'offers' })
  const replies = h('div', { class: 'offers' })
  const accuse = pricedButton('accuse', () => {
    if (accuse.element.getAttribute('aria-disabled') !== 'true') actions.go(accusationOf(who))
  })
  // Its note counts the accusations left: longer than usual.
  accuse.element.classList.toggle('counts', episode.accusations < episode.contacts.length)
  const leave = h('div', { class: 'offers' })
  // Holds the place of the departure, so that nothing moves under the finger.
  const noLeave = h('p', { class: 'no-leave' }, 'Tu ne sais pas encore où aller.')
  const replyList = h('div', { class: 'reply-list' }, replies)
  const replyBox = h('details', { class: 'replies' }, h('summary', {}, episode.ask?.words.chat ?? 'Répondre'),
    h('div', { class: 'reply-window' }, replyList))
  cueMore(replyList, replyBox)
  let acting = false
  const act = (key: string) => {
    acting = true
    const accepted = actions.act(key)
    acting = false
    return accepted
  }
  const updateChecks = offerList(checks, 'check', act)
  const updateReplies = offerList(replies, 'reply', (key) => {
    // A refused reply stays in sight, with its reason.
    const shown = log.children.length
    if (!act(key)) return
    // The messages gain the room of the list: only now is it known what fits.
    replyBox.open = false
    const own = log.children[shown]
    if (own) showAnswer(own as HTMLElement)
  })
  // The one who asks: the answers take the place of the accusation.
  const asks = episode.ask?.by === who
  const trust = asks ? trustStrip(episode) : null
  const panel = asks ? answerPanel(episode, (excuse) => {
    if (resting) return
    // First, so that what comes back has the whole room.
    replyBox.open = false
    if (act(excuse)) restLeave()
  }) : null
  /** After a refusal, the messages have the room, until the player asks for the excuses again. */
  let folded = false
  const another = button({ class: 'write another' }, () => {
    folded = false
    showDock()
    scrollDown()
    panel!.question.focus()
  }, episode.ask?.words.another ?? '')
  const next = button({ class: 'go next' }, () => {
    if (!resting) actions.finish()
  }, episode.ask?.words.next ?? '')
  const updateLeave = offerList(leave, 'leave', (key) => {
    if (!resting) act(key)
  })
  let departures: Offer[] = []
  /** Just back from the accusation. The departure is where « Envoyer » was: one tap too many must not end the night. */
  let resting = false
  let rest = 0
  let latest: View | null = null
  const showLeave = () => {
    updateLeave(departures.map((offer) => ({ ...offer, enabled: offer.enabled && !resting })))
    showDock()
  }
  const restLeave = () => {
    clearTimeout(rest)
    resting = true
    showLeave()
    rest = window.setTimeout(() => {
      resting = false
      showLeave()
    }, SAFE_RETURN_MS)
  }
  const asides = h('div', { class: 'asides' }, checks, replyBox)
  const dock = h('div', { class: 'dock', role: 'group', 'aria-label': 'Actions', tabindex: '-1' },
    ...(episode.ask ? [asides, ...(panel ? [panel.element, leave, another, next] : [])] : [checks, replyBox, accuse.element, leave, noLeave]))
  /** One thing at a time: the end, the way back to the excuses, or everything. */
  const showDock = () => {
    if (!panel || !latest) return
    const isOver = latest.state.ending !== null
    asides.hidden = folded || isOver
    another.hidden = !folded || isOver
    next.hidden = !isOver
    next.setAttribute('aria-disabled', String(resting))
    element.classList.toggle('folded', folded || isOver)
    if (folded || isOver) panel.element.hidden = true
    else panel.update(latest, resting)
    leave.hidden ||= folded || isOver
    top.notebook!.hidden = isOver
  }

  // The log follows its last message, unless the player went up to read.
  let atBottom = true
  let place = 0
  const noteBottom = () => {
    atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 24
    place = log.scrollTop
  }
  const scrollDown = () => {
    log.scrollTop = log.scrollHeight
    noteBottom()
  }
  let height = 0
  log.addEventListener('scroll', () => {
    // Resized since then: the observer below decides, from where the player was before.
    if (log.clientHeight === height) noteBottom()
  })
  new ResizeObserver(() => {
    // Hidden: the place is kept for the way back.
    if (log.clientHeight === 0) return
    height = log.clientHeight
    if (atBottom) scrollDown()
    else noteBottom()
  }).observe(log)
  const topOf = (element: HTMLElement) => element.offsetTop - log.offsetTop - ABOVE_NEW
  /** Lines written when the conversation was last on screen. */
  let seen = 0
  /** Back from the accusation: at the answer when there is one, otherwise where the player was reading. */
  const showReturn = () => {
    const added = [...log.children].slice(seen) as HTMLElement[]
    const sent = added.findIndex((line) => line.matches('.moi'))
    if (sent < 0) {
      if (atBottom) scrollDown()
      else log.scrollTop = place
      return
    }
    const answer = added.slice(sent).find((line) => !line.matches('.moi'))!
    const last = added.slice(added.indexOf(answer)).filter((line) => line.matches(`.${who}`)).slice(0, ANSWER_LINES).at(-1)!
    const end = last.offsetTop + last.offsetHeight + ABOVE_NEW - log.offsetTop
    // All of it when it fits, else its end, and the answer in any case.
    log.scrollTop = Math.min(topOf(answer), Math.max(topOf(added[sent]), end - log.clientHeight))
    noteBottom()
  }
  /** What was said to the player, from its first line if it is too long. Their own line may go. */
  const showAnswer = (own: HTMLElement) => {
    const answer = own.nextElementSibling as HTMLElement | null
    log.scrollTop = Math.min(topOf(answer ?? own), log.scrollHeight - log.clientHeight)
    noteBottom()
  }
  /** What the player asked for shows from its first line. What comes on its own never moves the text being read out of view. */
  const showNew = (first: HTMLElement) => {
    // Not the rectangles: a bubble that pops is smaller at first.
    const start = topOf(first)
    const fits = log.scrollHeight - log.clientHeight <= start
    if (acting && !fits) {
      log.scrollTop = start
      noteBottom()
      // Even a few pixels from the end: the first line of a refusal must not go when the dock changes.
      if (panel) atBottom = false
    } else if (acting || (atBottom && fits)) scrollDown()
    else noteBottom()
  }

  const top = topBar(episode, actions, heading, detail, who)
  const element = h('section', { class: `screen thread ${who}${episode.ask ? ' answering' : ''}` }, top.element, ...(trust ? [trust.element] : []), log, dock)
  const cueLog = episode.ask ? cueMore(log, element) : () => {}
  return {
    element,
    dock,
    reads: [who],
    focus(from) {
      // Whoever comes to write finds the excuses at once.
      folded = false
      showDock()
      if (from === notebookOf(who) || from === knownOf(who)) {
        top.notebook?.focus()
        showReturn()
        seen = log.children.length
        return
      }
      const back = parentOf(from) === who
      if (back) restLeave()
      // After an accusation, the button is of no more use: the reading starts again from the top.
      if (back && accuse.element.getAttribute('aria-disabled') !== 'true') accuse.element.focus()
      else heading.focus()
      if (back) showReturn()
      else scrollDown()
      seen = log.children.length
    },
    update(view) {
      const { threads, options, confronting } = view
      const slipped = (latest?.state.slips.length ?? 0) < view.state.slips.length
      latest = view
      const shown = log.children.length
      appendLines(episode, log, threads[who])
      updateChecks(options.filter((offer) => isCheckOf(episode, offer, who)))
      const answers = options.filter(({ action }) =>
        action.kind === 'reply' && action.to === who)
      updateReplies(answers)
      replyBox.hidden = answers.length === 0
      departures = options.filter(({ action }) => action.kind === 'leave' && action.to === who)
      showLeave()
      trust?.update(view)
      // Only when it is read here.
      if (slipped) folded = log.clientHeight > 0
      showDock()
      noLeave.hidden = departures.length > 0
      const { enabled, reason } = confronting[who]
      // Opening it is free: the price is on the button that sends.
      const count = countAccusations(episode, view)
      const exhausted = count?.left === 0
      accuse.update({ text: 'Ça ne colle pas', cost: 0, enabled, reason: exhausted ? count.words : count && reason ? `${reason}. ${count.words}` : reason },
        count?.words ?? episode.words.invite?.(name))
      // Of a judged answer, what counts is what comes back: the player has just chosen the rest.
      const first = (acting && [...log.children].slice(shown).find((line) => line.matches('.quotes, .accepts'))) || log.children[shown]
      if (first && log.clientHeight > 0) {
        showNew(first as HTMLElement)
        seen = log.children.length
        cueLog()
      }
    },
  }
}

/** Whether this opens a source of this conversation. Without one, the map, which is opened from the lock screen. */
export function isCheckOf({ sources }: Episode, { action }: Offer, who?: Contact): boolean {
  return action.kind === 'check' && sources.find(({ id }) => id === action.id)!.thread === who
}
