/** All the drawings of this night. People stand on (0, 0); heads have their chin there. */
import type { Contact, Ending } from '../types'
import { at, disc, drawing, limb, line, panel, patch, shape, sign, stripes, type Colour } from '../../ui/parts'

// ---------- Faces ----------

type Mood = 'flat' | 'calm' | 'smile' | 'asleep' | 'surprised' | 'sorry'

const OPEN_EYES = 'M-8 -22v4M8 -22v4'
const FLAT_MOUTH = 'M-5 -9h10'
const MOODS: Record<Mood, [eyes: string, mouth: string]> = {
  flat: [OPEN_EYES, FLAT_MOUTH],
  // Seen from afar, a wider mouth looks like a moustache.
  calm: [OPEN_EYES, 'M-2 -10h4'],
  smile: [OPEN_EYES, 'M-6 -11c3 5 9 5 12 0'],
  asleep: ['M-12 -20c2 3 5 3 7 0M5 -20c2 3 5 3 7 0', 'M-2 -9h5'],
  surprised: [OPEN_EYES, 'M-2 -9c0 -4 4 -4 4 0s-4 4 -4 0z'],
  sorry: [OPEN_EYES, 'M-6 -7c3 -5 9 -5 12 0'],
}

/** During the game, the flat mood is the only one: a face must never hint at who lies. */
const features = (mood: Mood, look = 0) =>
  `<g class="features" transform="translate(${look} 0)">${MOODS[mood].map(line).join('')}</g>`

const FACE = 'M-19 -34C-10 -36 -3 -42 0 -48C3 -42 10 -36 19 -34C19 -10 12 0 0 0S-19 -10 -19 -34z'

const bobbleHat = () =>
  disc('paper', 0, -72, 7)
  + shape('hat', 'M-24 -38C-24 -58 -13 -67 0 -67S24 -58 24 -38z')
  + shape('paper', 'M-26 -43C-12 -48 12 -48 26 -43C28 -39 28 -35 26 -31C12 -36 -12 -36 -26 -31C-28 -35 -28 -39 -26 -43z')

const longHair = () => shape('hair', 'M-30 8C-25 0 -31 -20 -30 -38C-29 -58 -16 -69 0 -69S29 -58 30 -38C31 -20 25 0 30 8C23 12 14 9 9 4H-9C-14 9 -23 12 -30 8z')

const leoHead = (mood: Mood = 'flat', look = 0) =>
  disc('light-skin', -19, -21, 4.5) + disc('light-skin', 19, -21, 4.5)
  + shape('light-skin', FACE) + features(mood, look) + bobbleHat()

const inesHead = (mood: Mood = 'flat', look = 0) =>
  longHair() + shape('dark-skin', FACE) + features(mood, look)
  + shape('lamp', 'M11 -53l11 6l-3 6l-11 -6z')

/** Léo's sister or brother, as the night has it: his skin, hair to the ears. */
const siblingHead = () =>
  shape('ink', 'M-20 -20C-27 -45 -17 -57 0 -57S27 -45 20 -20z')
  + shape('light-skin', 'M-18 -31C-8 -31 2 -35 8 -41C10 -36 14 -32 18 -31C18 -10 11 0 0 0S-18 -10 -18 -31z')
  + features('calm')

/** The player, in a yellow raincoat with the hood up. Yellow is also the colour of their messages. */
const playerHead = (mood: Mood | null = 'flat', look = 0) =>
  shape('lamp', 'M-19 3C-28 -20 -21 -44 -4 -50C0 -56 8 -57 13 -54C11 -51 11 -49 12 -46C25 -38 27 -17 19 3C8 8 -8 8 -19 3z')
  + '<ellipse class="paper" cx="0" cy="-20" rx="14" ry="15"/>'
  + (mood ? at(0, -7, features(mood, look), 0.72) : line('M-5 -22v3M5 -22v3'))

const FACE_BOX = [-34, -81, 68, 96] as const

export const portrait = (who: Contact) =>
  drawing('face', FACE_BOX, who === 'leo' ? leoHead() : inesHead())

// ---------- People ----------

interface Arm {
  /** From the shoulder. */
  path: string
  hand: [x: number, y: number]
  holds?: string
}

interface Person {
  head: string
  coat: Colour
  skin: Colour
  arms: Arm[]
  legs?: string[]
  /** Drawn on the coat. */
  pattern?: string
  scale?: number
}

const STANDING = ['M-8 -36L-9 -7', 'M8 -36L9 -7']
const LEFT_SHOULDER = 'M-17 -60'
const RIGHT_SHOULDER = 'M17 -60'

const shoe = (leg: string) => {
  const [x, y] = leg.split('L')[1].split(' ').map(Number)
  return shape('ink', `M${x - 6} ${y + 6}C${x - 6} ${y - 2} ${x + 5} ${y - 2} ${x + 7} ${y + 6}z`)
}

function person({ head, coat, skin, arms, legs = STANDING, pattern = '', scale = 1 }: Person): string {
  return legs.map((leg) => limb('paper', leg, 7 * scale) + shoe(leg)).join('')
    + shape(coat, 'M-15 -70C-21 -60 -23 -46 -24 -29C-10 -25 10 -25 24 -29C23 -46 21 -60 15 -70z') + pattern
    + arms.map(({ path, hand: [x, y], holds = '' }) => limb(coat, path, 8 * scale) + holds + disc(skin, x, y, 5)).join('')
    + at(0, -66, head)
}

const phone = (x: number, y: number, lit: boolean) =>
  shape('ink', `M${x - 7} ${y - 12}h14v22h-14z`)
  + (lit ? `<path class="paper bare screen-light" d="M${x - 4} ${y - 8}h8v14h-8z"/>` : '')

/** Without a mood, seen from too far for a mouth. */
const player = (arms: Arm[], mood: Mood | null = 'flat', look = 0, more: Partial<Person> = {}) =>
  person({ head: playerHead(mood, look), coat: 'lamp', skin: 'paper', arms, ...more })
const leo = (arms: Arm[], mood: Mood, look = 0) =>
  person({ head: leoHead(mood, look), coat: 'sky', skin: 'light-skin', arms })
const ines = (arms: Arm[], mood: Mood, look = 0, more: Partial<Person> = {}) =>
  person({ head: inesHead(mood, look), coat: 'red', skin: 'dark-skin', arms, ...more })

const armDown = (side: 'left' | 'right'): Arm => side === 'left'
  ? { path: `${LEFT_SHOULDER}C-24 -52 -25 -46 -25 -38`, hand: [-25, -34] }
  : { path: `${RIGHT_SHOULDER}C24 -52 25 -46 25 -38`, hand: [25, -34] }
const holdsPhone = (lit: boolean): Arm => ({ path: `${RIGHT_SHOULDER}C26 -48 30 -46 33 -52`, hand: [34, -52], holds: phone(36, -62, lit) })

// ---------- Street ----------

const N4 = 'M-9 5V-5L-2 5V-5M6 6V-6L1 2H9'
const P = 'M-3 7V-7H1C7 -7 7 1 1 1H-3'

/** Both signs have the same size: neither place looks like the right one. */
const busSign = () => line('M0 0V-92') + at(0, -104, sign(disc('lamp', 0, 0, 15), N4))
const parkingSign = () => line('M0 0V-92') + at(0, -104, sign(shape('lamp', 'M-14 -14L14 -13V14L-14 13z'), P))

/** The seat is 20 above the ground. */
const bench = (half = 33) =>
  line(`M${7 - half} -16V0M${half - 7} -16V0M${5 - half} -34V-16M${half - 5} -34V-16`)
  + [-20, -38].map((y) => shape('red', `M${-half} ${y}L${half} ${y - 1}V${y + 7}L${-half} ${y + 8}z`)).join('')

const shelter = () =>
  shape('paper', 'M-40 0V-74H40V0z') + shape('pale', 'M-31 0V-54H31V0z') + at(0, 0, bench(), 0.85)
  + shape('sky', 'M-45 -80L45 -83V-72L-45 -69z')

/** The way down to the parking, open and lit like the shelter. */
const parkingEntrance = () =>
  shape('paper', 'M-40 0V-74H40V0z') + shape('pale', 'M-31 0V-54H31V0z')
  + shape('ground', 'M-31 0L-13 -26H13L31 0z') + line('M-13 -26V-54M13 -26V-54')
  + stripes('M-26 -46H26', 5)
  + shape('sky', 'M-45 -83L45 -80V-69L-45 -72z')

const lamp = () =>
  line('M-30 -134C-26 -146 0 -146 0 -128V0M0 -128C0 -146 26 -146 30 -134')
  + [-30, 30].map((x) => at(x, -134, shape('lamp', 'M-10 0H10L6 12H-6z'))).join('')

const windows = (columns: number[], rows: number[]) =>
  rows.map((y) => columns.map((x) => shape('lamp', `M${x} ${y}h11v13h-11z`)).join('')).join('')
const partyHall = () =>
  shape('paper', 'M-50 0V-66L0 -76L50 -66V0z') + windows([-42, -24, 13, 31], [-54, -30])
  + line('M-50 -66C-40 -56 -26 -58 -20 -70M20 -70C26 -58 40 -56 50 -66')

/** Everyone else is asleep. */
const moon = () => disc('paper', 0, 0, 16) + line('M-9 -2c2 2 4 2 6 0M3 -2c2 2 4 2 6 0M-1 6h2')
const cloud = () => shape('paper', 'M-24 8C-32 6 -30 -6 -20 -5C-18 -16 -2 -17 2 -8C10 -13 20 -8 18 -1C28 -2 28 8 20 8z')

const sky = (colour: Colour = 'sky') => patch(colour, 'M-600 -600H960V400H-600z')

const STREET_BOX = [0, 0, 360, 200] as const
const SHORT_STREET_BOX = [0, 0, 360, 92] as const

/** Facing us, the phone in both hands: the player leans towards neither place. */
const lookingAtPhone = (scale: number) => player([
  { path: `${LEFT_SHOULDER}C-24 -50 -20 -44 -11 -44`, hand: [-11, -42] },
  { path: `${RIGHT_SHOULDER}C24 -50 20 -44 11 -44`, hand: [11, -42], holds: at(0, -50, phone(0, 0, true), 1.4) },
], null, 0, { scale })

/**
 * The player halfway between the two places, with a path to each. Both places have the same size,
 * the same light and the same distance to the lamp: neither may look like the right one.
 * The lamp stands behind the hall, so that its post does not grow out of the hood.
 */
const street = () => drawing('tall', STREET_BOX,
  sky() + at(230, 23, moon()) + at(122, 28, cloud())
  + shape('ground', 'M-600 158C-200 152 40 150 180 150S560 152 960 158V400H-600z')
  + at(180, 172, lamp(), 0.92) + at(180, 151, partyHall())
  + limb('paper', 'M49 158C52 182 110 185 180 185S308 182 311 158', 15)
  + at(49, 158, parkingEntrance()) + at(107, 164, parkingSign())
  + at(311, 158, shelter()) + at(253, 164, busSign())
  + at(180, 189, lookingAtPhone(0.58), 0.58), 'xMidYMax')

const shortStreet = () => drawing('short', SHORT_STREET_BOX,
  sky() + at(220, 20, moon(), 0.75) + at(142, 24, cloud(), 0.7)
  + shape('ground', 'M-600 68C-200 64 40 62 180 62S560 64 960 68V400H-600z')
  + limb('paper', 'M62 68C64 80 110 81 180 81S296 80 298 68', 8)
  + at(62, 68, parkingEntrance(), 0.66) + at(110, 72, parkingSign(), 0.56)
  + at(298, 68, shelter(), 0.66) + at(250, 72, busSign(), 0.56)
  + at(180, 86, lookingAtPhone(0.5), 0.5), 'xMidYMax')

/** The style sheet shows the one that fits. */
export const streetScene = () => `<div class="scene">${street()}${shortStreet()}</div>`

// ---------- Vehicles ----------

const wheel = (x: number) => disc('ink', x, -13, 13) + disc('paper', x, -13, 4)

const car = (colour: Colour, driver: string, passenger = '') =>
  shape(colour, 'M-84 -30L-62 -52L-50 -98C-48 -104 -44 -106 -38 -106H22C29 -106 33 -104 37 -98L56 -52L80 -30z')
  + shape('paper', 'M-54 -48L-43 -92C-42 -96 -40 -97 -37 -97H-7V-48z') + shape('paper', 'M2 -48V-97H20C25 -97 27 -96 29 -92L47 -48z')
  + at(-27, -50, passenger, 0.6) + at(18, -52, driver, 0.6)
  + shape(colour, 'M-84 -16C-87 -36 -80 -46 -62 -49H56C74 -47 86 -40 86 -24V-16z')
  + line('M-2 -48V-20M-18 -37h8M28 -37h8') + shape('lamp', 'M85 -37C78 -38 74 -35 75 -29L86 -27z')
  + wheel(-50) + wheel(52)

/** Facing left. */
const bus = () =>
  shape('paper', 'M-102 -14L-99 -102C-98 -110 -94 -114 -86 -114H96C100 -114 102 -110 102 -104V-14z')
  + shape('red', 'M-101 -46H102V-34H-101z')
  + [-10, 26, 62].map((x) => shape('lamp', `M${x} -94h28v36h-28z`)).join('')
  + shape('sky', 'M-48 -94H-20V-14H-48zM-34 -94V-14') + shape('lamp', 'M-100 -88H-58V-56H-101z')
  + at(-77, -101, sign(shape('lamp', 'M-17 -11H20V10H-22z'), N4), 0.95)
  + shape('lamp', 'M-102 -30C-93 -30 -93 -19 -102 -19z')
  + wheel(-72) + wheel(62)

// ---------- Endings ----------

const puddle = (x: number, y: number, scale = 1) =>
  at(x, y, shape('sky', 'M-22 0C-28 -7 -8 -6 -2 -8C12 -11 30 -6 22 0C16 6 -14 6 -22 0z'), scale)
const snores = (x: number, y: number) => line(`M${x} ${y}h7l-7 8h7M${x + 12} ${y - 14}h9l-9 10h9`)

const pillar = (x: number) => shape('paper', `M${x} -10V176H${x + 28}V-10z`) + shape('red', `M${x} 52H${x + 28}V76H${x}z`)

const fries = (x: number, y: number) =>
  shape('lamp', `M${x - 9} ${y - 8}l-3 -14h5l2 8l0 -13h5l1 12l3 -11l5 1l-2 17z`)
  + shape('red', `M${x - 11} ${y - 9}C${x - 4} ${y - 5} ${x + 4} ${y - 5} ${x + 11} ${y - 9}L${x + 6} ${y + 12}H${x - 6}z`)

const homeWithLeo = () =>
  sky('pale') + shape('ground', 'M-10 158H340V230H-10z') + pillar(76)
  + at(238, 178, car('sky', siblingHead()))
  + shape('paper', 'M288 44c-9 -1 -9 -13 1 -13c2 -9 15 -10 18 -2c10 0 10 14 1 15z') + line('M280 57c4 -1 6 -3 7 -5')
  + at(44, 206, player([armDown('left'), { path: `${RIGHT_SHOULDER}C24 -50 30 -50 37 -57`, hand: [39, -59] }], 'smile', 3))
  + at(136, 208, leo([
    { path: `${LEFT_SHOULDER}C-26 -50 -36 -54 -44 -63`, hand: [-45, -65], holds: shape('lamp', 'M-50 -69L-46 -92H-39L-42 -67z') },
    { path: `${RIGHT_SHOULDER}C28 -46 24 -40 15 -40`, hand: [13, -40], holds: fries(12, -50) },
  ], 'smile', -3))

const homeWithInes = (above = at(38, 34, moon())) =>
  sky() + above + at(112, 30, cloud())
  + shape('ground', 'M-10 150H340V230H-10z')
  + at(343, 160, bus(), 1.05)
  // A free place, Inès, then the wet end of the bench.
  + at(166, 206, bench(47), 1.7)
  + shape('sky', 'M186 172C184 166 196 167 204 165C216 162 236 165 238 171C240 177 234 176 233 182C232 189 227 189 227 182C226 178 219 177 217 181C216 194 209 194 209 183C208 177 199 178 197 181C195 186 190 184 190 178C189 175 187 175 186 172z')
  + puddle(218, 211)
  + at(152, 200, ines([
    { path: `${LEFT_SHOULDER}C-28 -54 -38 -46 -40 -34`, hand: [-41, -29] },
    { path: `${RIGHT_SHOULDER}C26 -50 27 -42 22 -34`, hand: [20, -31] },
  ], 'smile', -3))
  + at(40, 210, player([armDown('left'), { path: `${RIGHT_SHOULDER}C26 -56 32 -70 34 -80`, hand: [35, -84] }], 'smile', 3))

const darkStairs = () =>
  sky('hair')
  + shape('pale', 'M176 230V56H340V230z')
  + shape('ground', 'M-10 84H34V110H76V136H118V162H160V188H340V230H-10z')
  + at(250, 198, car('sky', siblingHead(), leoHead('asleep')), 0.84)
  + at(97, 144, player([
    { path: `${LEFT_SHOULDER}C-26 -52 -30 -52 -34 -58`, hand: [-35, -60], holds: `<g class="inverse">${phone(-37, -70, false)}</g>` },
    { path: `${RIGHT_SHOULDER}C28 -58 36 -60 44 -58`, hand: [47, -58] },
  ], 'surprised', 4))
  + snores(190, 98)

const phoneOffAtTheBench = () =>
  sky() + at(38, 34, moon())
  + shape('ground', 'M-10 158H340V230H-10z')
  + at(136, 184, lamp(), 1.15)
  + at(194, 206, bench(), 1.35) + puddle(184, 210)
  + shape('paper', 'M182 74C180 64 188 62 206 62S232 62 232 76S228 90 222 90L236 100L212 91C190 92 183 88 182 74z') + line('M196 77v0M207 77v0M218 77v0')
  + at(272, 208, ines([
    armDown('left'), { path: `${RIGHT_SHOULDER}C30 -58 35 -72 37 -88`, hand: [38, -92] },
  ], 'smile', -3))
  + at(56, 208, player([armDown('left'), holdsPhone(false)], 'surprised', 3))

const fakeDriver = () =>
  shape('light-skin', FACE) + features('smile', 3)
  + shape('ink', 'M-22 -36C-22 -56 -12 -60 0 -60S22 -56 22 -40L34 -34V-31H-22z')

/** Homemade, and not quite straight. */
const taxiSign = () =>
  sign(shape('lamp', 'M-34 -103L-30 -125H18L22 -103z'),
    'M-24 -119l4 9l4 -9M-11 -119h10M-6 -119v9M13 -118c-6 -3 -10 0 -10 4s4 6 10 4')

const fakeRide = () =>
  sky() + at(122, 32, moon())
  + shape('ground', 'M-10 156H340V230H-10z')
  + at(22, 176, busSign()) + at(62, 180, bench(36))
  + at(236, 188, `<g transform="rotate(-5 -6 -104)">${taxiSign()}</g>` + car('red', fakeDriver()) + limb('sky', 'M38 -52C46 -52 54 -58 58 -66', 6) + disc('light-skin', 60, -70, 5))
  + disc('paper', 142, 186, 6) + disc('paper', 129, 178, 9)
  + line('M162 112h-14M158 124h-16')
  + at(92, 210, player([
    armDown('left'), { path: `${RIGHT_SHOULDER}C28 -60 34 -68 38 -80`, hand: [39, -84] },
  ], 'surprised', 4))

const pigeon = () =>
  line('M-2 0V-5M4 0V-5')
  + shape('paper', 'M-20 -12C-12 -10 -10 -20 0 -20C2 -28 14 -28 14 -20L20 -18L14 -16C13 -6 4 -4 -4 -5C-10 -5 -16 -8 -20 -12z')
  + line('M8 -21v0')

const emptyParking = () =>
  sky() + at(292, 32, moon())
  + shape('ground', 'M-10 132H340V230H-10z')
  + line('M212 132L186 180M250 132L236 180M288 132L286 180')
  + at(118, 158, parkingSign() + at(0, -117, pigeon()))
  + stripes('M156 160L214 26', 7)
  + shape('red', 'M142 208V154H170V208z') + disc('lamp', 156, 168, 5)
  + at(56, 210, player([armDown('left'), holdsPhone(true)], 'sorry', 3))

/** Something still bothers the player, on the way home. */
const wondering = (x: number, y: number) =>
  at(x, y, disc('paper', -13, 37, 3.5) + disc('paper', -7, 26, 5.5)
    + sign(shape('paper', 'M-21 15C-33 13 -33 -4 -23 -6C-24 -20 -7 -25 0 -17C9 -26 25 -19 23 -7C34 -3 32 14 20 15C13 23 -13 23 -21 15z'),
      'M-7 -6C-7 -14 8 -14 7 -5C7 1 0 0 0 6M0 12v0'))

const longWalk = () =>
  sky() + at(56, 38, moon())
  + shape('ground', 'M-10 134C60 114 120 112 180 92S290 60 340 66V230H-10z')
  + shape('paper', 'M60 230C80 190 250 196 246 168C242 144 120 154 128 130C134 112 236 118 246 78L256 77C254 126 164 122 160 134C160 144 292 138 292 170C292 206 160 200 150 230z')
  + at(262, 76, shape('paper', 'M-16 0V-22H16V0z') + shape('red', 'M-21 -21L0 -38L21 -21z') + shape('lamp', 'M-5 -15h10v9h-10z'))
  + at(114, 214, player([armDown('left'), armDown('right')], 'flat', 4, { legs: ['M-6 -36L-17 -9', 'M6 -36L16 -7'] }))

const PANELS: Record<Ending, Record<Contact, () => string>> = {
  rentre: { leo: homeWithLeo, ines: () => homeWithInes() },
  eteint: { leo: darkStairs, ines: phoneOffAtTheBench },
  hasard: { leo: () => homeWithLeo() + wondering(62, 38), ines: () => homeWithInes(wondering(50, 38)) },
  arnaque: { leo: fakeRide, ines: emptyParking },
  vu: { leo: longWalk, ines: longWalk },
}

export const endPanel = (ending: Ending, right: Contact) => panel('ending', 220, PANELS[ending][right]())

// ---------- The liar, in their disguise ----------

/** A gripper, opening upwards. */
const gripper = () => shape('paper', 'M-9 -15L-4 -11V-6H4V-11L9 -15C14 -6 8 2 0 2S-14 -6 -9 -15z')

/** A machine under a wig like Inès's hair, put on askew. */
const robot = () =>
  line('M-10 -10V0M10 -10V0') + shape('ink', 'M-18 2C-18 -6 -4 -6 -4 2zM4 2C4 -6 18 -6 18 2z')
  + shape('hair', 'M-31 -92C-33 -70 -36 -60 -42 -51C-34 -47 -26 -48 -21 -52V-92zM33 -92C34 -70 37 -60 44 -52C37 -47 28 -48 23 -52V-92z')
  + limb('paper', 'M-28 -44C-40 -40 -46 -46 -48 -56', 6) + at(-49, -61, gripper())
  + limb('paper', 'M28 -44C40 -40 44 -34 44 -26', 6) + `<g transform="translate(44 -21) rotate(180)">${gripper()}</g>`
  + shape('paper', 'M-8 -68H10V-54H-8z')
  + shape('paper', 'M-28 -58L28 -60V-10L-27 -9z') + shape('lamp', 'M-14 -48h28v18h-28z') + line('M-8 -39h16M-14 -20h4M-2 -20h4M10 -20h4')
  + shape('paper', 'M-24 -112L25 -113L26 -66L-24 -65z')
  + disc('lamp', -9, -90, 6) + disc('lamp', 12, -90, 6) + line('M-9 -90v0M12 -90v0M-8 -75h20M-3 -78v6M3 -78v6M8 -78v6')
  + `<g transform="translate(1 -110) rotate(7)">${shape('hair', 'M-34 12C-32 -18 -16 -27 1 -27S34 -16 35 12C22 10 9 4 4 -5C-3 4 -20 11 -34 12z') + shape('lamp', 'M15 -14l11 6l-3 6l-11 -6z')}</g>`

/** Someone who took Léo's phone, and notes. */
const thief = () => person({
  coat: 'paper',
  skin: 'light-skin',
  pattern: line('M-20 -55C-8 -52 8 -52 20 -55M-22 -42C-8 -38 8 -38 22 -42'),
  head: shape('light-skin', FACE)
    + shape('ink', 'M-19 -31C-8 -33 8 -33 19 -31L17 -15C10 -12 4 -14 0 -18C-4 -14 -10 -12 -17 -15z')
    + '<g class="inverse"><path d="M-10 -24v2M6 -24v2"/></g>' + line('M-4 -7c2 -3 6 -3 8 0')
    + `<g transform="translate(4 1) rotate(9)">${bobbleHat()}</g>`,
  arms: [
    { path: `${LEFT_SHOULDER}C-28 -50 -36 -52 -42 -60`, hand: [-43, -62], holds: phone(-45, -72, true) },
    { path: `${RIGHT_SHOULDER}C28 -46 36 -46 42 -54`, hand: [43, -56], holds: shape('pale', 'M34 -88L62 -84L58 -54L31 -58z') + line('M41 -79l14 2M40 -71l14 2') },
  ],
})

/** Whoever is not the right one. */
export const liarPanel = (right: Contact) => panel('liar', 172, sky(right === 'leo' ? 'sky' : 'pale')
  + shape('ground', 'M-10 138H340V230H-10z') + at(164, 160, right === 'leo' ? robot() : thief()))

// ---------- The campus on a map ----------

type Street = 'port' | 'lilas'

/** What the map shows tonight, read from the facts the player was given. */
export interface Plan {
  /** 1 is just under the street, 2 the deepest. */
  closedLevel: 1 | 2
  leo: { at: 'parking' | 'salle'; time: string }
  stop: { street: Street; movedTo: Street | null }
}

/** Drawn from the side, as on a map for visitors. */
const tree = (x: number, y: number) =>
  line(`M${x} ${y}v-9`) + shape('sky', `M${x} ${y - 36}l8 13h-4l8 15h-24l8 -15h-4z`)
const label = (x: number, y: number, words: string) => `<text x="${x}" y="${y}">${words}</text>`
const hatTop = () => disc('hat', 0, 0, 11) + disc('paper', 0, 0, 4)

/** One level of the car park, seen from the side. A closed one has a barrier across. */
const level = (y: number, closed: boolean) =>
  shape(closed ? 'ground' : 'pale', `M12 ${y}H78V${y + 42}H12z`)
  + (closed ? label(22, y + 19, 'fermé') + stripes(`M24 ${y + 34}H66`, 6) : '')

/** Under the street, whose edge is at 41. Léo's point has a column of its own: it never tells his level. */
const carPark = (closedLevel: 1 | 2) =>
  level(41, closedLevel === 1) + level(83, closedLevel === 2)
  + shape('paper', 'M78 41H150V125H78z') + label(87, 60, 'Parking')

/** The stop and its note, for the place at the right end of a street. */
const stopWithNote = (note: string[], under: boolean) =>
  label(194, under ? 130 : 24, 'Arrêt Observatoire') + at(222, 112, shelter(), 0.72)
  + shape('pale', 'M260 34H320V102L260 104z') + note.map((words, i) => label(265, 56 + 19 * i, words)).join('')

const STREETS: Record<Street, string[]> = { port: ['rue', 'du Port'], lilas: ['rue des', 'Lilas'] }

/** Two streets, one at each end, and the hall in between. */
export function campusMap({ closedLevel, leo, stop }: Plan): string {
  // Above the last street, and below the first one: there, its name goes under it.
  const place = (street: Street) => (stop.street === street
    ? stopWithNote(stop.movedTo ? ['Déplacé', ...STREETS[stop.movedTo]] : ['Abri', 'repeint'], street === 'port')
    : tree(214, 100) + tree(246, 88) + tree(282, 102))
  const leoHere = (x: number, y: number) =>
    at(x, y, hatTop()) + label(x + 15, y - 5, 'Léo') + label(x + 15, y + 17, leo.time)
  return drawing('plan-drawing', [0, 0, 328, 398],
    patch('ground', 'M-600 -600H960V1000H-600z')
    + limb('paper', 'M-20 26H350M-20 376H350M172 26V376', 24)
    + label(16, 32, 'Rue du Port') + label(16, 382, 'Rue des Lilas')
    + carPark(closedLevel)
    + at(0, 12, place('port'))
    + at(0, 250, place('lilas'))
    // The hall, with its way out on the path.
    + at(0, -14, label(12, 162, 'Salle des fêtes')
      + shape('red', 'M12 170H142V244H12z') + shape('paper', 'M24 180H130V234H24z') + line('M12 170L24 180M142 170L130 180M12 244L24 234M142 244L130 234')
      + at(172, 206, disc('lamp', 0, 0, 10) + disc('paper', 0, 2, 4)) + label(194, 212, 'Toi')
      + tree(242, 246) + tree(268, 226) + tree(298, 250)
      // The library: an open book on its front.
      + label(12, 288, 'Bibliothèque')
      + shape('sky', 'M12 296H142V372H12z') + shape('paper', 'M77 320C64 310 48 310 38 314V352C48 348 64 348 77 358C90 348 106 348 116 352V314C106 310 90 310 77 320z') + line('M77 320V358'))
    + (leo.at === 'parking' ? leoHere(93, 92) : leoHere(50, 193)))
}
