/** The seven friends: each has the same face and the same clothes every night. */
import {
  FACE, disc, features, line, person, shape, type Arm, type Colour, type Mood, type Person,
} from '../ui/parts'

// ---------- Faces. The chin is on (0, 0) ----------

export const bobbleHat = () =>
  disc('paper', 0, -72, 7)
  + shape('hat', 'M-24 -38C-24 -58 -13 -67 0 -67S24 -58 24 -38z')
  + shape('paper', 'M-26 -43C-12 -48 12 -48 26 -43C28 -39 28 -35 26 -31C12 -36 -12 -36 -26 -31C-28 -35 -28 -39 -26 -43z')

const longHair = () => shape('hair', 'M-30 8C-25 0 -31 -20 -30 -38C-29 -58 -16 -69 0 -69S29 -58 30 -38C31 -20 25 0 30 8C23 12 14 9 9 4H-9C-14 9 -23 12 -30 8z')

export const leoHead = (mood: Mood = 'flat', look = 0) =>
  disc('light-skin', -19, -21, 4.5) + disc('light-skin', 19, -21, 4.5)
  + shape('light-skin', FACE) + features(mood, look) + bobbleHat()

export const inesHead = (mood: Mood = 'flat', look = 0) =>
  longHair() + shape('dark-skin', FACE) + features(mood, look)
  + shape('lamp', 'M11 -53l11 6l-3 6l-11 -6z')

/** Hair to the chin and two buns. */
export const zoeHead = (mood: Mood = 'flat', look = 0) =>
  disc('red', -20, -63, 11) + disc('red', 20, -63, 11)
  + shape('red', 'M-24 0C-33 -10 -31 -30 -28 -42C-24 -56 -13 -62 0 -62S24 -56 28 -42C31 -30 33 -10 24 0C18 3 13 1 10 -3H-10C-13 1 -18 3 -24 0z')
  + shape('light-skin', 'M-19 -36C-8 -38 6 -42 13 -48C14 -42 16 -38 19 -36C19 -10 12 0 0 0S-19 -10 -19 -36z')
  + features(mood, look)

/** His mother has the same. */
export const karimCap = () =>
  shape('sky', 'M-23 -36C-25 -58 -13 -67 0 -67S25 -58 23 -36z') + line('M0 -67v-2')
  + shape('sky', 'M-24 -40C-14 -46 14 -46 24 -40C30 -34 28 -29 22 -30C10 -34 -10 -34 -22 -30C-28 -29 -30 -34 -24 -40z')

/** A cap, and a beard under the chin that leaves the mouth clear. */
export const karimHead = (mood: Mood = 'flat', look = 0) =>
  disc('dark-skin', -20, -20, 4.5) + disc('dark-skin', 20, -20, 4.5)
  + shape('ink', 'M-19 -24C-21 -4 -13 9 0 9S21 -4 19 -24z')
  + shape('dark-skin', 'M-19 -36H19C19 -10 12 -2 0 -2S-19 -10 -19 -36z')
  + features(mood, look)
  + karimCap()

/** Fair hair that nobody combed. */
export const maloHead = (mood: Mood = 'flat', look = 0) =>
  disc('light-skin', -19, -21, 4.5) + disc('light-skin', 19, -21, 4.5)
  // The forehead goes up behind the fringe.
  + shape('light-skin', 'M-19 -36V-44H19V-36C19 -10 12 0 0 0S-19 -10 -19 -36z') + features(mood, look)
  + shape('pale', 'M-22 -28L-29 -34L-24 -40L-32 -50L-22 -52L-25 -66L-11 -60L-5 -74L4 -62L18 -71L18 -57L31 -57L24 -45L31 -38L22 -28C20 -34 17 -37 13 -39L7 -33L1 -40L-6 -33L-12 -39C-17 -37 -20 -34 -22 -28z')

/** A straight fringe, round glasses, and a bun held by a pencil. */
export const jeanneHead = (mood: Mood = 'flat', look = 0) =>
  line('M-15 -76L15 -62') + disc('hair', 0, -67, 10)
  + shape('hair', 'M-26 -8C-29 -24 -28 -40 -24 -48C-19 -58 -10 -61 0 -61S19 -58 24 -48C28 -40 29 -24 26 -8L15 -6H-15z')
  + shape('light-skin', 'M-19 -36H19C19 -10 12 0 0 0S-19 -10 -19 -36z')
  + shape('hair', 'M-21 -35V-46H21V-35z')
  + `<g transform="translate(${look} 0)">${disc('paper', -8.5, -20, 7.5) + disc('paper', 8.5, -20, 7.5)}</g>` + features(mood, look)

/** A cloud of curls. */
export const idrissHead = (mood: Mood = 'flat', look = 0) =>
  shape('ink', 'M-20 -14C-30 -14 -33 -26 -28 -33C-35 -42 -29 -54 -21 -54C-20 -66 -8 -71 0 -64C8 -71 20 -66 21 -54C29 -54 35 -42 28 -33C33 -26 30 -14 20 -14z')
  + shape('dark-skin', 'M-18 -30C-15 -39 -7 -41 0 -40C7 -41 15 -39 18 -30C19 -10 12 0 0 0S-19 -10 -18 -30z') + features(mood, look)
  + disc('lamp', -20, -13, 3.5)

// ---------- People. They stand on (0, 0) ----------

interface Friend {
  head(mood?: Mood, look?: number): string
  coat: Colour
  skin: Colour
  /** Drawn on the coat. */
  pattern?: string
}

export const FRIENDS = {
  leo: { head: leoHead, coat: 'sky', skin: 'light-skin' },
  ines: { head: inesHead, coat: 'red', skin: 'dark-skin' },
  zoe: { head: zoeHead, coat: 'sky', skin: 'light-skin' },
  karim: { head: karimHead, coat: 'red', skin: 'dark-skin' },
  malo: { head: maloHead, coat: 'sky', skin: 'light-skin' },
  jeanne: { head: jeanneHead, coat: 'red', skin: 'light-skin', pattern: line('M0 -68V-30') },
  idriss: { head: idrissHead, coat: 'paper', skin: 'dark-skin', pattern: line('M-22 -44C-8 -40 8 -40 22 -44') },
} satisfies Record<string, Friend>
export type FriendId = keyof typeof FRIENDS

export function friend(who: FriendId, arms: Arm[], mood: Mood, look = 0, more: Partial<Person> = {}): string {
  const { head, ...clothes }: Friend = FRIENDS[who]
  return person({ ...clothes, head: head(mood, look), arms, ...more })
}
