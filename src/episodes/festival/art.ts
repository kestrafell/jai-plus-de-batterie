/** All the drawings of this night. People stand on (0, 0); heads have their chin there. */
import type { Contact, Ending } from '../types'
import type { Plan, Ride } from './map'
import {
  FACE, FACE_BOX, LEFT_SHOULDER, LETTER_P, RIGHT_SHOULDER, armDown, at, cloud, disc, drawing, features, label, limb, line,
  lookingAtPhone, moon, panel, patch, person, phone, player, puddle, shape, sign, sky, snores, stripes, wheel, wondering,
  type Arm, type Colour, type Mood, type Person,
} from '../../ui/parts'

const turned = (x: number, y: number, degrees: number, part: string) =>
  `<g transform="translate(${x} ${y}) rotate(${degrees})">${part}</g>`

// ---------- Faces ----------

/** Hair to the chin and two buns. */
const zoeHead = (mood: Mood = 'flat', look = 0) =>
  disc('red', -20, -63, 11) + disc('red', 20, -63, 11)
  + shape('red', 'M-24 0C-33 -10 -31 -30 -28 -42C-24 -56 -13 -62 0 -62S24 -56 28 -42C31 -30 33 -10 24 0C18 3 13 1 10 -3H-10C-13 1 -18 3 -24 0z')
  + shape('light-skin', 'M-19 -36C-8 -38 6 -42 13 -48C14 -42 16 -38 19 -36C19 -10 12 0 0 0S-19 -10 -19 -36z')
  + features(mood, look)

/** A cap, and a beard under the chin that leaves the mouth clear. */
const karimHead = (mood: Mood = 'flat', look = 0) =>
  disc('dark-skin', -20, -20, 4.5) + disc('dark-skin', 20, -20, 4.5)
  + shape('ink', 'M-19 -24C-21 -4 -13 9 0 9S21 -4 19 -24z')
  + shape('dark-skin', 'M-19 -36H19C19 -10 12 -2 0 -2S-19 -10 -19 -36z')
  + features(mood, look)
  + shape('sky', 'M-23 -36C-25 -58 -13 -67 0 -67S25 -58 23 -36z') + line('M0 -67v-2')
  + shape('sky', 'M-24 -40C-14 -46 14 -46 24 -40C30 -34 28 -29 22 -30C10 -34 -10 -34 -22 -30C-28 -29 -30 -34 -24 -40z')

/** An account has no head: the megaphone it speaks through. */
const megaphone = () => turned(0, -28, -7,
  shape('ink', 'M-17 8L-12 36H-1L-4 10z')
  + shape('red', 'M-32 -12H-21V12H-32z')
  + shape('paper', 'M-22 -13L22 -34V34L-22 13z')
  + '<ellipse class="red" cx="23" cy="0" rx="8" ry="35"/><ellipse class="ink" cx="25" cy="0" rx="3" ry="22"/>'
  + at(0, 14, features('flat')))

const HEADS: Record<Contact, () => string> = { zoe: () => zoeHead(), karim: () => karimHead(), info: megaphone }

/** During the game, the three have the same eyes and the same mouth. */
export const portrait = (who: Contact) => drawing('face', FACE_BOX, HEADS[who]())

// ---------- People ----------

type Look = Partial<Person>

const camper = (arms: Arm[], mood: Mood | null, look = 0, more: Look = {}) => player(arms, mood, look, { boots: 'red', ...more })
const zoe = (arms: Arm[], mood: Mood, look = 0, more: Look = {}) =>
  person({ head: zoeHead(mood, look), coat: 'sky', skin: 'light-skin', arms, ...more })
const karim = (arms: Arm[], mood: Mood, look = 0, more: Look = {}) =>
  person({ head: karimHead(mood, look), coat: 'red', skin: 'dark-skin', arms, ...more })

/** The one who types the messages of the account, by hand. */
const clerk = (arms: Arm[], mood: Mood, look = 0) => person({
  coat: 'pale', skin: 'dark-skin', arms, boots: 'ink',
  pattern: line('M-23 -44C-9 -40 9 -40 23 -44M-24 -36C-9 -32 9 -32 24 -36'),
  head: disc('hair', 0, -60, 11)
    + shape('hair', 'M-22 -18C-28 -46 -17 -57 0 -57S28 -46 22 -18z')
    + shape('dark-skin', FACE) + features(mood, look),
})

/** Sells seats that do not exist, in a hat and a bow tie. */
const sellerHead = (mood: Mood, look = 0) =>
  disc('light-skin', -19, -21, 4.5) + disc('light-skin', 19, -21, 4.5)
  + shape('light-skin', 'M-19 -36H19C19 -10 12 0 0 0S-19 -10 -19 -36z') + features(mood, look)
  + shape('hair', 'M-17 -36L-15 -60C-6 -56 6 -56 15 -60L17 -36z') + shape('hair', 'M-30 -36C-12 -42 12 -42 30 -36C28 -31 -28 -31 -30 -36z')
const seller = (arms: Arm[], mood: Mood, look = 0) => person({
  coat: 'red', skin: 'light-skin', arms, head: sellerHead(mood, look),
  pattern: shape('ink', 'M0 -60L-9 -65V-55zM0 -60L9 -65V-55z'),
})

const phoneInHand = (lit: boolean): Arm =>
  ({ path: `${RIGHT_SHOULDER}C26 -48 30 -46 33 -52`, hand: [34, -52], holds: phone(36, -62, lit) })
const waving = (): Arm => ({ path: `${RIGHT_SHOULDER}C26 -56 32 -70 34 -80`, hand: [35, -84] })

// ---------- The site ----------

/** Always closed: it does not say whether someone is in. */
const tent = (colour: Colour) =>
  line('M0 -60L-6 -69M0 -60L6 -69M-46 0L-54 3M46 0L54 3')
  + shape(colour, 'M-46 0C-28 -18 -10 -40 0 -61C10 -40 28 -18 46 0z') + line('M0 -58V0M0 -30l6 5')

/** Open, on whoever is inside. */
const openTent = (colour: Colour, inside: string) =>
  line('M0 -100L-8 -112M0 -100L8 -112M-74 0L-84 3M74 0L84 3')
  + shape(colour, 'M-74 0C-46 -30 -16 -66 0 -101C16 -66 46 -30 74 0z')
  + shape('hair', 'M-42 0C-26 -22 -10 -48 0 -74C10 -48 26 -22 42 0z') + inside

const TENT_ICON = 'M-9 6L0 -7L9 6zM0 -1V6'
const SHUTTLE_ICON = 'M-9 4V-6H9V4zM-9 -1H9M-5 7v0M5 7v0'

const post = (board: string) => line('M0 0V-54') + at(0, -66, board)
/** Three boards of the same size: no place looks like the right one. */
const BOARD = 'M-16 -14L16 -13V13L-16 14z'
const tentSign = () => post(sign(shape('lamp', BOARD), TENT_ICON))
const carSign = () => post(sign(shape('lamp', BOARD), LETTER_P))
const shuttleSign = () => post(sign(shape('lamp', BOARD), SHUTTLE_ICON))

/** The way into a car park, with nothing to see of what is in it. */
const barrier = () =>
  shape('paper', 'M-42 0V-46H-10V0z') + shape('pale', 'M-34 -20V-36H-18V-20z') + shape('sky', 'M-47 -52L-5 -55V-44L-47 -41z')
  + line('M40 0V-24') + stripes('M-10 -24H44', 7)
const seat = (half: number) =>
  line(`M${7 - half} -14V0M${half - 7} -14V0`) + shape('red', `M${-half} -20L${half} -21V-13L${-half} -12z`)
const stop = () => shape('paper', 'M-40 0V-46H40V0z') + shape('pale', 'M-32 0V-34H32V0z') + at(0, 0, seat(26))
  + shape('sky', 'M-45 -52L45 -55V-44L-45 -41z')

/** Bulbs on a wire, from one end to the other. */
function bulbs(from: [number, number], to: [number, number], sag: number, count: number): string {
  const along = (t: number) => {
    const x = from[0] + (to[0] - from[0]) * t
    const y = from[1] + (to[1] - from[1]) * t + 4 * sag * t * (1 - t)
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10]
  }
  const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 2 * sag]
  return line(`M${from.join(' ')}Q${middle.join(' ')} ${to.join(' ')}`)
    + Array.from({ length: count }, (_, i) => {
      const [x, y] = along((i + 0.5) / count)
      return disc('lamp', x, y + 5, 4)
    }).join('')
}

const SCENE_BOX = [0, 0, 360, 200] as const
const SHORT_SCENE_BOX = [0, 0, 360, 92] as const

/** The player between three places of the same size, with a path to each. The hut is in the middle, so its path is shorter. */
const field = () => drawing('tall', SCENE_BOX,
  sky() + at(230, 48, moon(), 0.8) + at(100, 46, cloud(), 0.7)
  + shape('ground', 'M-600 122C-200 118 60 116 180 116S560 118 960 122V400H-600z')
  + limb('paper', 'M56 126C66 156 120 178 180 184M180 122V184M304 126C294 156 240 178 180 184', 11)
  + at(34, 122, tentSign(), 0.92) + at(76, 124, tent('red'), 0.8)
  + at(148, 118, carSign(), 0.92) + at(200, 120, barrier(), 0.8)
  + at(270, 122, shuttleSign(), 0.92) + at(314, 124, stop(), 0.8)
  + bulbs([-40, 6], [130, 6], 9, 8) + bulbs([130, 6], [400, 6], 9, 12)
  + puddle(108, 184, 0.7) + puddle(268, 178, 0.8)
  + at(180, 192, lookingAtPhone(0.5, 'red'), 0.5), 'xMidYMax')

const shortField = () => drawing('short', SHORT_SCENE_BOX,
  sky()
  + shape('ground', 'M-600 62C-200 60 60 58 180 58S560 60 960 62V400H-600z')
  + at(34, 62, tentSign(), 0.6) + at(76, 64, tent('red'), 0.6)
  + at(148, 60, carSign(), 0.6) + at(216, 62, barrier(), 0.6)
  + at(270, 62, shuttleSign(), 0.6) + at(314, 64, stop(), 0.6)
  + at(180, 88, lookingAtPhone(0.4, 'red'), 0.4), 'xMidYMax')

/** The style sheet shows the one that fits. */
export const fieldScene = () => `<div class="scene">${field()}${shortField()}</div>`

/** The cover of the album: which way? */
export const cover = () => drawing('cover-drawing', [0, 20, 160, 150],
  sky() + at(132, 60, moon(), 0.8)
  + shape('ground', 'M-300 138C-60 132 60 130 80 130S220 132 460 138V400H-300z')
  + at(22, 140, tent('red'), 0.8) + at(140, 140, tent('red'), 0.8)
  + bulbs([-60, 26], [80, 26], 9, 8) + bulbs([80, 26], [220, 26], 9, 8)
  + puddle(32, 156, 0.8) + puddle(128, 154, 0.7)
  + at(80, 162, lookingAtPhone(0.86, 'red'), 0.86))

// ---------- Vehicles ----------

/** From the front: it does not tell how many seats there are. */
const carFront = (colour: Colour, driver = '') =>
  shape('ink', 'M-52 -10h18v14h-18zM34 -10h18v14h-18z')
  + shape(colour, 'M-46 -56L-36 -96C-34 -102 -30 -104 -24 -104H24C30 -104 34 -102 36 -96L46 -56z')
  + shape('paper', 'M-37 -58L-29 -94H29L37 -58z') + driver
  + shape(colour, 'M-60 -6V-42C-60 -54 -54 -58 -44 -58H44C54 -58 60 -54 60 -42V-6z')
  + disc('lamp', -43, -38, 8) + disc('lamp', 43, -38, 8) + line('M-24 -40H24M-24 -33H24')
  + shape('paper', 'M-15 -22H15V-12H-15z')

/** Facing left. */
const shuttle = (aboard = '', door = shape('sky', 'M-48 -92H-22V-14H-48zM-35 -92V-14')) =>
  shape('paper', 'M-102 -14L-98 -98C-97 -106 -93 -110 -85 -110H96C100 -110 102 -106 102 -100V-14z')
  + shape('sky', 'M-101 -40H102V-28H-101z')
  + [-12, 26, 64].map((x) => shape('lamp', `M${x} -92h30v38h-30z`)).join('') + shape('lamp', 'M-98 -88H-58V-54H-100z')
  + aboard + door
  + shape('lamp', 'M-102 -26C-93 -26 -93 -16 -102 -16z')
  + wheel(-72) + wheel(62)

// ---------- Endings ----------

const night = (colour: Colour = 'sky') => sky(colour) + shape('ground', 'M-10 150C80 146 240 146 340 150V230H-10z')

/** On the ground, under a blanket, one boot on. */
const zoeOnTheGrass = () =>
  limb('light-skin', 'M22 -8L58 -8', 7) + shape('sky', 'M52 -14C60 -18 66 -10 62 -2H52z')
  + limb('paper', 'M22 -4L64 0', 7) + shape('red', 'M54 -8L68 -8L70 -18H82L80 8H54z')
  + shape('pale', 'M-36 6C-40 -26 -30 -52 -14 -62H14C30 -52 38 -26 36 6z') + line('M-20 6C-22 -12 -18 -26 -12 -36M20 6C22 -8 20 -18 16 -26')
  + limb('pale', 'M-20 -40C-28 -38 -32 -42 -34 -50', 8) + biscuit(-38, -60) + disc('light-skin', -35, -52, 5)
  + at(0, -56, zoeHead('smile', -3))

const biscuit = (x: number, y: number) =>
  at(x, y, shape('dark-skin', 'M3 -9C-6 -12 -12 -4 -9 3C-6 11 6 11 9 3C4 4 1 1 2 -2C-1 -3 0 -7 3 -9z') + line('M-4 -2v0M-1 4v0'))
/** Only crumbs are left in the box. */
const biscuits = () => shape('red', 'M-17 0L-19 -22L-8 -19L4 -23L15 -20L13 0z') + biscuit(-3, -9) + line('M22 -2v0M28 1v0M-26 0v0')

const homeWithZoe = (above = at(38, 38, moon())) =>
  night() + above + bulbs([120, -4], [360, 22], 12, 9)
  + at(152, 152, tent('red'), 0.82) + at(282, 152, tent('paper'), 0.82)
  + at(204, 202, zoeOnTheGrass()) + at(126, 206, biscuits())
  + at(48, 208, camper([armDown('left'), waving()], 'smile', 3))

/** The cheek on the wheel, one eye open. */
const dozing = () => line('M-22 -56C-22 -76 22 -76 22 -56') + turned(4, -58, 10, at(0, 0, karimHead('dozing'), 0.5))

const homeWithKarim = (above = at(38, 34, moon())) =>
  night() + above + at(150, 32, cloud())
  + at(306, 156, post(sign(shape('lamp', BOARD), LETTER_P)))
  + at(206, 196, carFront('red', dozing()), 1.2)
  + snores(258, 58)
  + at(62, 204, camper([
    { path: `${LEFT_SHOULDER}C-28 -56 -34 -62 -40 -66`, hand: [-42, -68] },
    { path: `${RIGHT_SHOULDER}C28 -56 34 -62 40 -66`, hand: [42, -68] },
  ], 'smile', 3, { legs: ['M-8 -36L-9 -7', 'M14 -30L14 -20'] }))
  + line('M76 200l-3 7M86 203v8M96 200l4 7')

/** « INFO », for whoever stands on their head. */
const upsideDown = () => turned(0, 0, 180, sign(
  shape('paper', 'M-36 -17L36 -19V17L-36 18z'),
  'M-26 -8V8M-16 8V-8L-6 8V-8M12 -8H3V8M3 0H10M23 -8C15 -8 15 8 23 8S31 -8 23 -8z'))

const homeWithInfo = (above = at(38, 34, moon())) =>
  night() + above
  + at(262, 178, shuttle(), 1.1)
  + at(148, 206, clerk([
    { path: `${LEFT_SHOULDER}C-30 -58 -36 -52 -37 -46`, hand: [-38, -43] },
    { path: `${RIGHT_SHOULDER}C30 -58 36 -52 37 -46`, hand: [38, -43] },
  ], 'smile', -3))
  + at(148, 162, upsideDown())
  + disc('dark-skin', 110, 163, 5) + disc('dark-skin', 186, 163, 5)
  + at(48, 208, camper([armDown('left'), waving()], 'smile', 3))

/** A small megaphone in a hand, pointing left. */
const hailer = (x: number, y: number) =>
  at(x, y, shape('ink', 'M2 4L4 14H10L9 4z') + shape('paper', 'M14 -7L-18 -18V18L14 7z') + shape('red', 'M-24 -19H-17V19H-24z') + shape('red', 'M14 -7H20V7H14z'))

const offPhone = (x: number, y: number) => `<g class="inverse">${phone(x, y, false)}</g>`

/** Out. */
const lantern = (x: number, y: number) =>
  at(x, y, line('M-9 8C-9 -4 9 -4 9 8') + shape('paper', 'M-9 12H9V32H-9z') + shape('red', 'M-12 7H12V13H-12zM-12 31H12V38H-12z') + line('M0 24v3'))

const darkWithZoe = () =>
  sky('hair') + shape('ground', 'M-10 164C80 160 240 160 340 164V230H-10z')
  + at(168, 166, tent('red'), 0.9) + at(296, 166, tent('paper'), 0.9)
  + at(220, 210, zoe([
    { path: `${LEFT_SHOULDER}C-28 -56 -36 -60 -44 -62`, hand: [-46, -62], holds: lantern(-46, -58) },
    { path: `${RIGHT_SHOULDER}C26 -50 22 -44 12 -44`, hand: [10, -44] },
  ], 'laughing', -3))
  + at(84, 210, camper([
    { path: `${LEFT_SHOULDER}C-26 -52 -30 -52 -34 -58`, hand: [-35, -60], holds: offPhone(-37, -70) },
    { path: `${RIGHT_SHOULDER}C24 -50 20 -44 11 -44`, hand: [9, -44] },
  ], 'laughing', 3))
  + line('M120 92l-6 -8M132 88v-10M146 92l6 -8')

/** Karim, or a tractor. */
const darkWithKarim = () =>
  sky('hair') + patch('lamp', 'M196 128L-20 60V230H60L196 152z') + patch('lamp', 'M256 128L120 230H-20V190L256 150z')
  + shape('ground', 'M-10 196C40 192 60 200 110 196S250 190 340 196V230H-10z')
  + at(228, 194, carFront('ink', at(17, -58, karimHead('smile'), 0.44)), 1.1)
  + line('M118 196l-4 -12M124 196l2 -16M300 194l-3 -13M308 194l4 -15M16 196l-3 -11M24 196l3 -14')
  + at(66, 208, camper([
    { path: `${LEFT_SHOULDER}C-26 -52 -28 -46 -30 -40`, hand: [-31, -37], holds: phone(-33, -44, false) },
    { path: `${RIGHT_SHOULDER}C30 -62 32 -74 26 -84`, hand: [24, -87] },
  ], 'surprised', 4))

const shuttleDoor = () => shape('lamp', 'M-48 -92H-22V-14H-48z')

const darkWithInfo = () =>
  sky('hair') + shape('ground', 'M-10 158C80 154 240 154 340 158V230H-10z')
  + at(290, 182, shuttle('', shuttleDoor()), 1.05)
  + at(178, 208, clerk([
    { path: `${LEFT_SHOULDER}C-28 -60 -36 -68 -38 -76`, hand: [-39, -79], holds: hailer(-44, -84) },
    { path: `${RIGHT_SHOULDER}C26 -52 27 -44 20 -36`, hand: [18, -33] },
  ], 'smile', -4))
  + line('M104 96l-10 -5M100 110h-12M104 124l-10 5')
  + at(46, 210, camper([
    { path: `${LEFT_SHOULDER}C-26 -52 -30 -52 -34 -58`, hand: [-34, -58], holds: offPhone(-30, -68) },
    armDown('right'),
  ], 'smile', 4, { legs: ['M-6 -36L-14 -8', 'M6 -36L14 -7'] }))

/** Two boots of someone else, toes to the right. */
const pair = (x: number, y: number, colour: Colour) => [0, 13].map((step) =>
  at(x + step, y + step / 4, shape(colour, 'M-6 0V-18H5V-8C12 -8 15 -5 14 0z'))).join('')

/** « Bonsoir », says someone who lives there. */
const stranger = () =>
  shape('sky', 'M-30 0C-30 -14 -20 -20 0 -20S30 -14 30 0z')
  + at(0, -14, shape('ink', 'M-19 -24C-21 -2 -10 10 0 10S21 -2 19 -24z')
    + shape('light-skin', 'M-19 -36H19C19 -10 12 -2 0 -2S-19 -10 -19 -36z') + features('smile', -3)
    + shape('paper', 'M-22 -34C-20 -50 -6 -58 10 -54C24 -50 34 -38 32 -26C28 -36 24 -38 22 -34z') + disc('paper', 32, -23, 5), 0.8)

const wrongTent = () =>
  night() + at(38, 34, moon())
  + at(282, 158, tent('paper'), 0.95) + at(190, 168, openTent('red', stranger()), 1.1)
  + limb('light-skin', 'M212 158C220 150 224 146 226 138', 6) + disc('light-skin', 227, 134, 5)
  + pair(108, 202, 'sky') + pair(146, 206, 'paper') + pair(184, 203, 'hair') + pair(222, 206, 'lamp')
  + pair(260, 200, 'red') + pair(296, 204, 'sky')
  + at(44, 208, camper([
    armDown('left'), { path: `${RIGHT_SHOULDER}C28 -58 36 -60 42 -56`, hand: [45, -55] },
  ], 'surprised', 4))

/** Karim left a note under a stone, with a heart he crossed out. */
const note = () =>
  turned(0, 0, 6, shape('pale', 'M-30 -52L26 -54V0L-30 2z') + line('M-22 -44h30M-22 -37h38')
    + at(-2, -5, shape('red', 'M0 -8C-12 -16 -10 -26 -4 -26C-1 -26 0 -23 0 -22C0 -23 2 -26 5 -26C11 -26 12 -16 0 -8z') + line('M-16 -9L17 -25')))
  + shape('paper', 'M-34 8C-36 -4 -24 -8 -14 -6C-4 -6 2 0 0 8z')

const emptyField = () =>
  sky() + at(38, 34, moon()) + at(228, 40, cloud())
  + shape('ground', 'M-10 124H340V230H-10z')
  + line('M150 124L104 172M190 124L172 172M230 124L240 172M270 124L308 172')
  + `<path class="ruts" d="M322 230C300 196 222 160 210 124M296 230C276 200 210 164 198 124"/>`
  + at(122, 134, post(sign(shape('lamp', BOARD), LETTER_P)))
  + at(156, 204, note())
  + at(56, 210, camper([armDown('left'), armDown('right')], 'sorry', 4))

const ticket = (x: number, y: number, degrees: number) =>
  turned(x, y, degrees, shape('pale', 'M-7 -24H7V0H-7z') + line('M-2 -17h4'))

const seatsForSale = () =>
  sky() + at(36, 28, moon(), 0.9)
  + shape('ground', 'M-10 130H340V230H-10z')
  // Full: two faces in each window.
  + at(190, 144, shuttle(
    [-12, 26, 64].map((x, i) => at(x + 8, -54, passenger(i % 2 ? bearded : longHaired, 'calm'), 0.3)
      + at(x + 22, -54, passenger(i % 2 ? longHaired : bearded, i === 1 ? 'asleep' : 'calm'), 0.3)).join('')
    + driver()), 1.12)
  + at(262, 214, seller([
    { path: `${LEFT_SHOULDER}C-28 -54 -36 -58 -42 -66`, hand: [-43, -68], holds: ticket(-46, -70, -24) + ticket(-43, -72, 0) + ticket(-40, -70, 24) },
    armDown('right'),
  ], 'smile', -4))
  + at(56, 212, camper([armDown('left'), { path: `${RIGHT_SHOULDER}C28 -58 34 -64 38 -70`, hand: [39, -72], holds: ticket(40, -74, 8) }], 'surprised', 4))

/** Cut by the lower edge of the window: the shoulders, then the head. */
const passenger = (head: (mood: Mood) => string, mood: Mood) => shape('paper', 'M-20 0C-20 -14 -12 -18 0 -18S20 -14 20 0z') + at(0, -14, head(mood))
/** Waves from the wheel, in a cap. */
const driver = () =>
  shape('sky', 'M-86 -54C-86 -62 -82 -64 -74 -64S-63 -62 -63 -54z')
  + limb('sky', 'M-83 -58C-88 -60 -90 -64 -90 -68', 3) + disc('light-skin', -90, -72, 3)
  + at(-73, -62, shape('light-skin', 'M-19 -36H19C19 -10 12 0 0 0S-19 -10 -19 -36z') + features('smile', -3)
    + shape('hair', 'M-22 -34C-24 -52 -12 -58 0 -58S24 -52 22 -34H-32C-32 -39 -27 -39 -22 -38z'), 0.38)

/** Nobody in particular. */
const longHaired = (mood: Mood) => shape('ink', 'M-20 -20C-27 -45 -17 -57 0 -57S27 -45 20 -20z') + shape('light-skin', FACE) + features(mood)
const bearded = (mood: Mood) => shape('hair', 'M-24 0C-30 -30 -24 -57 0 -57S30 -30 24 0z') + shape('dark-skin', FACE) + features(mood)

/** On foot, at sunrise, past a field that snores. */
const dawn = () =>
  sky('pale') + disc('lamp', 252, 96, 30) + line('M252 54v-12M212 66l-9 -8M292 66l9 -8')
  + shape('ground', 'M-10 104C80 92 240 92 340 104V230H-10z')
  + [[122, 126, 'red'], [186, 122, 'paper'], [250, 128, 'sky'], [306, 124, 'red']].map(([x, y, colour]) => at(Number(x), Number(y), tent(colour as Colour), 0.6)).join('')
  + snores(112, 66) + snores(176, 62)
  + limb('paper', 'M-20 214C100 196 220 206 360 176', 22)
  + puddle(262, 212)
  + at(70, 208, camper([armDown('left'), armDown('right')], 'flat', 4, { legs: ['M-6 -36L-17 -9', 'M6 -36L16 -7'] }))

const PANELS: Record<Exclude<Ending, 'arnaque' | 'vu'>, Record<Contact, () => string>> = {
  rentre: { zoe: () => homeWithZoe(), karim: () => homeWithKarim(), info: () => homeWithInfo() },
  eteint: { zoe: darkWithZoe, karim: darkWithKarim, info: darkWithInfo },
  hasard: {
    zoe: () => homeWithZoe(wondering(62, 38)), karim: () => homeWithKarim(wondering(62, 38)), info: () => homeWithInfo(wondering(62, 38)),
  },
}
/** Where nobody was waiting. */
const NOBODY: Record<Contact, () => string> = { zoe: wrongTent, karim: emptyField, info: seatsForSale }

export function endPanel(ending: Ending, right: Contact, went: Contact | null): string {
  const draw = ending === 'vu' ? dawn : ending === 'arnaque' ? NOBODY[went!] : PANELS[ending][right]
  return panel('ending', 220, draw())
}

// ---------- Those who were not there ----------

/** Asleep under a stranger's quilt, in the middle of a message. */
const zoeAsleep = () =>
  sky('hair') + shape('red', 'M-10 180V60L164 -60L338 60V180z') + shape('pale', 'M30 180C60 120 120 40 164 6C208 40 268 120 298 180z')
  + shape('ground', 'M-10 146H340V190H-10z')
  + shape('paper', 'M52 138C44 118 62 108 84 110S124 116 120 138z')
  + turned(92, 122, -72, zoeHead('asleep'))
  + shape('sky', 'M106 150C100 118 118 100 146 104C186 92 236 96 262 114C280 126 282 144 276 150z')
  + line('M150 106C142 120 142 136 146 150M196 98C190 114 190 136 194 150M240 104C236 118 236 138 238 150')
  + disc('light-skin', 122, 138, 5) + turned(128, 146, 78, phone(0, 0, true))
  + snores(112, 66)

/** One rest area, then the next. */
const karimAtTheRestArea = () =>
  sky() + at(38, 32, moon(), 0.9)
  + shape('ground', 'M-10 124H340V190H-10z')
  + at(290, 122, post(sign(shape('lamp', BOARD), LETTER_P))) + at(316, 118, post(sign(shape('lamp', BOARD), LETTER_P)), 0.55)
  + at(238, 142, carFront('red'), 0.8)
  + at(126, 158, karim([
    { path: `${LEFT_SHOULDER}C-26 -52 -22 -44 -10 -46`, hand: [-9, -46] },
    phoneInHand(true),
  ], 'sorry', 3))
  + line('M88 124L74 160M164 124L178 160') + shape('paper', 'M66 118L186 116V128L66 130z')
  + shape('red', 'M80 116V100H96V116z') + line('M84 92c-3 -4 3 -6 0 -10M92 92c-3 -4 3 -6 0 -10')

/** The face of the account was a megaphone on a stick. */
const sellerUnmasked = () =>
  sky('pale') + shape('ground', 'M-10 132H340V190H-10z')
  + at(150, 158, seller([
    { path: `${LEFT_SHOULDER}C-32 -54 -46 -54 -54 -60`, hand: [-55, -62], holds: at(-52, -70, megaphone(), 0.8) },
    { path: `${RIGHT_SHOULDER}C28 -52 38 -54 45 -62`, hand: [46, -66], holds: ticket(42, -68, -24) + ticket(46, -70, 0) + ticket(50, -68, 24) },
  ], 'smile'))
  + shape('paper', 'M70 126L238 124V136L70 138z') + line('M84 138V166M224 137V166')
  + shape('red', 'M186 122V104H222V122z') + line('M197 104v-4h14v4')
  + disc('lamp', 110, 119, 6) + disc('lamp', 122, 119, 6) + disc('lamp', 116, 109, 6)

const ABSENT: Record<Contact, () => string> = { zoe: zoeAsleep, karim: karimAtTheRestArea, info: sellerUnmasked }

/** What someone was doing instead of waiting. */
export const absentPanel = (who: Contact) => panel('absent', 172, ABSENT[who]())

// ---------- The site on a map ----------

/** Drawn from the side, as on a map for visitors. */
const fruitTree = (x: number) => at(x, 90, line('M0 0V-10') + disc('sky', 0, -18, 12) + `<circle class="red bare" cx="-5" cy="-14" r="3"/><circle class="red bare" cx="4" cy="-22" r="3"/>`)
const stalk = (x: number) => at(x, 252, line('M0 0V-14M0 0C-2 -9 -11 -10 -12 -19M0 0C2 -9 11 -10 12 -19') + shape('lamp', 'M-5 -11C-7 -33 7 -33 5 -11z'))

/** Only its name on a board: which ride it is, the player has to work out. */
const rideSign = () => line('M0 0V-16') + shape('lamp', 'M-33 -38L33 -40V-14L-33 -13z') + label(-23, -22, 'Manège')

const REVIEWS: Record<Ride, string> = { view: 'On admire la vue.', bumps: 'On se rentre dedans.' }

const review = (x: number, when: string, ride: Ride) =>
  at(x, 340, shape('paper', 'M0 1L150 0V49L1 50z') + label(9, 20, when) + label(9, 40, REVIEWS[ride]))

/** From the north to the south. Only the stream and the reviews change; no tent, no car and nobody is on it. */
export function siteMap({ stream, reviews }: Plan): string {
  const water = stream === 'orchard' ? 104 : 208
  return drawing('plan-drawing', [0, 0, 328, 398],
    patch('ground', 'M-600 -600H960V1000H-600z')
    + limb('sky', `M-30 ${water}C10 ${water - 6} 40 ${water + 6} 80 ${water}S150 ${water - 6} 190 ${water}S260 ${water + 6} 300 ${water}S340 ${water - 4} 360 ${water}`, 10)
    + limb('paper', 'M-20 129H236M-20 183H236M236 40V286', 20)
    // The car park.
    + shape('paper', 'M12 10H316V48H12z') + at(34, 29, sign(shape('lamp', 'M-13 -13H13V13H-13z'), LETTER_P)) + label(58, 35, 'Parking nord')
    // The camping, between its two lanes.
    + label(14, 82, 'Verger') + [84, 114, 144, 174, 204].map(fruitTree).join('')
    + label(14, 135, 'Allée des Pins') + label(14, 189, 'Allée des Tilleuls')
    + at(27, 156, sign(shape('lamp', 'M-13 -11H13V11H-13z'), 'M-7 5L0 -5L7 5z')) + label(50, 162, 'Camping')
    + label(14, 246, 'Maïs') + [84, 114, 144, 174, 204].map(stalk).join('')
    // The stage, and the player in front of it.
    + shape('red', 'M264 134L292 122L320 134V140H264z') + shape('paper', 'M268 140H316V170H268z') + shape('ink', 'M264 164H320V172H264z') + label(272, 192, 'Scène')
    + at(236, 156, disc('lamp', 0, 0, 10) + disc('paper', 0, 2, 4)) + label(200, 162, 'Toi')
    // Out by the south gate.
    + line('M-20 272H222M250 272H360') + shape('red', 'M218 262h8v20h-8zM246 262h8v20h-8z') + label(260, 294, 'Porte sud')
    + at(50, 328, stop(), 0.8) + at(106, 328, shuttleSign(), 0.62)
    + at(170, 328, rideSign())
    + reviews.map(({ when, ride }, i) => review(reviews.length === 1 ? 89 : 10 + 158 * i, when, ride)).join(''))
}
