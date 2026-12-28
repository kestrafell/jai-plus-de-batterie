import type { ScreenId } from './thread'

/** What a history entry holds. The entry page holds nothing. */
interface Place {
  /** Steps from the entry page: the lock screen or the end, then a thread or the map. */
  depth: 1 | 2
  game: number
  screen: ScreenId
}

interface Handlers {
  /** The player left the game or its end. */
  onEntry(): void
  onScreen(screen: ScreenId): void
}

/**
 * Makes the phone's Back button work: thread or map, lock screen, entry page.
 * The on-screen « Retour » takes the same way, so both always agree.
 */
export function trackHistory({ onEntry, onScreen }: Handlers) {
  let phase: 'entry' | 'game' | 'end' = 'entry'
  let game = 0
  /** A move was asked and the browser has not answered yet. */
  let moving = false
  let afterMove: (() => void) | null = null

  const place = () => history.state as Place | null

  function move(steps: number): void {
    if (moving) return
    moving = true
    history.go(steps)
  }

  function settle(): void {
    const here = place()
    if (!here) {
      if (phase === 'entry') return
      phase = 'entry'
      onEntry()
    } else if (phase === 'entry') {
      // Forward to an abandoned game: back to the entry page.
      move(-here.depth)
    } else if (here.game !== game || (phase === 'end' && here.depth === 2)) {
      // Forward to a finished game: back to the end, or to the new game.
      move(-1)
    } else if (phase === 'game') {
      onScreen(here.screen)
    }
  }

  addEventListener('popstate', () => {
    moving = false
    settle()
    if (moving) return
    const next = afterMove
    afterMove = null
    next?.()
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
      const here: Place = { depth: 1, game, screen: 'lock' }
      if (phase === 'entry') history.pushState(here, '')
      else history.replaceState(here, '')
      phase = 'game'
      begin()
    },
    /** To a thread or the map. */
    open(screen: ScreenId): void {
      if (moving) return
      const next: Place = { depth: 2, game, screen }
      if (place()?.depth === 2) history.replaceState(next, '')
      else history.pushState(next, '')
      onScreen(screen)
    },
    back: () => move(-1),
    /** The end takes the place of the lock screen. */
    end(): void {
      phase = 'end'
      if (place()?.depth === 2) move(-1)
    },
  }
}
