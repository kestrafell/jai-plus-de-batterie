import { expect, it } from 'vitest'
import { bus } from '../src/episodes/bus'
import { MATCHERS, MATCHER_LIMIT } from './bus-players'
import { play } from './players'

// Trying everything must not replace thinking. One file per mode, so that they run at the same time.
it.each(Object.entries(MATCHERS))('untimed, sending %s rarely brings home with a proof', (_which, matcher) => {
  expect(play(bus, matcher, false, 3).both).toBeLessThanOrEqual(MATCHER_LIMIT)
})
