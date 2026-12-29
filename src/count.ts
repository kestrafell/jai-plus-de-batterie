import type { Ending } from './episodes/types'

const COUNTER = 'https://kestrafell.com/parties/plus.php'

/** Only where Kestrafell publishes the game, and never for a browser that asks not to be tracked. A copy hosted elsewhere sends nothing. */
export function isCounted(
  { protocol, hostname }: Pick<Location, 'protocol' | 'hostname'> = location,
  { doNotTrack, globalPrivacyControl }: { doNotTrack?: string | null; globalPrivacyControl?: boolean } = navigator,
): boolean {
  return /^https?:$/.test(protocol) && /^((www\.)?kestrafell\.com|kestrafell\.github\.io)$/.test(hostname)
    && !globalPrivacyControl && doNotTrack !== '1'
}

export function outcomeOf(ending: Ending): 'reussi' | 'moitie' | 'rate' {
  if (ending === 'hasard') return 'moitie'
  return ending === 'rentre' || ending === 'eteint' ? 'reussi' : 'rate'
}

/** Adds one to an anonymous total: which night, and what happened. No cookie, nothing about the player. */
export function count(what: 'debut' | ReturnType<typeof outcomeOf>, night: number): void {
  if (!isCounted()) return
  const body = new URLSearchParams({ j: 'jai-plus-de-batterie', q: what, m: String(night) })
  // The game goes on whatever becomes of it, without a network too.
  fetch(COUNTER, { method: 'POST', body, credentials: 'omit', keepalive: true }).catch(() => {})
}
