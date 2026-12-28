import { parentOf, type ScreenId } from './thread'

/** What a history entry holds. The entry page holds nothing. */
interface Place {
  /** Steps from the entry page: the lock screen or the end, a thread or the map, an accusation. */
  depth: number
  game: number
  screen: ScreenId
}

interface Handlers {
  /** The player left the game or its end. */
  onEntry(): void
  onScreen(screen: ScreenId): void
}

/** How long the browser has to answer a move. Previews inside an app may never do it. */
const ANSWER_MS = 700

const depthOf = (screen: ScreenId): number => (screen === 'lock' ? 1 : 1 + depthOf(parentOf(screen)))

/**
 * Makes the phone's Back button work: accusation, thread or map, lock screen, entry page.
 * The on-screen « Retour » takes the same way, so both always agree.
 * Where the browser ignores or refuses it, « Retour » works without the history.
 */
export function trackHistory({ onEntry, onScreen }: Handlers) {
  let phase: 'entry' | 'game' | 'end' = 'entry'
  let game = 0
  /** A move was asked and the browser has not answered yet. */
  let moving = false
  let afterMove: (() => void) | null = null
  /** The screen asked for, when the move leads to its depth but maybe not to it. */
  let wanted: ScreenId | null = null
  /** The browser left a move unanswered: no use waiting for the next one. */
  let deaf = false
  let unanswered: ReturnType<typeof setTimeout> | undefined
  /** Where the player is. The history only follows. */
  let here = history.state as Place | null

  function put(next: Place | null, how: 'pushState' | 'replaceState'): void {
    here = next
    try {
      history[how](next, '')
    } catch {
      // Refused: the phone's Back button leaves the game, all the rest works.
    }
  }

  function move(steps: number): void {
    if (moving || !here) return
    const { game } = here
    const depth = here.depth + steps
    let screen = here.screen
    while (depth > 0 && depthOf(screen) > depth) screen = parentOf(screen)
    const arrive = () => {
      deaf = true
      put(depth > 0 ? { depth, game, screen } : null, 'replaceState')
      settled()
    }
    if (deaf) {
      arrive()
      return
    }
    moving = true
    unanswered = setTimeout(arrive, ANSWER_MS)
    try {
      history.go(steps)
    } catch {
      clearTimeout(unanswered)
      arrive()
    }
  }

  function settled(): void {
    moving = false
    settle()
    if (moving) return
    const next = afterMove
    afterMove = null
    next?.()
  }

  function settle(): void {
    if (!here) {
      if (phase === 'entry') return
      phase = 'entry'
      onEntry()
    } else if (phase === 'entry') {
      // Forward to an abandoned game: back to the entry page.
      move(-here.depth)
    } else if (here.game !== game || (phase === 'end' && here.depth > 1)) {
      // Forward to a finished game: back to the end, or to the new game.
      move(-1)
    } else if (phase === 'game') {
      const screen = wanted ?? here.screen
      wanted = null
      if (screen !== here.screen) put({ depth: depthOf(screen), game, screen }, 'replaceState')
      onScreen(screen)
    }
  }

  addEventListener('popstate', () => {
    clearTimeout(unanswered)
    deaf = false
    const before = here
    here = history.state as Place | null
    // An answer that comes late leads where the player already is.
    const late = !moving && here?.game === before?.game && here?.screen === before?.screen
    if (!late) settled()
  })
  // A reload keeps the entries of a game that is gone.
  settle()

  return {
    /** Calls begin once the new game has its place, at once unless a move is under way. */
    start(begin: () => void): void {
      if (moving) {
        afterMove = () => this.start(begin)
        return
      }
      // Not Math.random: the entries outlive a reload, and tests replace it.
      game = crypto.getRandomValues(new Uint32Array(1))[0]
      put({ depth: 1, game, screen: 'lock' }, phase === 'entry' ? 'pushState' : 'replaceState')
      phase = 'game'
      wanted = null
      begin()
    },
    /** To any screen of the phone. Going up takes the way of the Back button. */
    open(screen: ScreenId): void {
      if (moving) return
      const depth = depthOf(screen)
      const from = here?.depth ?? 1
      if (depth < from) {
        wanted = screen
        move(depth - from)
        return
      }
      put({ depth, game, screen }, depth === from ? 'replaceState' : 'pushState')
      onScreen(screen)
    },
    /** From the end to the entry page. */
    leave: () => move(-1),
    /** The end takes the place of the lock screen. */
    end(): void {
      phase = 'end'
      if (here && here.depth > 1) move(1 - here.depth)
    },
  }
}
