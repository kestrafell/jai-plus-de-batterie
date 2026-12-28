import { allNights, drawNight, POINTS } from './game/night'
import type { Contact, Night, PointId } from './game/rules'
import { Session, type View } from './game/session'
import { keepForOffline } from './offline'
import type { Line } from './story/story'
import { confrontScreen } from './ui/confront'
import { button, h, ignoreDoubleTaps, setText } from './ui/dom'
import { endScreen } from './ui/end'
import { entryScreen } from './ui/entry'
import { trackHistory } from './ui/history'
import { lockScreen } from './ui/lock'
import { mapScreen } from './ui/map'
import { applySettings, followThemeColour, loadSettings, saveSettings } from './ui/settings'
import { playCaptions, playVibration, startSound } from './ui/sound'
import { parentOf, senderOf, threadScreen, type Screen, type ScreenId, type ThreadId } from './ui/thread'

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
showEntry()
const places = trackHistory({
  onEntry() {
    current?.stop()
    showEntry()
    app.querySelector('h1')!.focus()
  },
  onScreen: (screen) => current?.show(screen),
})

function showEntry(): void {
  app.replaceChildren(entryScreen(settings, () => places.start(play)))
  scrollTo(0, 0)
}

/** « ?nuit=B-L1-L3-I2-121212 » chooses the night, for the tests: who is real, the lie, the odd details, the versions. */
function forcedNight(): Night | undefined {
  const asked = new URLSearchParams(location.search).get('nuit')
  return asked === null ? undefined : allNights().find(({ truth, lie, oddLiar, oddHonest, versions }) =>
    asked === [truth, lie, oddLiar, oddHonest, POINTS.map((point) => versions[point]).join('')].join('-'))
}

function play(): void {
  startSound(settings.sound)
  const session = new Session(forcedNight() ?? drawNight(Math.random), settings.timed)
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
    go: (next: ScreenId) => places.open(next),
  }
  const screens: Record<ScreenId, Screen> = {
    lock: lockScreen(actions),
    leo: threadScreen('leo', actions),
    ines: threadScreen('ines', actions),
    map: mapScreen(actions),
    'confront-leo': confrontScreen('leo', actions),
    'confront-ines': confrontScreen('ines', actions),
  }

  const clock = h('span', { class: 'clock' })
  const level = h('i', { class: 'level' })
  const reserve = h('div', { class: 'reserve', role: 'img' }, level)
  const banner = button({ class: 'banner' }, () => actions.go(bannerScreen))
  const batteryAlert = h('p', { class: 'sr-only', role: 'status' })
  const announcer = h('div', { class: 'sr-only', role: 'log', 'aria-label': 'Nouveaux messages', 'data-announcer': '' })
  const phone = h('div', { class: 'phone' },
    h('div', { class: 'status' }, clock, h('span', { class: 'percent' }, '1 %'), reserve),
    ...Object.values(screens).map(({ element }) => element),
    batteryAlert, announcer)

  let view = session.view()
  let screen: ScreenId = 'lock'
  let bannerScreen: ScreenId = 'lock'
  let acting = false
  let battery = view.state.battery
  /** Lines already handled, then lines already read, per thread. */
  const handled: Record<ThreadId, number> = { leo: 0, ines: 0, nuit: 0, pub: 0 }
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
    view = next
    if (view.state.ending) {
      finish()
      return
    }
    const focused = document.activeElement
    receive()
    render()
    if (mapOpened) actions.go('map')
    else if (focused instanceof HTMLElement && focused !== document.body && !isShown(focused)) screens[screen].dock.focus()
  })

  current = { show, stop }

  function threadIds(): ThreadId[] {
    return Object.keys(view.threads) as ThreadId[]
  }

  function render(): void {
    const { state } = view
    for (const id of screens[screen].reads) read[id] = view.threads[id].length
    const unread = Object.fromEntries(threadIds().map((id) =>
      [id, view.threads[id].slice(read[id]).filter((line) => line.from === id).length])) as Record<ThreadId, number>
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
      announcer.append(...lines.map((line) => h('p', {}, [senderOf(line), line.text].filter(Boolean).join(' : '))))
      // The answer to an accusation: the player is on the way to it.
      if (acting && parentOf(screen) === id) continue
      const message = lines.find(({ from }) => from === id)
      if (message && screen !== 'lock') showBanner(id, message)
    }
    if (buzz) playVibration()
    playCaptions(captions)
  }

  /** Between the title and the messages, so that no button moves. */
  function showBanner(id: ThreadId, message: Line): void {
    bannerScreen = id === 'leo' || id === 'ines' ? id : 'lock'
    banner.replaceChildren(
      h('span', { class: 'banner-new' }, 'Nouveau'), ' ',
      h('b', {}, senderOf(message)), ' ',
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
    const from = screen
    screen = next
    if (next === 'lock' || next === bannerScreen) banner.hidden = true
    // It follows the player from a conversation to its accusation and back.
    else placeBanner()
    // Filled before it shows, so that old messages are not announced as new.
    render()
    for (const [id, { element }] of Object.entries(screens)) element.hidden = id !== next
    screens[next].focus(from)
  }

  function stop(): void {
    current = null
    clearInterval(timer)
    unsubscribe()
    document.removeEventListener('visibilitychange', onVisibility)
    document.documentElement.removeAttribute('data-eco')
  }

  function finish(): void {
    stop()
    places.end()
    const ending = view.state.ending!
    if (!settings.endings.includes(ending)) {
      settings.endings.push(ending)
      saveSettings(settings)
    }
    const end = endScreen(view, settings, () => places.start(play), places.leave)
    app.replaceChildren(end.element)
    scrollTo(0, 0)
    end.focus()
  }
}

/** Not removed, nor inside something hidden or folded. */
function isShown(element: HTMLElement): boolean {
  return element.isConnected && element.getClientRects().length > 0
}
