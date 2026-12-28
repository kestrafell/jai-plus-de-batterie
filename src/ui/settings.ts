import type { Ending } from '../game/rules'

export interface Settings {
  timed: boolean
  contrast: boolean
  reducedMotion: boolean
  sound: boolean
  /** Endings already seen, each once. */
  endings: Ending[]
}

export const ENDING_TITLES: Record<Ending, string> = {
  arnaque: 'Arnaqué',
  rentre: 'Rentré',
  eteint: 'Rentré, éteint',
  hasard: 'Rentré, sans savoir',
  vu: 'Vu',
}
export const ENDINGS = Object.keys(ENDING_TITLES) as Ending[]

const STORAGE_KEY = 'bouge-pas'

/** Stored values when they make sense, defaults otherwise. */
export function loadSettings(): Settings {
  const stored = readStorage()
  const flag = (name: string, fallback: boolean) =>
    typeof stored[name] === 'boolean' ? stored[name] : fallback
  const seen = Array.isArray(stored.endings) ? stored.endings : []
  return {
    timed: flag('timed', true),
    contrast: flag('contrast', matchMedia('(prefers-contrast: more)').matches),
    reducedMotion: flag('reducedMotion', matchMedia('(prefers-reduced-motion: reduce)').matches),
    sound: flag('sound', true),
    endings: ENDINGS.filter((ending) => seen.includes(ending)),
  }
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
