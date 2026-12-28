import { expect, it } from 'vitest'
import { MATCHERS, MATCHER_LIMITS, play } from './players'

// Trying everything must not replace thinking. One file per mode, so that they run at the same time.
it.each(MATCHER_LIMITS)('timed, sending %s: proof and home in at most %d of the nights', (which, limit) => {
  expect(play(MATCHERS[which], true, 3).both).toBeLessThanOrEqual(limit)
})
