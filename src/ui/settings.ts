import { EPISODES } from '../episodes'
import type { Ending, EpisodeId } from '../episodes/types'

export interface Settings {
  timed: boolean
  contrast: boolean
  reducedMotion: boolean
  sound: boolean
  /** Every night can be played, whatever was seen. */
  allNights: boolean
  /** Endings already seen in each night, each once. */
  endings: Record<EpisodeId, Ending[]>
}

const STORAGE_KEY = 'jai-plus-de-batterie'

/** Stored values when they make sense, defaults otherwise. */
export function loadSettings(): Settings {
  const stored = readStorage()
  const flag = (name: string, fallback: boolean) =>
    typeof stored[name] === 'boolean' ? stored[name] : fallback
  return {
    timed: flag('timed', true),
    contrast: flag('contrast', matchMedia('(prefers-contrast: more)').matches),
    reducedMotion: flag('reducedMotion', matchMedia('(prefers-reduced-motion: reduce)').matches),
    sound: flag('sound', true),
    allNights: flag('allNights', false),
    endings: readEndings(stored.endings),
  }
}

/** Unknown nights and endings are left out. */
function readEndings(stored: unknown): Settings['endings'] {
  // Before there were several nights, this was the list of the first one.
  const seen = Array.isArray(stored) ? { [EPISODES[0].id]: stored } : Object(stored) as Record<string, unknown>
  return Object.fromEntries(EPISODES.map(({ id, endings }) => {
    const list = Object.hasOwn(seen, id) ? seen[id] : []
    return [id, (Object.keys(endings) as Ending[]).filter((ending) => Array.isArray(list) && list.includes(ending))]
  }))
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Storage is full or blocked: the settings last until the page closes.
  }
}

/** Display settings are read by the style sheet. */
export function applySettings({ contrast, reducedMotion }: Settings): void {
  document.documentElement.toggleAttribute('data-contrast', contrast)
  document.documentElement.toggleAttribute('data-still', reducedMotion)
}

/** The bars of the browser take the colour of the page: white, or black in Éco. */
export function followThemeColour(): void {
  const root = document.documentElement
  const bars = document.querySelector('meta[name="theme-color"]')
  const follow = () => bars?.setAttribute('content', getComputedStyle(root).getPropertyValue('--surface').trim())
  new MutationObserver(follow).observe(root, { attributes: true, attributeFilter: ['data-eco', 'data-contrast'] })
}

function readStorage(): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    return typeof value === 'object' && value !== null ? value as Record<string, unknown> : {}
  } catch {
    return {}
  }
}
