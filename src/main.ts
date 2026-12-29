import { count, outcomeOf } from './count'
import { EPISODES } from './episodes'
import type { Contact, Episode, EpisodeId, PointId, ThreadId } from './episodes/types'
import { otherFlavour } from './game/night'
import { Session } from './game/session'
import { keepForOffline } from './offline'
import type { Line } from './story/story'
import { confrontScreen } from './ui/confront'
import { button, h, ignoreDoubleTaps, setText } from './ui/dom'
import { endScreen } from './ui/end'
import { entryScreen } from './ui/entry'
import { trackHistory } from './ui/history'
import { knownScreen } from './ui/known'
import { lockScreen } from './ui/lock'
import { mapScreen } from './ui/map'
import { notebookScreen } from './ui/notebook'
import { applySettings, followThemeColour, loadSettings, saveSettings } from './ui/settings'
import { playCaptions, playVibration, startSound, stopSound } from './ui/sound'
import { accusationOf, isWrittenIn, knownOf, notebookOf, parentOf, senderIn, threadScreen, type Screen, type ScreenId } from './ui/thread'

const TITLE = 'J\'ai plus de batterie'
const TICK_MS = 250
/** The reserve is announced when it falls to each of these. */
const BATTERY_ALERTS = [50, 25, 10]

// First, so that a fault further down cannot keep a repaired version away.
keepForOffline()

const app = document.getElementById('app')!
const settings = loadSettings()
followThemeColour()
applySettings(settings)
ignoreDoubleTaps(app)

/** The game being played, if any. */
let current: { show(screen: ScreenId): void; stop(): void } | null = null
/** The night the entry page shows first, until the page closes: the one played last, or the one just opened. */
let preferred: Episode | null = null
/** The jokes of the last game of each episode, until the page closes. */
const lastFlavours = new Map<EpisodeId, number>()
showEntry()
const places = trackHistory({
  onEntry() {
    current?.stop()
    stopSound()
    showEntry()
    app.querySelector('h1')!.focus()
  },
  onScreen: (screen) => current?.show(screen),
})

/** « ?nuit= » chooses the night, for the tests. Each episode has its own codes. */
function askedCode(): string {
  return new URLSearchParams(location.search).get('nuit') ?? ''
}

function askedEpisode(): Episode | undefined {
  return EPISODES.find((episode) => episode.parseNight(askedCode()))
}

function seen(episode: Episode): boolean {
  return settings.endings[episode.id].length > 0
}

/** An ending of the night before opens a night, whatever that ending. A code opens its own, for the tests. */
function isOpen(episode: Episode): boolean {
  const before = EPISODES[EPISODES.indexOf(episode) - 1]
  return !before || settings.allNights || seen(before) || seen(episode) || episode === askedEpisode()
}

function showEntry(): void {
  document.title = TITLE
  const open = EPISODES.filter(isOpen)
  const toDiscover = open.filter((episode) => !seen(episode))
  const lastSeen = open.map(seen).lastIndexOf(true)
  app.replaceChildren(entryScreen({
    episodes: EPISODES,
    settings,
    // The one just played, otherwise the next to discover: after the last one played, even by someone who skipped one.
    first: preferred ?? askedEpisode() ?? toDiscover.find((episode) => open.indexOf(episode) > lastSeen) ?? toDiscover[0] ?? open.at(-1)!,
    isOpen,
    onPlay: (episode) => places.start(() => play(episode)),
  }))
  scrollTo(0, 0)
}

function play(episode: Episode): void {
  preferred = episode
  // After the new place in the history, which keeps this name.
  document.title = `${TITLE} : ${episode.title}`.replace(' :', '\u00a0:')
  startSound(settings.sound)
  const asked = episode.parseNight(askedCode())
  const night = asked ?? episode.drawNight(Math.random)
  // Two games in a row never have the same jokes, unless the code asks for them.
  if (!asked && night.flavour === lastFlavours.get(episode.id)) night.flavour = otherFlavour(night.flavour, Math.random)
  lastFlavours.set(episode.id, night.flavour)
  const session = new Session(episode, night, settings.timed)
  const number = EPISODES.indexOf(episode) + 1
  // A chosen night is a test.
  if (!asked) count('debut', number)
  const actions = {
    act(key: string) {
      const before = view
      acting = true
      session.act(key)
      acting = false
      return view !== before
    },
    confront(to: Contact, phrase: PointId, fact: string) {
      acting = true
      const sent = session.confront(to, phrase, fact)
      acting = false
      return sent
    },
    toggleEco: () => session.toggleEco(),
    go: (next: ScreenId) => (isOver ? finish() : places.open(next)),
    back: () => actions.go(parentOf(screen)),
    finish,
  }
  const screens: Record<ScreenId, Screen> = {
    lock: lockScreen(episode, night.flavour, actions),
    ...Object.fromEntries(episode.contacts.map(({ id }) => [id, threadScreen(episode, id, actions)])),
    map: mapScreen(episode, actions),
    // Where the player is the one who gets checked, nobody can be accused.
    ...(episode.ask ? {} : Object.fromEntries(episode.contacts.map(({ id }) => [accusationOf(id), confrontScreen(episode, id, actions)]))),
  }
  if (episode.ask) {
    const known = knownScreen(episode, actions)
    for (const { id } of episode.contacts) screens[knownOf(id)] = known
  }
  if (episode.notebook) {
    const notebook = notebookScreen(episode, episode.notebook(night), actions)
    for (const id of ['lock', ...episode.contacts.flatMap((contact) => [contact.id, accusationOf(contact.id)])]) screens[notebookOf(id)] = notebook
  }

  const clock = h('span', { class: 'clock' })
  const level = h('i', { class: 'level' })
  const reserve = h('div', { class: 'reserve', role: 'img' }, level)
  const banner = button({ class: 'banner' }, () => actions.go(bannerScreen))
  const batteryAlert = h('p', { class: 'sr-only', role: 'status' })
  const announcer = h('div', { class: 'sr-only', role: 'log', 'aria-label': 'Nouveaux messages', 'data-announcer': '' })
  const phone = h('div', { class: 'phone' },
    h('div', { class: 'status' }, clock, h('span', { class: 'percent' }, '1 %'), reserve),
    ...new Set(Object.values(screens).map(({ element }) => element)),
    batteryAlert, announcer)

  let view = session.view()
  let screen: ScreenId = 'lock'
  let bannerScreen: ScreenId = 'lock'
  let acting = false
  /** The last answer was refused: the night is over, but the player is still reading why. */
  let isOver = false
  const next = EPISODES[EPISODES.indexOf(episode) + 1]
  /** Whether this game has opened the next night. */
  let opens = false
  /** « record » runs twice when the night ends on a refused answer. */
  let isCounted = false
  let battery = view.state.battery
  /** Lines already handled, then lines already read, per thread. */
  const handled: Record<ThreadId, number> = Object.fromEntries(threadIds().map((id) => [id, 0]))
  const read: Record<ThreadId, number> = { ...handled }

  // The first message is on screen from the start: nothing to announce.
  for (const id of threadIds()) handled[id] = view.threads[id].length
  banner.hidden = true
  render()
  app.replaceChildren(phone)
  scrollTo(0, 0)
  show('lock')

  let last = performance.now()
  const timer = setInterval(() => {
    const now = performance.now()
    session.advance((now - last) / 1000)
    last = now
  }, TICK_MS)
  const onVisibility = () => {
    if (document.hidden) {
      session.pause()
    } else {
      last = performance.now()
      session.resume()
    }
  }
  document.addEventListener('visibilitychange', onVisibility)

  const unsubscribe = session.subscribe((next) => {
    const mapOpened = view.map.length === 0 && next.map.length > 0
    const refused = next.clashes.length > view.clashes.length
    view = next
    if (view.state.ending && refused && screen === episode.ask!.by) {
      isOver = true
      record()
    }
    else if (view.state.ending) {
      finish()
      return
    }
    const focused = document.activeElement
    receive()
    render()
    if (isOver) banner.hidden = true
    if (mapOpened) actions.go('map')
    else if (focused instanceof HTMLElement && focused !== document.body && !isShown(focused)) screens[screen].dock.focus()
  })

  current = { show, stop }

  function threadIds(): ThreadId[] {
    return Object.keys(view.threads)
  }

  function render(): void {
    const { state } = view
    for (const id of screens[screen].reads) read[id] = view.threads[id].length
    const unread = Object.fromEntries(threadIds().map((id) =>
      [id, view.threads[id].slice(read[id]).filter((line) => isWrittenIn(episode, id, line)).length]))
    document.documentElement.toggleAttribute('data-eco', state.eco)
    setText(clock, view.clock)
    const left = Math.floor(state.battery)
    level.style.width = `${left}%`
    reserve.setAttribute('aria-label', `Réserve\u00a0: ${left} sur 100`)
    const crossed = BATTERY_ALERTS.some((alert) => battery > alert && state.battery <= alert)
    if (crossed) setText(batteryAlert, `Batterie : il reste ${left} sur 100.`)
    battery = state.battery
    screens[screen].update(view, unread)
  }

  /** Announces what was written since last time, with its sounds. */
  function receive(): void {
    let buzz = false
    const captions: string[] = []
    for (const id of threadIds()) {
      const lines = view.threads[id].slice(handled[id])
      handled[id] = view.threads[id].length
      if (lines.length === 0) continue
      const readHere = screens[screen].reads.includes(id)
      if (!acting || !(readHere || parentOf(screen) === id)) buzz = true
      captions.push(...lines.flatMap(({ caption }) => caption ?? []))
      if (readHere) continue
      announcer.append(...lines.map((line) => h('p', {}, [senderIn(episode, id, line), line.text].filter(Boolean).join(' : '))))
      // The answer to an accusation: the player is on the way to it.
      if (acting && parentOf(screen) === id) continue
      const message = lines.find((line) => isWrittenIn(episode, id, line))
      if (message && screen !== 'lock') showBanner(id, message)
    }
    if (buzz) playVibration()
    playCaptions(captions)
  }

  /** Between the title and the messages, so that no button moves. */
  function showBanner(id: ThreadId, message: Line): void {
    bannerScreen = episode.contacts.some((contact) => contact.id === id) ? id : 'lock'
    banner.replaceChildren(
      h('span', { class: 'banner-new' }, 'Nouveau'), ' ',
      h('b', {}, senderIn(episode, id, message)), ' ',
      h('span', { class: 'banner-text' }, message.text))
    placeBanner()
    banner.hidden = false
  }

  function placeBanner(): void {
    // Moving it would take the focus away from it.
    const title = screens[screen].element.querySelector('.top')
    if (title && title.nextElementSibling !== banner) title.after(banner)
  }

  function show(next: ScreenId): void {
    if (isOver && next !== screen) {
      finish()
      return
    }
    const from = screen
    screen = next
    if (next === 'lock' || next === bannerScreen) banner.hidden = true
    // It follows the player from a conversation to its accusation and back.
    else placeBanner()
    // Filled before it shows, so that old messages are not announced as new.
    render()
    for (const { element } of Object.values(screens)) element.hidden = element !== screens[next].element
    screens[next].focus(from)
  }

  function stop(): void {
    current = null
    clearInterval(timer)
    unsubscribe()
    document.removeEventListener('visibilitychange', onVisibility)
    document.documentElement.removeAttribute('data-eco')
  }

  /** Keeps the ending as soon as the night is over: the player may close the page before « La suite ». */
  function record(): void {
    const ending = view.state.ending!
    if (!asked && !isCounted) count(outcomeOf(ending), number)
    isCounted = true
    const known = settings.endings[episode.id]
    if (known.includes(ending)) return
    opens = next !== undefined && !isOpen(next)
    known.push(ending)
    saveSettings(settings)
  }

  function finish(): void {
    stop()
    places.end()
    record()
    const end = endScreen(episode, view, settings, {
      onReplay: () => places.start(() => play(episode)),
      onHome: places.leave,
      number,
      ...(opens ? {
        opened: {
          number: EPISODES.indexOf(next) + 1,
          onSee() {
            preferred = next
            places.leave()
          },
        },
      } : {}),
    })
    app.replaceChildren(end.element)
    scrollTo(0, 0)
    end.focus()
  }
}

/** Not removed, nor inside something hidden or folded. */
function isShown(element: HTMLElement): boolean {
  return element.isConnected && element.getClientRects().length > 0
}
