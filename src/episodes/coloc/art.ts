/** All the drawings of this night. People stand on (0, 0); heads have their chin there. */
import type { Contact, Ending } from '../types'
import type { Sticker, Timetable } from './map'
import {
  FACE_BOX, LEFT_SHOULDER, RIGHT_SHOULDER, armDown, at, cloud, disc, drawing, features, label, limb, line, lookingAtPhone,
  moon, offPhone, panel, person, phone, player, shape, sign, sky, turned, wondering, type Arm, type Colour, type Mood, type Person,
} from '../../ui/parts'

// ---------- Faces ----------

/** Fair hair that nobody combed. */
const maloHead = (mood: Mood = 'flat', look = 0) =>
  disc('light-skin', -19, -21, 4.5) + disc('light-skin', 19, -21, 4.5)
  // The forehead goes up behind the fringe.
  + shape('light-skin', 'M-19 -36V-44H19V-36C19 -10 12 0 0 0S-19 -10 -19 -36z') + features(mood, look)
  + shape('pale', 'M-22 -28L-29 -34L-24 -40L-32 -50L-22 -52L-25 -66L-11 -60L-5 -74L4 -62L18 -71L18 -57L31 -57L24 -45L31 -38L22 -28C20 -34 17 -37 13 -39L7 -33L1 -40L-6 -33L-12 -39C-17 -37 -20 -34 -22 -28z')

/** A straight fringe, round glasses, and a bun held by a pencil. */
const jeanneHead = (mood: Mood = 'flat', look = 0) =>
  line('M-15 -76L15 -62') + disc('hair', 0, -67, 10)
  + shape('hair', 'M-26 -8C-29 -24 -28 -40 -24 -48C-19 -58 -10 -61 0 -61S19 -58 24 -48C28 -40 29 -24 26 -8L15 -6H-15z')
  + shape('light-skin', 'M-19 -36H19C19 -10 12 0 0 0S-19 -10 -19 -36z')
  + shape('hair', 'M-21 -35V-46H21V-35z')
  + `<g transform="translate(${look} 0)">${disc('paper', -8.5, -20, 7.5) + disc('paper', 8.5, -20, 7.5)}</g>` + features(mood, look)

/** A cloud of curls. */
const idrissHead = (mood: Mood = 'flat', look = 0) =>
  shape('ink', 'M-20 -14C-30 -14 -33 -26 -28 -33C-35 -42 -29 -54 -21 -54C-20 -66 -8 -71 0 -64C8 -71 20 -66 21 -54C29 -54 35 -42 28 -33C33 -26 30 -14 20 -14z')
  + shape('dark-skin', 'M-18 -30C-15 -39 -7 -41 0 -40C7 -41 15 -39 18 -30C19 -10 12 0 0 0S-19 -10 -18 -30z') + features(mood, look)
  + disc('lamp', -20, -13, 3.5)

const HEADS: Record<Contact, (mood?: Mood, look?: number) => string> = { malo: maloHead, jeanne: jeanneHead, idriss: idrissHead }

/** During the game, the three have the same eyes and the same mouth. */
export const portrait = (who: Contact) => drawing('face', FACE_BOX, HEADS[who]())

// ---------- People and things ----------

/** In curlers and a dressing gown. */
const neighbour = (arms: Arm[], mood: Mood, look = 0, more: Partial<Person> = {}) => person({
  coat: 'red', skin: 'light-skin', arms,
  pattern: shape('paper', 'M-9 -69L0 -50L9 -69z') + shape('paper', 'M-23 -43C-9 -39 9 -39 23 -43V-37C9 -33 -9 -33 -23 -37z'),
  head: shape('paper', 'M-24 -10C-33 -34 -28 -64 0 -64S33 -34 24 -10z')
    + shape('light-skin', 'M-19 -34C-10 -40 10 -40 19 -34C19 -10 12 0 0 0S-19 -10 -19 -34z') + features(mood, look)
    + [[-23, -38, -60], [-13, -56, -28], [13, -56, 28], [23, -38, 60]].map(([x, y, degrees]) => turned(x, y, degrees, shape('sky', 'M-8 -5H8V5H-8z'))).join(''),
  ...more,
})

/** The bow on (0, 0), the bit to the right. */
const key = () => shape('lamp', 'M6 -3H32V9H25V4H20V8H14V3H6z') + disc('lamp', 0, 0, 9) + disc('paper', 0, 0, 3)

/** The stem on (0, 0), pointing down. */
const banana = () => shape('lamp', 'M-3 -3H3L4 4C14 12 14 30 0 40L-6 36C0 26 -2 14 -4 5z')
/** Half eaten. */
const peeled = () =>
  shape('paper', 'M-6 4C-9 -8 -7 -20 0 -24C6 -20 8 -8 6 4z') + shape('lamp', 'M-7 0L-18 8L-8 10L-6 26H6L8 10L18 8L7 0L0 6z')

/** Seen from the side. The bag hangs over the back wheel, on the left. */
const bicycle = (bag: string) =>
  [-44, 44].map((x) => disc('ink', x, -26, 26) + disc('paper', x, -26, 19) + line(`M${x - 19} -26h38M${x} -45v38`)).join('')
  + limb('red', 'M-44 -26H-4L-18 -66M-44 -26L-16 -62L30 -66L-4 -26M44 -26L28 -76', 5)
  + line('M28 -76L26 -86H42') + shape('ink', 'M-34 -74C-26 -78 -14 -76 -6 -72C-10 -66 -20 -66 -30 -67z') + disc('paper', -4, -26, 6)
  + bag
/** The flap thrown back. */
const openBag = () => shape('ink', 'M-76 -58H-38V-46H-76z') + shape('sky', 'M-78 -58L-74 -76H-40L-36 -58z')
  + shape('sky', 'M-76 -52H-38V-24C-38 -20 -40 -18 -44 -18H-70C-74 -18 -76 -20 -76 -24z')

const washer = () =>
  shape('paper', 'M-34 0L-33 -84H33L34 0z') + line('M-34 -66H34') + disc('red', 20, -75, 3.5) + line('M-24 -75h22')
  + disc('sky', 0, -33, 22) + disc('ink', 0, -33, 14)

/** Washing powder. It stands on feet, with room for a hand under it. */
const powderBox = () =>
  line('M-24 0V-14M24 0V-14')
  + shape('red', 'M-32 -12L-31 -120H31L32 -12z') + shape('paper', 'M-22 -110H22V-56H-22z')
  + [-11, 11].map((x) => shape('lamp', `M${x - 6} -78h12v18h-12z`) + shape('sky', `M${x - 6} -105h12v18h-12z`)).join('') + line('M-22 -82H22')
  + shape('ink', 'M-16 -42H16V-24H-16z')

// ---------- The landing ----------

const bulb = (lit: boolean) =>
  line('M0 -200V-14') + shape('ink', 'M-5 -16H5V-7H-5z') + disc(lit ? 'lamp' : 'paper', 0, 2, 10)
  + (lit ? line('M-18 6l-7 3M18 6l7 3M-11 18l-5 6M11 18l5 6M0 21v7') : '')

/** Bernard. */
const plant = () =>
  line('M0 -22C0 -40 0 -52 -2 -66M0 -30C8 -40 14 -46 18 -50M0 -30C-8 -38 -14 -42 -19 -44')
  + shape('sky', 'M-2 -56C-14 -66 -12 -82 -2 -90C8 -82 9 -66 -2 -56z')
  + shape('sky', 'M10 -42C9 -57 20 -68 33 -67C34 -54 25 -43 10 -42z') + shape('sky', 'M-10 -36C-10 -50 -21 -61 -34 -59C-35 -47 -25 -36 -10 -36z')
  + shape('lamp', 'M-15 -24H15L11 0H-11z') + shape('lamp', 'M-18 -29H18V-20H-18z')

const door = (colour: Colour = 'red') =>
  shape('paper', 'M-45 0V-129H45V0z') + shape(colour, 'M-37 0V-121H37V0z')
  + shape(colour, 'M-27 -110H27V-70H-27z') + shape(colour, 'M-27 -56H27V-12H-27z') + disc('lamp', 29, -63, 4)

const mat = () => shape('dark-skin', 'M-52 -7H52L60 7H-60z')

/** With its skirting board, whose foot is at this height. */
const wall = (y: number, colour: Colour = 'pale') =>
  sky(colour) + shape('paper', `M-600 ${y - 9}H960V${y}H-600z`) + shape('ground', `M-600 ${y}H960V400H-600z`)

const pane = () => shape('sky', 'M-26 -34H26V34H-26z') + at(4, -8, moon(), 0.72) + line('M-32 36H32')

/** Going up to the right. */
function stairs(steps: number): string {
  const [run, rise] = [28, 17]
  const edge = Array.from({ length: steps }, (_, i) => `V${-rise * (i + 1)}H${run * (i + 1)}`).join('')
  const posts = Array.from({ length: steps }, (_, i) => `M${run * i + 14} ${-rise * (i + 1)}v-34`).join('')
  return shape('paper', `M0 0${edge}H900V0z`) + line(posts)
    + limb('red', `M6 ${-rise - 26}L${run * steps + 200} ${-rise - 26 - (rise * (run * steps + 194)) / run}`, 5)
}

const SCENE_BOX = [0, 0, 360, 200] as const
const SHORT_SCENE_BOX = [0, 0, 360, 92] as const

const landing = () => drawing('tall', SCENE_BOX,
  wall(158) + at(82, 66, pane()) + at(36, 160, plant()) + at(284, 162, stairs(5))
  + at(180, 158, door()) + at(256, 34, bulb(true))
  + at(180, 187, mat()) + at(180, 188, lookingAtPhone(0.64), 0.64), 'xMidYMax')

const shortLanding = () => drawing('short', SHORT_SCENE_BOX,
  wall(70) + at(104, 32, pane(), 0.55) + at(56, 74, plant(), 0.66) + at(276, 74, stairs(5), 0.7)
  + at(180, 70, door(), 0.62) + at(238, 20, bulb(true), 0.66)
  + at(180, 85, mat(), 0.7) + at(180, 86, lookingAtPhone(0.46), 0.46), 'xMidYMax')

/** The style sheet shows the one that fits. */
export const landingScene = () => `<div class="scene">${landing()}${shortLanding()}</div>`

/** The cover of the album: at home, but for a door. */
export const cover = () => drawing('cover-drawing', [0, 20, 160, 150],
  wall(144) + at(80, 144, door(), 0.94) + at(25, 148, plant(), 0.62) + at(141, 54, bulb(true), 0.68)
  + at(80, 160, mat()) + at(80, 161, lookingAtPhone(0.86), 0.86))

// ---------- Endings ----------

const playerWith = (hand: Arm, mood: Mood, left = armDown('left')) => player([left, hand], mood, 4)
const reaching = (): Arm => ({ path: `${RIGHT_SHOULDER}C28 -58 36 -60 44 -58`, hand: [47, -58] })
const darkPhone: Arm = { path: `${LEFT_SHOULDER}C-26 -52 -30 -52 -34 -58`, hand: [-35, -60], holds: offPhone(-37, -70) }

// Across the street: a lit door in the front of a house.

const houseFront = (colour: Colour) =>
  sky(colour) + shape('ground', 'M-10 172H340V230H-10z')
  + shape('paper', 'M168 176V-10H340V176z') + shape('pale', 'M196 176V44H282V176z')
  + shape('lamp', 'M302 70H340V112H302z') + line('M321 70V112')
  + shape('paper', 'M188 176H290V186H188z')

/** What she gives in one hand. */
const gives = (thing: string): Arm => ({ path: `${LEFT_SHOULDER}C-28 -52 -36 -54 -44 -58`, hand: [-46, -59], holds: thing })

const keyFromNeighbour = (above = at(38, 34, moon()) + at(118, 36, cloud(), 0.9)) =>
  houseFront('sky') + above
  + at(240, 184, neighbour([gives(turned(-54, -62, 180, key())), armDown('right')], 'smile', -3))
  + at(76, 208, playerWith(reaching(), 'smile'))

const catHead = (colour: Colour) =>
  shape(colour, 'M-13 -4L-12 -19L-4 -12H4L12 -19L13 -4C13 7 6 11 0 11S-13 7 -13 -4z')
const catFace = () => line('M-5 -3v2M5 -3v2M-3 4l3 2l3 -2')
const cat = (colour: Colour) =>
  line('M12 -4C24 -4 24 -16 20 -22') + shape(colour, 'M-12 0C-14 -16 -8 -26 0 -26S14 -16 12 0z') + at(0, -32, catHead(colour) + catFace())

const neighbourTalks = () =>
  houseFront('sky')
  + shape('paper', 'M34 38C30 16 60 10 110 12S186 18 184 44C184 66 178 70 168 72L200 92L146 76C90 80 38 76 34 38z')
  + at(66, 46, catHead('red') + catFace()) + at(108, 46, catHead('paper') + catFace()) + at(150, 46, catHead('lamp') + catFace())
  + at(244, 184, neighbour([
    { path: `${LEFT_SHOULDER}C-28 -58 -32 -68 -32 -76`, hand: [-32, -80] },
    { path: `${RIGHT_SHOULDER}C28 -56 34 -62 38 -70`, hand: [39, -73] },
  ], 'laughing', -3))
  + at(196, 208, cat('paper')) + at(296, 210, cat('red'))
  + at(66, 212, player([armDown('left'), armDown('right')], 'flat', 3))

const candle = (x: number, y: number) =>
  at(x, y, shape('paper', 'M-5 0V-22H5V0z') + line('M0 -22v-4') + shape('lamp', 'M0 -44C8 -36 7 -27 0 -27S-8 -36 0 -44z') + line('M0 -53v-8'))

const candleFromNeighbour = () =>
  houseFront('hair')
  + at(240, 184, neighbour([
    gives(turned(-54, -62, 180, key())),
    { path: `${RIGHT_SHOULDER}C28 -50 42 -50 49 -56`, hand: [51, -59], holds: candle(51, -62) },
  ], 'smile', -3))
  + at(76, 208, playerWith(reaching(), 'smile', darkPhone))

// The yard, and the bicycle.

const yard = (colour: Colour, lit: Colour) =>
  sky(colour) + shape('paper', 'M150 152V-10H340V152z')
  + [184, 246, 308].map((x) => shape(lit, `M${x - 14} 14h28v34h-28z`) + line(`M${x} 14v34`)).join('')
  + shape('ground', 'M-10 150C80 146 240 146 340 150V230H-10z')

/** « CLÉ », says the label. */
const keyBag = () =>
  shape('paper', 'M-23 0H23L25 62H-25z') + line('M-23 8H23')
  + at(-11, 20, key(), 0.85) + sign(shape('pale', 'M-19 34H19V56H-19z'), 'M-6 42C-13 39 -14 52 -6 50M-1 41V51H4M14 43H8V51H14M8 47H12M10 39l3 -1')

const keyInTheBag = (above = at(38, 34, moon()) + at(116, 34, cloud(), 0.8)) =>
  yard('sky', 'lamp') + above
  + at(246, 200, bicycle(openBag()), 1.12)
  + at(60, 208, playerWith({ path: `${RIGHT_SHOULDER}C30 -58 44 -66 54 -76`, hand: [56, -79], holds: at(58, -78, keyBag()) }, 'smile'))

/** On the ground, the legs straight out to the right. */
const sitting = (arms: Arm[], mood: Mood) =>
  limb('paper', 'M12 -37L46 -37M12 -30L58 -29', 7)
  + shape('ink', 'M42 -31V-50C47 -53 53 -49 52 -43L51 -31z') + shape('ink', 'M54 -24V-43C59 -46 65 -42 64 -36L63 -24z')
  + player(arms, mood, 3, { legs: [] })

const bananaByTheBicycle = () =>
  yard('sky', 'lamp') + at(38, 34, moon())
  + at(246, 196, bicycle(openBag()), 1.12)
  + turned(180, 124, -8, shape('pale', 'M-15 -20H15V6H-15z') + line('M-8 -13h15M-8 -6h11'))
  + at(66, 232, sitting([
    { path: `${LEFT_SHOULDER}C-28 -52 -30 -44 -24 -36`, hand: [-22, -33] },
    { path: `${RIGHT_SHOULDER}C30 -54 36 -58 38 -66`, hand: [39, -70], holds: at(40, -96, peeled(), 1.1) },
  ], 'flat'))

const pump = () => line('M0 0V-8M-9 -40H9') + shape('red', 'M-5 -8V-34H5V-8z') + line('M0 -34V-40')

const bananaInTheDark = () =>
  yard('hair', 'hair')
  + at(246, 198, bicycle(openBag()), 1.12)
  + turned(98, 208, 82, pump()) + at(158, 205, key())
  + at(64, 208, playerWith({ path: `${RIGHT_SHOULDER}C28 -60 36 -68 42 -76`, hand: [44, -79], holds: turned(46, -80, 200, banana()) }, 'surprised', darkPhone))

// The laundrette, lit all night.

const laundrette = (behind: string) =>
  sky('pale') + behind + shape('ground', 'M-10 158H340V230H-10z')

/** The night outside. */
const shopWindow = (above = at(38, 54, moon(), 0.9)) => shape('hair', 'M-20 20H108V116H-20z') + above

const keyInTheHandkerchief = (above?: string) =>
  laundrette(shopWindow(above) + at(166, 164, washer()) + at(302, 164, washer()))
  + at(236, 172, powderBox(), 1.08)
  + at(56, 210, playerWith({
    path: `${RIGHT_SHOULDER}C28 -56 38 -56 46 -58`, hand: [50, -58],
  }, 'smile')
  // Laid over the open hand, which it hides, its corners hanging.
  + shape('paper', 'M32 -62C40 -69 64 -69 72 -62C76 -52 79 -42 84 -34C76 -36 70 -39 66 -43C62 -37 58 -31 52 -26C46 -31 42 -37 38 -43C34 -39 28 -36 21 -34C26 -42 29 -52 32 -62z')
    + line('M38 -43C37 -49 38 -54 40 -58M66 -43C67 -49 66 -54 64 -58') + at(38, -76, key()))

const sock = () => shape('sky', 'M-9 0H9V26C16 30 26 32 26 40C26 48 14 48 4 46C-6 44 -9 38 -9 30z') + shape('red', 'M-10 -4H10V6H-10z') + line('M-9 16H9M-9 24H8')

const bench = () => line('M-50 -18V0M50 -18V0') + shape('red', 'M-62 -26L62 -27V-18L-62 -17z')

const sockAtTheLaundrette = () =>
  laundrette([40, 112, 184].map((x) => at(x, 164, washer())).join('') + at(276, 172, powderBox(), 1.08))
  + at(86, 206, bench())
  + at(76, 208, player([
    { path: `${LEFT_SHOULDER}C-28 -50 -34 -44 -36 -36`, hand: [-37, -33] },
    { path: `${RIGHT_SHOULDER}C28 -58 38 -58 46 -62`, hand: [48, -64], holds: at(50, -62, sock()) },
  ], 'sorry', 3))

/** The feet to the left, the head to the right, a cheek on the floor. */
const lyingDown = (mood: Mood, arms: Arm[]) => turned(0, 0, 90, player(arms, mood))

const underTheBox = () =>
  laundrette(shopWindow() + at(160, 164, washer()) + at(302, 164, washer()))
  + limb('lamp', 'M90 200C120 220 180 212 224 206', 8) + disc('paper', 228, 205, 5) + turned(262, 207, 180, key())
  + at(236, 200, powderBox(), 1.08)
  + at(28, 184, lyingDown('flat', [armDown('left')]))
  + turned(176, 184, 80, phone(0, 0, false))

const WELCOME = 'M-84 -8V8M-84 -8C-74 -8 -74 0 -84 0C-72 0 -72 8 -84 8M-65 -8V8M-46 -8H-55V8H-46M-55 0H-48M-37 8V-8L-27 8V-8M-18 -8L-12 8L-6 -8M13 -8H4V8H13M4 0H11M22 8V-8L32 8V-8M41 -8V3C41 10 51 10 51 3V-8M69 -8H60V8H69M60 0H67'

const onTheMat = () =>
  wall(132, 'hair') + at(164, 132, door(), 0.94) + at(286, 134, plant(), 0.9) + at(248, 34, bulb(false))
  + sign(shape('dark-skin', 'M53 154H275L300 216H28z'), '') + at(171, 200, sign('', WELCOME))
  + at(102, 150, lyingDown('flat', [armDown('left'), armDown('right')]))

const PANELS: Record<Exclude<Ending, 'arnaque' | 'vu'>, Record<Contact, () => string>> = {
  rentre: { malo: () => keyFromNeighbour(), jeanne: () => keyInTheBag(), idriss: () => keyInTheHandkerchief() },
  eteint: { malo: candleFromNeighbour, jeanne: bananaInTheDark, idriss: underTheBox },
  hasard: {
    malo: () => keyFromNeighbour(wondering(90, 38)), jeanne: () => keyInTheBag(wondering(74, 38)), idriss: () => keyInTheHandkerchief(wondering(72, 38)),
  },
}
/** Where the key has been, and is no more. */
const TAKEN_BACK: Record<Contact, () => string> = { malo: neighbourTalks, jeanne: bananaByTheBicycle, idriss: sockAtTheLaundrette }

export function endPanel(ending: Ending, right: Contact, went: Contact | null): string {
  const draw = ending === 'vu' ? onTheMat : ending === 'arnaque' ? TAKEN_BACK[went!] : PANELS[ending][right]
  return panel('ending', 220, draw())
}

// ---------- The three moments, for the end only ----------

/** Cut at the waist by the frame. The key is in the hand on the right, this far above the ground. */
const hides = (who: Contact, coat: Colour, skin: Colour, height: number, pattern = '') => at(29, 148, person({
  coat, skin, pattern, head: HEADS[who]('smile', 3), scale: 0.76,
  arms: [armDown('left'), { path: `${RIGHT_SHOULDER}C26 -52 32 ${2 - height} 38 ${-height}`, hand: [40, -height], holds: at(50, -height - 4, key()) }],
}), 0.76)

const MOMENTS: Record<Contact, () => string> = {
  malo: () => sky() + shape('paper', 'M54 130V-10H140V130z') + shape('pale', 'M62 130V14H140V130z')
    + at(86, 148, neighbour([], 'smile', -3, { scale: 0.76 }), 0.76)
    + hides('malo', 'sky', 'light-skin', 44),
  jeanne: () => sky() + shape('ground', 'M-10 108H130V140H-10z')
    + at(137, 120, bicycle(openBag()), 0.9)
    + line('M68 32V14L86 10V28') + disc('ink', 65, 32, 3) + disc('ink', 83, 28, 3)
    + hides('jeanne', 'red', 'light-skin', 82, line('M0 -68V-30')),
  idriss: () => sky('pale') + shape('ground', 'M-10 104H130V140H-10z')
    + hides('idriss', 'paper', 'dark-skin', 50, line('M-22 -44C-8 -40 8 -40 22 -44')) + at(88, 108, powderBox(), 0.8),
}

export const momentPanel = (who: Contact) => `<div class="panel">${drawing('moment', [0, 0, 112, 124], MOMENTS[who]())}</div>`

// ---------- The tram timetable ----------

/** Facing right. */
const tram = () =>
  line('M0 -86L-14 -98L0 -110') + line('M-600 -110H700')
  + shape('paper', 'M-130 -12V-70C-130 -80 -124 -86 -114 -86H104C120 -86 132 -60 136 -12z')
  + shape('red', 'M-131 -34H133L136 -12H-131z')
  + [-112, -40, 32].map((x) => shape('lamp', `M${x} -74h28v30h-28z`)).join('') + shape('lamp', 'M82 -74H104C112 -72 118 -58 121 -44H82z')
  + [-76, -4].map((x) => shape('sky', `M${x} -74h26v62h-26zM${x + 13} -74v62`)).join('')
  + [-96, -72, 60, 84].map((x) => disc('ink', x, -8, 8)).join('')

const LETTER_T = 'M-7 -7H7M0 -7V8'

/** For the evening of 31 October, on the edge of the board. */
const STICKERS: Record<Sticker, () => string> = {
  ghost: () => shape('paper', 'M-13 14V-4C-13 -20 13 -20 13 -4V14L7 9L0 14L-7 9z') + line('M-5 -5v2M5 -5v2'),
  pumpkin: () => line('M0 -11V-18') + shape('lamp', 'M0 -11C-10 -16 -19 -9 -18 2C-18 12 -9 16 0 13C9 16 18 12 18 2C19 -9 10 -16 0 -11z') + line('M-6 -2v2M6 -2v2M-6 7h12'),
  bat: () => shape('ink', 'M0 6C-5 0 -10 2 -12 8C-15 0 -21 0 -26 3C-23 -9 -14 -13 -7 -7L-5 -13L0 -9L5 -13L7 -7C14 -13 23 -9 26 3C21 0 15 0 12 8C10 2 5 0 0 6z'),
}

/** The board of the stop: when the first tram comes, and how long after it the last one. The sum is for the player. */
export const timetable = ({ first, after, sticker }: Timetable) => drawing('plan-drawing', [0, 0, 328, 398],
  sky() + at(296, 34, moon(), 0.8)
  + shape('ground', 'M-600 344H960V700H-600z') + line('M-600 362H960M-600 372H960')
  + limb('paper', 'M40 366V40', 7)
  + shape('paper', 'M16 62L312 60V232L16 234z')
  + shape('red', 'M16 62L312 60V100L16 102z')
  + at(40, 36, sign(disc('lamp', 0, 0, 19), LETTER_T))
  + shape('pale', 'M30 68H226V95H30z') + label(40, 87, 'Tram de ta rue, ce soir')
  // One way only: the line ends with its last tram.
  + limb('sky', 'M66 168H262', 7) + line('M156 160l8 8l-8 8')
  + disc('lamp', 66, 168, 10) + disc('lamp', 262, 168, 10)
  + label(42, 144, 'Premier') + label(47, 205, first)
  + label(238, 144, 'Dernier') + label(163 - 4 * after.length, 144, after) + label(131, 205, 'plus tard')
  + label(231, 205, 'puis rien')
  + at(274, 82, STICKERS[sticker]())
  + at(186, 372, tram()))
