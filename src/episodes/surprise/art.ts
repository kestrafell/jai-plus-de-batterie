/** All the drawings of this night. People stand on (0, 0); heads have their chin there. */
import type { Contact, Ending } from '../types'
import type { LandmarkId, PlaceId, SignId } from './map'
import {
  FACE_BOX, LEFT_SHOULDER, RIGHT_SHOULDER, armDown, at, disc, drawing, features, limb, line, lookingAtPhone, moon, offPhone,
  panel, patch, person, phone, player, playerHead, shape, sign, sky, turned, type Arm, type Colour, type Mood,
} from '../../ui/parts'
import { FRIENDS, friend, karimCap, type FriendId } from '../friends'

// ---------- Faces ----------

/** The group: some of those who write in it. */
const crowd = () => at(-14, -40, FRIENDS.zoe.head(), 0.52) + at(15, -38, FRIENDS.malo.head(), 0.52) + at(0, 4, FRIENDS.idriss.head(), 0.62)

/** During the game, everybody has the same eyes and the same mouth, but for Inès once she has judged an answer. */
export const portrait = (who: Contact, mood: Mood = 'flat') =>
  drawing('face', FACE_BOX, who === 'salon' ? crowd() : FRIENDS[who as FriendId].head(mood))

// ---------- People ----------

const raised = (side: 'left' | 'right', holds = ''): Arm => side === 'left'
  ? { path: `${LEFT_SHOULDER}C-28 -64 -38 -76 -38 -90`, hand: [-38, -95], holds }
  : { path: `${RIGHT_SHOULDER}C28 -64 38 -76 38 -90`, hand: [38, -95], holds }
const cheering = (): Arm[] => [raised('left'), raised('right')]
/** A palm open in front of its owner, who looks at it. */
const palm = (side: 'left' | 'right'): Arm => {
  const x = side === 'left' ? -1 : 1
  return { path: `M${17 * x} -60C${28 * x} -48 ${28 * x} -44 ${21 * x} -50`, hand: [20 * x, -52], holds: line(`M${16 * x} -56v-6M${20 * x} -57v-7M${24 * x} -56v-6`) }
}

/** On their heels, the hands on their knees, all of it 95 high. */
const crouching = (head: string, coat: Colour, skin: Colour, pattern = '') =>
  shape('ink', 'M-20 4C-20 -5 -6 -5 -5 4zM5 4C6 -5 20 -5 20 4z')
  + shape(coat, 'M-25 0C-29 -22 -20 -38 0 -38S29 -22 25 0C12 4 -12 4 -25 0z') + pattern
  + line('M-19 0C-23 -16 -7 -20 -4 0M19 0C23 -16 7 -20 4 0')
  + disc(skin, -12, -14, 4.5) + disc(skin, 12, -14, 4.5) + at(0, -31, head)
const crouched = (who: FriendId, mood: Mood, look = 0) => crouching(FRIENDS[who].head(mood, look), FRIENDS[who].coat, FRIENDS[who].skin)

/** Karim's mother: his skin, his smile, his red coat and the same cap, with a dish for twelve. */
const mother = () => person({
  coat: 'red', skin: 'dark-skin',
  head: shape('ink', 'M-24 4C-31 -6 -29 -24 -26 -38H26C29 -24 31 -6 24 4C19 7 14 5 11 0H-11C-14 5 -19 7 -24 4z')
    + shape('dark-skin', 'M-19 -36H19C19 -10 12 0 0 0S-19 -10 -19 -36z') + features('laughing') + karimCap(),
  arms: [
    { path: `${LEFT_SHOULDER}C-24 -50 -24 -46 -20 -42`, hand: [-20, -41] },
    { path: `${RIGHT_SHOULDER}C24 -50 24 -46 20 -42`, hand: [20, -41] },
  ],
}) + shape('paper', 'M-27 -48H27C25 -34 16 -31 0 -31S-25 -34 -27 -48z') + shape('red', 'M-22 -48C-18 -60 18 -60 22 -48z')

// ---------- Things ----------

type Candles = 'new' | 'lit' | 'out'

/** Five candles. New ones were never lit; those that are out smoke. */
const cake = (candles: Candles) =>
  shape('paper', 'M-42 -3H42L36 5H-36z')
  + shape('red', 'M-33 -28H33V-3H-33z')
  + shape('paper', 'M-34 -30H34V-19C30 -11 25 -11 22 -18C18 -9 11 -9 8 -17C4 -10 -3 -10 -6 -18C-10 -9 -17 -9 -20 -17C-24 -11 -31 -12 -34 -19z')
  + [-24, -12, 0, 12, 24].map((x) => shape('sky', `M${x - 2.5} -30V-44H${x + 2.5}V-30z`)
    + (candles === 'lit' ? shape('red', `M${x} -60C${x + 6} -53 ${x + 5} -46 ${x} -46S${x - 6} -53 ${x} -60z`) : line(`M${x} -44v-4`))).join('')
const smoke = () => [-24, -12, 0, 12, 24].map((x, i) => line(`M${x} -54c-6 -6 6 -10 0 -17${i % 2 ? 'c-5 -6 5 -8 1 -14' : ''}`)).join('')

const table = (half: number, height: number) =>
  line(`M${8 - half} 0V${-height}M${half - 8} 0V${-height}`) + shape('dark-skin', `M${-half} ${-height}H${half}V${7 - height}H${-half}z`)

/** Sliding out of Jeanne's hand: page after page. */
const pages = (count: number) => Array.from({ length: count }, (_, i) =>
  shape('paper', `M${i % 2 ? 4 : -4} ${i * 17}h22l${i % 2 ? -8 : 8} 17h-22z`) + line(`M${i % 2 ? 6 : 2} ${i * 17 + 6}h12M${i % 2 ? 3 : 5} ${i * 17 + 11}h9`)).join('')

/** Thrown up at last, the whole speech. */
const speech = () => [0, 1, 2, 3, 4, 5].map((i) => at(Math.sin(i * 1.3) * 7, -i * 17 - 17,
  shape('paper', i % 2 ? 'M-12 0h25l-8 17h-25z' : 'M-20 0h25l8 17h-25z') + line(i % 2 ? 'M-6 6h12M-9 11h9' : 'M-12 6h12M-8 11h9'))).join('')

/** The way in, open on the lit stairs. The leaf is against the wall on the left. */
const entrance = (half = 46, behind = '') =>
  shape('red', `M${-half - 6} 0V-140L${-half - 34} -130V8z`) + disc('lamp', -half - 28, -60, 3.5)
  + shape('paper', `M${-half - 7} 0V-148H${half + 7}V0z`) + shape('sky', `M${-half} 0V-141H${half}V0z`) + behind

const window = () => shape('paper', 'M-32 -40H32V40H-32z') + shape('sky', 'M-26 -34H26V34H-26z') + at(4, -8, moon(), 0.72) + line('M0 -34V34M-26 0H26')

const room = (floor: number, colour: Colour = 'pale') =>
  sky(colour) + shape('paper', `M-600 ${floor - 9}H960V${floor}H-600z`) + shape('ground', `M-600 ${floor}H960V700H-600z`)

/** On its side, open towards us, two flaps out. */
const box = (inside = '') =>
  shape('dark-skin', 'M-36 -42L-54 -54L-50 -34zM36 -42L54 -54L50 -34z') + inside
  + shape('dark-skin', 'M-38 -40H38L35 4H-35z') + line('M-8 -40V-28H8V-40M-24 -8h14M-24 -14h9')
/** Not his, says Malo. */
const leg = () => limb('paper', 'M34 -12L60 -6', 7) + shape('ink', 'M56 -14C58 -22 68 -20 67 -10L64 2H55z')

// ---------- In the dark ----------

type Eyes = 'round' | 'glasses' | 'sleepy' | 'wide' | 'sideways' | 'shut'
const eye = (x: number, r: number, look: number) => disc('paper', x, -21, r) + `<circle class="ink bare" cx="${x + look}" cy="-21" r="${r * 0.42}"/>`
const EYES: Record<Eyes, () => string> = {
  round: () => eye(-8, 6, 0) + eye(8, 6, 0),
  glasses: () => eye(-9, 9, 1) + eye(9, 9, 1),
  sleepy: () => eye(-8, 6, 0) + '<g class="inverse"><path d="M3 -20c3 4 7 4 10 0"/></g>',
  wide: () => eye(-9, 8.5, 0) + eye(8, 6, 0),
  sideways: () => eye(-8, 6.5, 3) + eye(8, 6.5, 3),
  shut: () => '<g class="inverse"><path d="M-13 -20c3 4 7 4 10 0M3 -20c3 4 7 4 10 0"/></g>',
}
const EYES_OF: Record<FriendId, Eyes> = { ines: 'round', leo: 'sleepy', zoe: 'sideways', karim: 'round', malo: 'wide', jeanne: 'glasses', idriss: 'round' }
/** Known by their hair, a hat, a cap, and their eyes. */
const shadow = (who: FriendId, eyes = EYES_OF[who]) => `<g class="shade">${FRIENDS[who].head('flat')}</g>` + EYES[eyes]()

/** The only light: the phone of the player. */
const glow = (x: number, y: number, r: number) =>
  patch('pale', `M${x} ${y - r}C${x + r * 0.7} ${y - r} ${x + r * 1.05} ${y - r * 0.5} ${x + r} ${y}S${x + r * 0.6} ${y + r} ${x} ${y + r}S${x - r * 1.05} ${y + r * 0.6} ${x - r} ${y}S${x - r * 0.6} ${y - r} ${x} ${y - r}z`)

const sofa = () => shape('red', 'M-66 0V-26C-66 -34 -52 -34 -52 -26V-46H52V-26C52 -34 66 -34 66 -26V0z') + line('M-52 -26V-10H52V-26M0 -46V-10')
const curtain = () => shape('red', 'M-26 0C-22 -40 -24 -100 -20 -150H26C22 -100 26 -40 22 0z') + line('M-8 -4C-6 -50 -8 -100 -4 -146M8 -4C10 -50 6 -100 10 -146')
const armchair = () => shape('sky', 'M-36 0V-24C-36 -32 -25 -32 -25 -24V-44C-22 -50 22 -50 25 -44V-24C25 -32 36 -32 36 -24V0z') + line('M-25 -24V-10H25V-24')

const SCENE_BOX = [0, 0, 360, 200] as const
const SHORT_SCENE_BOX = [0, 0, 360, 92] as const

/** Malo has a box when tonight's jokes say so. Otherwise, he is a lamp, he says. */
const malosPlace = (flavour: number, scale: number) => (flavour === 0
  ? at(-18, 0, box(at(-4, -34, shadow('malo'), 0.66)) + leg())
  : limb('ink', 'M-8 -36V0M8 -36V0', 7 * scale) + friend('malo', [], 'flat', 0, { coat: 'ink', legs: [], scale }) + at(0, -66, shadow('malo'))
    + shape('lamp', 'M-40 -94L-22 -146H22L40 -94z') + line('M12 2c12 4 18 -4 30 0'))
const lowTable = () => shape('dark-skin', 'M-34 -26H34V-18H28V0H20V-18H-20V0H-28V-18H-34z')

const livingRoom = (flavour: number) => drawing('tall', SCENE_BOX,
  room(142, 'hair') + at(34, 50, window(), 0.86)
  + glow(180, 146, 58)
  + at(66, 108, shadow('zoe'), 0.7) + at(112, 108, shadow('leo'), 0.7) + at(90, 152, sofa())
  + at(264, 104, shadow('jeanne'), 0.7) + at(264, 150, armchair())
  + at(306, 78, shadow('karim'), 0.7) + at(342, 152, curtain())
  + at(28, 172, shadow('idriss'), 0.74) + at(30, 194, lowTable(), 0.9)
  + at(318, 193, malosPlace(flavour, 0.7), 0.7)
  + at(228, 194, cake('new'), 0.62)
  + at(180, 190, lookingAtPhone(0.64), 0.64), 'xMidYMax')

const shortLivingRoom = (flavour: number) => drawing('short', SHORT_SCENE_BOX,
  room(68, 'hair') + glow(180, 62, 36)
  + at(72, 48, shadow('zoe'), 0.5) + at(108, 48, shadow('leo'), 0.5) + at(90, 74, sofa(), 0.62)
  + at(24, 72, shadow('idriss'), 0.5) + at(26, 87, lowTable(), 0.6)
  + at(262, 46, shadow('jeanne'), 0.5) + at(262, 74, armchair(), 0.66)
  + at(322, 40, shadow('karim'), 0.5) + at(348, 78, curtain(), 0.62)
  + at(312, 88, malosPlace(flavour, 0.44), 0.44)
  + at(220, 86, cake('new'), 0.44)
  + at(180, 86, lookingAtPhone(0.46), 0.46), 'xMidYMax')

/** The style sheet shows the one that fits. */
export const livingRoomScene = (flavour: number) => `<div class="scene">${livingRoom(flavour)}${shortLivingRoom(flavour)}</div>`

/** The cover of the album: the player, and who is behind. */
export const cover = () => drawing('cover-drawing', [0, 20, 160, 150],
  sky('hair') + shape('ground', 'M-300 142H460V400H-300z') + glow(80, 104, 54)
  + at(20, 78, shadow('zoe'), 0.62) + at(140, 78, shadow('jeanne'), 0.62)
  + at(18, 132, shadow('idriss'), 0.62) + at(142, 128, shadow('malo'), 0.62)
  + at(48, 64, shadow('karim'), 0.5) + at(110, 66, shadow('leo'), 0.5)
  + at(126, 164, cake('new'), 0.6)
  + at(80, 161, lookingAtPhone(0.86), 0.86))

// ---------- Endings ----------

const LETTERS: Record<string, string> = {
  S: 'M6 -6C3 -10 -6 -9 -5 -4S6 0 5 5S-4 10 -7 6', U: 'M-6 -8V2C-6 10 6 10 6 2V-8', R: 'M-5 8V-8H1C7 -8 7 1 1 1H-5M1 1L6 8',
  P: 'M-5 8V-8H1C7 -8 7 1 1 1H-5', I: 'M0 -8V8', E: 'M5 -8H-5V8H5M-5 0H3',
}
const FLAGS: Colour[] = ['lamp', 'sky', 'paper', 'red']
/** One flag each, on a string. The last one holds by a corner. */
const garland = () => line('M-10 14C80 42 248 42 338 14')
  + [...'SURPRISE'].map((letter, i) => {
    const x = 28 + 39 * i
    const y = 36 - Math.abs(3.5 - i) * 2.6
    return turned(x, y, i === 7 ? 32 : (i % 3) * 3 - 3, sign(shape(FLAGS[i % 4], 'M-15 -8H15L13 24L0 30L-13 24z'), '') + at(0, 10, sign('', LETTERS[letter])))
  }).join('')

const CONFETTI: [number, number, Colour][] = [[24, 92, 'red'], [52, 74, 'sky'], [84, 100, 'lamp'], [96, 68, 'red'], [232, 72, 'sky'], [246, 104, 'red'],
  [276, 82, 'lamp'], [306, 98, 'red'], [314, 70, 'sky'], [14, 128, 'lamp'], [312, 134, 'sky'], [40, 118, 'sky'], [286, 118, 'lamp']]
/** Those of the right corner leave room for a speech. */
const confetti = (all: boolean) => CONFETTI.filter(([x]) => all || x < 270).map(([x, y, colour], i) => turned(x, y, i * 40, shape(colour, 'M-4 -2.5H4V2.5H-4z'))).join('')

/** Both hands on her cheeks. */
const amazed = (): Arm[] => [
  { path: `${LEFT_SHOULDER}C-32 -56 -34 -66 -24 -76`, hand: [-22, -79] },
  { path: `${RIGHT_SHOULDER}C32 -56 34 -66 24 -76`, hand: [22, -79] },
]
/** Ends the album. */
const theEnd = () => sign(shape('paper', 'M-24 -13H24V13H-24z'), 'M-7 -7H-15V7M-15 0H-9M0 -7V7M8 7V-7L16 7V-7')

/** Everybody is there. The jokes of the night come to their end too. */
function surprised(flavour: number): string {
  const asleep = flavour === 1
  return room(206)
    + at(164, 208, entrance(flavour === 2 ? 60 : 46, flavour === 2 ? at(31, -2, mother(), 0.86) : ''))
    + confetti(flavour !== 0) + garland()
    + at(flavour === 2 ? 138 : 164, 212, friend('ines', [], 'astonished', 0, { scale: 0.96 }), 0.96)
    + at(flavour === 2 ? 138 : 164, 212, hands(amazed(), 'red', 'dark-skin', 0.96), 0.96)
    + at(64, 276, friend('karim', cheering(), 'laughing', 2, { scale: 0.88 }), 0.88)
    + at(264, 276, friend('jeanne', [raised('left'), raised('right', flavour === 0 ? at(40, -96, speech()) : '')], 'laughing', -2, { scale: 0.88 }), 0.88)
    + at(42, 352, friend('malo', cheering(), 'laughing', 2, { scale: 0.92 }), 0.92)
    + at(103, 350, friend('zoe', cheering(), 'laughing', 1, { scale: 0.92 }), 0.92)
    + at(164, 332, player(cheering(), 'laughing', 0, { scale: 0.92 }), 0.92)
    + at(226, 350, friend('idriss', [raised('left'), asleep ? { path: `${RIGHT_SHOULDER}C26 -50 30 -44 34 -40`, hand: [35, -38] } : raised('right')], 'laughing', -1, { scale: 0.92 }), 0.92)
    + at(287, 352, friend('leo', [asleep ? { path: `${LEFT_SHOULDER}C-26 -50 -30 -44 -34 -40`, hand: [-34, -38] } : raised('left'), asleep ? armDown('right') : raised('right')], asleep ? 'asleep' : 'laughing', -2, { scale: 0.92 }), 0.92)
    + at(164, 372, table(52, 36)) + at(164, 335, cake('lit'))
    + at(298, 377, theEnd())
}

/** Arms over a face, which `person` draws under it. */
const hands = (arms: Arm[], coat: Colour, skin: Colour, scale: number) =>
  arms.map(({ path, hand: [x, y] }) => limb(coat, path, 8 * scale) + disc(skin, x, y, 5)).join('')

const inTheDark = () =>
  room(166, 'hair') + at(82, 170, entrance(44))
  + at(128, 96, shadow('karim', 'wide'), 0.62) + at(172, 88, shadow('malo'), 0.62) + at(214, 96, shadow('jeanne'), 0.62)
  + at(292, 92, shadow('idriss'), 0.62) + at(254, 66, shadow('leo', 'shut'), 0.62)
  + at(164, 214, table(50, 34)) + at(164, 179, cake('out')) + at(164, 179, `<g class="inverse">${smoke()}</g>`)
  + at(80, 212, friend('ines', [
    { path: `${LEFT_SHOULDER}C-26 -52 -26 -46 -22 -40`, hand: [-21, -38] },
    { path: `${RIGHT_SHOULDER}C26 -52 30 -46 34 -44`, hand: [36, -43] },
  ], 'blowing', 5))
  + line('M108 128h10M106 137h14M108 146h9')
  + at(246, 212, friend('zoe', [
    { path: `${LEFT_SHOULDER}C-26 -52 -28 -60 -32 -66`, hand: [-33, -69], holds: line('M-34 -72l-8 -14') + disc('red', -43, -88, 3) },
    armDown('right'),
  ], 'astonished', -3))
  + at(300, 212, player([
    armDown('left'), { path: `${RIGHT_SHOULDER}C26 -50 28 -46 22 -42`, hand: [21, -41], holds: offPhone(20, -50) },
  ], 'surprised', -3, { scale: 0.86 }), 0.86)

/** As on a stage. */
const pretending = () =>
  room(164) + at(152, 168, entrance(52))
  + patch('lamp', 'M150 -10L78 214C120 226 190 226 232 214L160 -10z')
  + [[92, 40, 'red'], [214, 34, 'sky'], [236, 62, 'red'], [70, 66, 'sky'], [196, 78, 'red'], [112, 76, 'sky']].map(([x, y, colour], i) =>
    turned(Number(x), Number(y), i * 50, shape(colour as Colour, 'M-4 -2.5H4V2.5H-4z'))).join('')
  + at(154, 212, friend('ines', [
    // The back of a hand on her forehead.
    { path: `${RIGHT_SHOULDER}C40 -62 44 -84 30 -100`, hand: [27, -103] },
  ], 'playing', -3, { scale: 1.18 }), 1.18)
  + at(154, 212, hands([{ path: `${LEFT_SHOULDER}C-32 -46 -20 -40 -6 -48`, hand: [-3, -49] }], 'red', 'dark-skin', 1.18) , 1.18)
  + at(50, 212, player([armDown('left'), { path: `${RIGHT_SHOULDER}C26 -52 24 -44 16 -44`, hand: [14, -44] }], 'smile', 4))
  + at(272, 212, friend('karim', [
    { path: `${LEFT_SHOULDER}C-26 -50 -24 -44 -14 -42`, hand: [-12, -42] },
    { path: `${RIGHT_SHOULDER}C26 -50 24 -44 14 -42`, hand: [12, -42] },
  ], 'surprised', 5))
  + line('M306 92V72l12 -3v18') + disc('ink', 303, 92, 3) + disc('ink', 315, 87, 3)
  + shape('sky', 'M240 92C234 101 238 106 241 106S248 101 240 92z')

/** In the door, one hand on the switch: what she sees is on the right. */
const catches = (mood: Mood = 'doubting') =>
  room(158) + at(56, 162, entrance(34)) + shape('paper', 'M108 78h12v18h-12z') + line('M114 84v5')
  + at(56, 208, friend('ines', [armDown('left'), { path: `${RIGHT_SHOULDER}C30 -66 38 -90 50 -112`, hand: [52, -116] }], mood, 4))

const boxCaught = () =>
  catches()
  // The cake is safe with him.
  + at(230, 176, friend('karim', [
    { path: `${LEFT_SHOULDER}C-36 -70 -42 -112 -26 -138`, hand: [-25, -140] }, { path: `${RIGHT_SHOULDER}C36 -70 42 -112 26 -138`, hand: [25, -140] },
  ], 'sorry', -3, { scale: 0.7 }), 0.7) + at(230, 76, cake('new'), 0.6)
  + at(168, 212, box(at(0, 12, friend('malo', cheering(), 'laughing', -3, { legs: [] }))) + leg())
  // « Page un. »
  + at(284, 208, friend('jeanne', [
    { path: `${LEFT_SHOULDER}C-26 -52 -30 -52 -34 -58`, hand: [-35, -61], holds: at(-46, -80, pages(1), 1.3) }, raised('right'),
  ], 'flat', -4))

const handsCaught = () =>
  catches()
  + at(152, 188, friend('zoe', [palm('left'), palm('right')], 'surprised', 0, { scale: 0.84 }), 0.84)
  + at(303, 184, friend('karim', [palm('left'), palm('right')], 'surprised', 0, { scale: 0.84 }), 0.84)
  + at(198, 210, friend('idriss', [armDown('left'), { path: `${RIGHT_SHOULDER}C26 -50 26 -46 28 -42`, hand: [29, -41] }], 'smile', 2))
  + at(256, 210, friend('leo', [{ path: `${LEFT_SHOULDER}C-26 -50 -26 -46 -28 -42`, hand: [-28, -41] }, armDown('right')], 'asleep'))
  + at(296, 214, table(38, 26), 0.72) + at(296, 194, cake('new'), 0.62)
  + line('M266 58h8l-8 9h8M280 38h10l-10 11h10')

const phoneCaught = () =>
  catches()
  + at(144, 204, crouched('zoe', 'surprised', -4), 0.84) + at(286, 206, crouched('malo', 'surprised', -4), 0.9)
  + at(212, 206, friend('karim', [
    { path: `${LEFT_SHOULDER}C-28 -52 -36 -54 -40 -62`, hand: [-41, -65] },
    { path: `${RIGHT_SHOULDER}C36 -58 38 -76 28 -84`, hand: [27, -86], holds: phone(25, -86, true) },
  ], 'sorry', -4))
  + at(247, 214, cake('new'), 0.56)
  // His mother, on the other end. She asks if everybody has eaten.
  + shape('paper', 'M232 40C228 16 244 6 276 6S322 16 320 42S304 74 278 74C270 74 262 73 256 71L244 98L243 65C236 59 233 51 232 40z')
  + at(276, 54, shape('red', 'M-22 -14H22C22 2 12 6 0 6S-22 2 -22 -14z') + line('M-28 -14H28M-10 -21c-4 -5 4 -8 0 -13M2 -21c-4 -5 4 -8 0 -13M14 -21c-4 -5 4 -8 0 -13'))

const CAUGHT = [boxCaught, handsCaught, phoneCaught]

const steam = (x: number, y: number) => line(`M${x} ${y}c-5 -6 5 -9 0 -16M${x + 14} ${y - 2}c-5 -6 5 -9 0 -16M${x + 28} ${y}c-5 -6 5 -9 0 -16`)
const soup = () => shape('lamp', 'M-30 -22H30C32 0 20 6 0 6S-32 0 -30 -22z') + shape('red', 'M-34 -28H34V-20H-34z') + line('M-36 -12c-8 -2 -8 -10 0 -10M36 -12c8 -2 8 -10 0 -10')

const seen = () =>
  room(150) + at(52, 154, entrance(32)) + shape('paper', 'M100 66h12v18h-12z') + line('M106 72v5')
  + at(58, 208, friend('ines', [
    { path: `${RIGHT_SHOULDER}C30 -68 32 -90 44 -116`, hand: [46, -120] },
    { path: `${LEFT_SHOULDER}C-28 -48 -22 -40 -12 -38`, hand: [-10, -36] },
  ], 'smile', 4))
  + at(52, 184, soup(), 0.82) + steam(40, 154)
  + ([['karim', 146, 'sorry'], ['jeanne', 202, 'flat'], ['malo', 258, 'surprised'], ['leo', 306, 'asleep']] as const).map(([who, x, mood]) => at(x, 156, crouched(who, mood, -4), 0.72)).join('')
  + at(166, 210, crouched('zoe', 'surprised', -4), 0.8) + at(226, 212, crouched('idriss', 'smile', -4), 0.86)
  + at(288, 212, crouching(playerHead('surprised', -3), 'lamp', 'paper'), 0.84)

export function endPanel(ending: Ending, flavour: number): string {
  switch (ending) {
    // The last page of the album: the largest.
    case 'rentre': return panel('ending', 394, surprised(flavour))
    case 'eteint': return panel('ending', 220, inTheDark())
    case 'hasard': return panel('ending', 220, pretending())
    case 'arnaque': return panel('ending', 220, CAUGHT[flavour]())
    case 'vu': return panel('ending', 220, seen())
  }
}

// ---------- The map ----------

const PLACE_BOX = [-40, -46, 80, 52] as const
const PLACES: Record<PlaceId, () => string> = {
  piscine: () => shape('sky', 'M-36 0V-18C-28 -24 -20 -12 -12 -18S4 -24 12 -18S28 -24 36 -18V0z') + line('M-26 -6c5 -4 9 4 14 0s9 4 14 0s9 4 14 0')
    + line('M10 -20V-38C10 -44 18 -44 18 -38M24 -20V-38C24 -44 32 -44 32 -38M10 -30H24') + disc('red', -18, -24, 8) + disc('paper', -18, -24, 3),
  supermarche: () => line('M-36 -38H-26L-16 -10H22') + shape('red', 'M-23 -32H30L22 -14H-17z') + line('M-10 -32l3 18M4 -32v18M18 -32l-4 18') + disc('ink', -10, -2, 4) + disc('ink', 18, -2, 4),
  bibliotheque: () => shape('red', 'M-34 0V-38H-22V0z') + shape('pale', 'M-22 0V-32H-11V0z') + shape('sky', 'M-11 0V-41H1V0z') + turned(4, 0, 18, shape('paper', 'M0 0V-36H12V0z')) + line('M-28 -30v8M-5 -33v8'),
}
export const placeDrawing = (id: PlaceId) => drawing('place', PLACE_BOX, PLACES[id]())

const LANDMARK_BOX = [-22, -40, 44, 44] as const
const LANDMARKS: Record<LandmarkId, () => string> = {
  // A letter box, a screen, a fountain.
  poste: () => line('M0 0V-12') + shape('pale', 'M-15 -10V-30C-15 -40 15 -40 15 -30V-10z') + line('M-9 -28H9') + shape('paper', 'M-8 -23H8V-14H-8zM-8 -23L0 -17L8 -23'),
  cinema: () => shape('paper', 'M-19 -36H19V-10H-19z') + shape('ink', 'M-5 -30L7 -23L-5 -16z') + line('M-10 0l4 -10M10 0l-4 -10'),
  fontaine: () => line('M0 -12V-30M0 -30C-4 -38 -14 -36 -14 -24M0 -30C4 -38 14 -36 14 -24M-7 -20v3M7 -20v3') + shape('sky', 'M-20 -12H20C18 -2 12 0 0 0S-18 -2 -20 -12z'),
}
export const landmarkDrawing = (id: LandmarkId) => drawing('landmark', LANDMARK_BOX, LANDMARKS[id]())

/** One pen, no colour: a sign says what a line is about, never what follows from it. */
const SIGNS: Record<SignId, () => string> = {
  porte: () => line('M-9 15V-15H9V15M-14 15H14M4 0v1'),
  tele: () => line('M-14 -8H14V11H-14zM-6 -15L0 -8L7 -15M-7 15H7'),
  enfants: () => line('M-7 -9a4 4 0 1 0 0.1 0M8 -4a3.5 3.5 0 1 0 0.1 0M-7 -1V8M-7 8l-4 7M-7 8l4 7M-13 3H-1M8 3V9M8 9l-3 6M8 9l3 6M3 6H13'),
  chant: () => line('M-5 10V-11L10 -14V7') + disc('ink', -9, 10, 4) + disc('ink', 6, 7, 4),
  bus: () => line('M-14 9V-10H14V9zM-14 0H14M-4 -10V0M5 -10V0') + disc('ink', -7, 11, 3) + disc('ink', 8, 11, 3),
  velos: () => line('M-15 6a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M3 6a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M-9 6L-4 -5H6L9 6M-4 -5L1 6L6 -5M-7 -8H-1M6 -5L4 -11H9'),
  passerelle: () => line('M-15 8C-8 -3 8 -3 15 8M-15 -2C-8 -13 8 -13 15 -2M-15 -4V13M15 -4V13M-6 -10V1M6 -10V1'),
}
export const signDrawing = (id: SignId) => drawing('notice-sign', [-17, -17, 34, 34], SIGNS[id]())
