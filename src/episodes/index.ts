import { bus } from './bus'
import { festival } from './festival'
import type { Episode } from './types'

/** In the order they are played. */
export const EPISODES: readonly Episode[] = [bus, festival]
