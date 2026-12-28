/// <reference types="vite/client" />

/**
 * Lets the game start without a network after a first visit. A new version is
 * fetched in the background and shows at the next load, never during a game.
 */
export function keepForOffline(): void {
  if (!import.meta.env.PROD) return
  addEventListener('load', () => void register())
}

async function register(): Promise<void> {
  try {
    const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    // This page has all its files: the version that waits can take over.
    const activate = () => registration.waiting?.postMessage('activate')
    const follow = () => registration.installing?.addEventListener('statechange', activate)
    registration.addEventListener('updatefound', follow)
    follow()
    activate()
  } catch {
    // Refused or missing: the game only needs the network at each visit.
  }
}
