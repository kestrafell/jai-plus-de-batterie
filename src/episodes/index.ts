import { bus } from './bus'
import { coloc } from './coloc'
import { festival } from './festival'
import { surprise } from './surprise'
import type { Episode } from './types'

/** In the order they are played. */
export const EPISODES: readonly Episode[] = [bus, festival, coloc, surprise]
