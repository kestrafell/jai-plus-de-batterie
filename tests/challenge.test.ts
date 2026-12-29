import { expect, test } from 'vitest'
import { EPISODES } from '../src/episodes'
import type { Ending } from '../src/episodes/types'
import { challengeText } from '../src/ui/challenge'

test('the message says how it went', () => {
  expect(challengeText('rentre', 1, 'Le dernier bus')).toMatch(/j'ai réussi la nuit 1, « Le dernier bus »\. Et toi/)
  expect(challengeText('hasard', 2, 'Le festival')).toMatch(/à moitié\. Tu fais mieux/)
  expect(challengeText('vu', 4, 'La surprise')).toMatch(/j'ai raté la nuit 4/)
})

test('it gives nothing away: nobody is named, and two ways to lose read the same', () => {
  EPISODES.forEach((episode, index) => {
    const say = (ending: Ending) => challengeText(ending, index + 1, episode.title)
    expect(say('arnaque')).toBe(say('vu'))
    for (const { name } of episode.contacts) expect(say('rentre')).not.toContain(name)
  })
})
