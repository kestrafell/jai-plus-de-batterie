/** All the drawings of this night. People stand on (0, 0); heads have their chin there. */
import type { Contact, Ending, Truth } from '../game/rules'
import { at, disc, drawing, limb, line, panel, patch, shape, type Colour } from './parts'

// ---------- Faces ----------

type Mood = 'flat' | 'smile' | 'asleep' | 'fed up' | 'surprised' | 'sorry'

const OPEN_EYES = 'M-8 -22v4M8 -22v4'
const FLAT_MOUTH = 'M-5 -9h10'
const MOODS: Record<Mood, [eyes: string, mouth: string]> = {
  flat: [OPEN_EYES, FLAT_MOUTH],
  smile: [OPEN_EYES, 'M-6 -11c3 5 9 5 12 0'],
  asleep: ['M-12 -20c2 3 5 3 7 0M5 -20c2 3 5 3 7 0', 'M-2 -9h5'],
  'fed up': ['M-12 -20h7M5 -20h7', 'M-5 -8c3 -3 7 -3 10 0'],
  surprised: [OPEN_EYES, 'M-2 -9c0 -4 4 -4 4 0s-4 4 -4 0z'],
  sorry: [OPEN_EYES, 'M-6 -7c3 -5 9 -5 12 0'],
}

/** During the game, the flat mood is the only one: a face must never hint at who lies. */
const features = (mood: Mood, look = 0) =>
  `<g class="features" transform="translate(${look} 0)">${MOODS[mood].map(line).join('')}</g>`

const FACE = 'M-19 -34C-10 -36 -3 -42 0 -48C3 -42 10 -36 19 -34C19 -10 12 0 0 0S-19 -10 -19 -34z'

const bobbleHat = () =>
  disc('paper', 0, -72, 7)
  + shape('red', 'M-24 -38C-24 -58 -13 -67 0 -67S24 -58 24 -38z')
  + shape('paper', 'M-26 -43C-12 -48 12 -48 26 -43C28 -39 28 -35 26 -31C12 -36 -12 -36 -26 -31C-28 -35 -28 -39 -26 -43z')

const longHair = () => shape('hair', 'M-30 8C-25 0 -31 -20 -30 -38C-29 -58 -16 -69 0 -69S29 -58 30 -38C31 -20 25 0 30 8C23 12 14 9 9 4H-9C-14 9 -23 12 -30 8z')

const leoHead = (mood: Mood = 'flat', look = 0) =>
  disc('light-skin', -19, -21, 4.5) + disc('light-skin', 19, -21, 4.5)
  + shape('light-skin', FACE) + features(mood, look) + bobbleHat()

const inesHead = (mood: Mood = 'flat', look = 0) =>
  longHair() + shape('dark-skin', FACE) + features(mood, look)
  + shape('lamp', 'M11 -53l11 6l-3 6l-11 -6z')

/** Léo's sister: his skin, a bun, and no patience left. */
const sisterHead = () =>
  disc('ink', 4, -62, 9)
  + shape('ink', 'M-24 -18C-28 -44 -16 -56 0 -56S28 -44 24 -18z')
  + shape('light-skin', 'M-19 -30C-6 -31 6 -36 12 -42C14 -37 17 -33 19 -30C19 -10 12 0 0 0S-19 -10 -19 -30z')
  + features('fed up')

/** The player, in a yellow raincoat with the hood up. Yellow is also the colour of their messages. */
const playerHead = (mood: Mood | null = 'flat', look = 0) =>
  shape('lamp', 'M-19 3C-28 -20 -21 -44 -4 -50C0 -56 8 -57 13 -54C11 -51 11 -49 12 -46C25 -38 27 -17 19 3C8 8 -8 8 -19 3z')
  + '<ellipse class="paper" cx="0" cy="-20" rx="14" ry="15"/>'
  + (mood ? at(0, -7, features(mood, look), 0.72) : line('M-3 -23v3M9 -23v3'))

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
  + (lit ? `<path class="lamp bare screen-light" d="M${x - 4} ${y - 8}h8v14h-8z"/>` : '')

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

const N4 = '<path class="letters" d="M-9 5V-5L-2 5V-5M6 6V-6L1 2H9"/>'
const P = '<path class="letters" d="M-3 7V-7H1C7 -7 7 1 1 1H-3"/>'

/** Both signs have the same size: neither place looks like the right one. */
const busSign = () => line('M0 0V-92') + disc('lamp', 0, -104, 15) + at(0, -104, N4)
const parkingSign = () => line('M0 0V-92') + shape('lamp', 'M-14 -118L14 -117L14 -90L-14 -91z') + at(0, -104, P)

const bench = () =>
  line('M-26 -16V0M26 -16V0M-28 -34V-16M28 -34V-16')
  + shape('red', 'M-33 -20L33 -21V-13L-33 -12z') + shape('red', 'M-33 -38L33 -39V-31L-33 -30z')

const shelter = () =>
  shape('paper', 'M-36 0V-74H36V0z') + shape('lamp', 'M14 -64h13v18h-13z')
  + at(0, 0, bench(), 0.85)
  + shape('sky', 'M-43 -82L43 -86V-75L-43 -72z')

const stripes = (d: string, width: number) =>
  limb('paper', d, width) + `<path class="along-red stripes" style="stroke-width:${width}px" d="${d}"/>`

/** The way down to the parking, with its barrier. */
const parkingEntrance = () =>
  shape('paper', 'M-40 0V-76L40 -80V0z') + shape('ink', 'M-28 0V-52L28 -54V0z')
  + patch('ground', 'M-22 0L-12 -26H12L22 0z')
  + stripes('M-34 -24L33 -26', 5)
  + shape('red', 'M-39 0V-34H-29V0z')

const lamp = () => line('M0 0V-128C0 -146 -24 -146 -28 -134') + shape('lamp', 'M-38 -134L-18 -134L-22 -122H-34z')

const windows = (columns: number[], rows: number[]) =>
  rows.map((y) => columns.map((x) => shape((x + y) % 4 === 0 ? 'sky' : 'lamp', `M${x} ${y}h11v13h-11z`)).join('')).join('')
const partyHall = () =>
  shape('paper', 'M-28 0V-92L28 -98V0z') + windows([-19, 8], [-82, -58, -34])
  + shape('ink', 'M-5 0V-18H6V0z')

/** Everyone else is asleep. */
const moon = () => disc('paper', 0, 0, 16) + line('M-9 -2c2 2 4 2 6 0M3 -2c2 2 4 2 6 0M-1 6h2')
const cloud = () => shape('paper', 'M-24 8C-32 6 -30 -6 -20 -5C-18 -16 -2 -17 2 -8C10 -13 20 -8 18 -1C28 -2 28 8 20 8z')

const sky = (colour: Colour = 'sky') => patch(colour, 'M-600 -600H960V400H-600z')

const STREET_BOX = [0, 0, 360, 200] as const
const SHORT_STREET_BOX = [0, 0, 360, 92] as const

const lookingAtPhone = (scale: number) => player([armDown('left'), holdsPhone(true)], null, 0, { scale })

/** The player halfway between the two places, with a path to each. */
const street = () => drawing('tall', STREET_BOX,
  sky() + at(308, 32, moon()) + at(46, 36, cloud())
  + shape('ground', 'M-600 158C-200 152 40 150 180 150S560 152 960 158V400H-600z')
  + patch('paper', 'M46 157H88C96 170 130 176 176 180C224 176 262 170 270 157H314C306 180 240 196 180 196S56 180 46 157z')
  + at(155, 151, partyHall())
  + at(49, 158, parkingEntrance()) + at(106, 166, parkingSign())
  + at(314, 158, shelter()) + at(256, 166, busSign())
  + at(231, 182, lamp()) + at(188, 189, lookingAtPhone(0.58), 0.58), 'xMidYMax')

const shortStreet = () => drawing('short', SHORT_STREET_BOX,
  sky() + at(214, 20, moon(), 0.75) + at(150, 24, cloud(), 0.7)
  + shape('ground', 'M-600 76C-200 72 40 70 180 70S560 72 960 76V400H-600z')
  + at(62, 76, parkingEntrance(), 0.66) + at(110, 80, parkingSign(), 0.62)
  + at(298, 76, shelter(), 0.66) + at(250, 80, busSign(), 0.62)
  + at(180, 86, lookingAtPhone(0.5), 0.5), 'xMidYMax')

/** The style sheet shows the one that fits. */
export const streetScene = () => `<div class="scene">${street()}${shortStreet()}</div>`

// ---------- Vehicles ----------

const wheel = (x: number) => disc('ink', x, -13, 13) + disc('paper', x, -13, 4)

const car = (colour: Colour, driver: string, passenger = '') =>
  shape(colour, 'M-84 -30L-62 -52L-50 -98C-48 -104 -44 -106 -38 -106H22C29 -106 33 -104 37 -98L56 -52L80 -30z')
  + shape('paper', 'M-54 -48L-43 -92C-42 -96 -40 -97 -37 -97H-7V-48z') + shape('paper', 'M2 -48V-97H20C25 -97 27 -96 29 -92L47 -48z')
  + at(-27, -50, passenger, 0.6) + at(18, -50, driver, 0.6)
  + shape(colour, 'M-84 -16C-87 -36 -80 -46 -62 -49H56C74 -47 86 -40 86 -24V-16z')
  + line('M-2 -48V-20M-18 -37h8M28 -37h8') + shape('lamp', 'M85 -37C78 -38 74 -35 75 -29L86 -27z')
  + wheel(-50) + wheel(52)

/** Facing left. */
const bus = () =>
  shape('paper', 'M-102 -14L-99 -102C-98 -110 -94 -114 -86 -114H96C100 -114 102 -110 102 -104V-14z')
  + shape('red', 'M-101 -46H102V-34H-101z')
  + [-10, 26, 62].map((x) => shape('lamp', `M${x} -94h28v36h-28z`)).join('')
  + shape('sky', 'M-48 -94H-20V-14H-48zM-34 -94V-14') + shape('lamp', 'M-100 -88H-58V-56H-101z')
  + shape('ink', 'M-92 -110H-56V-94H-97z') + `<g class="inverse">${at(-76, -102, N4, 0.8)}</g>`
  + shape('lamp', 'M-102 -30C-93 -30 -93 -19 -102 -19z')
  + wheel(-72) + wheel(62)

// ---------- Endings ----------

const drop = (x: number, y: number) => shape('sky', `M${x} ${y}c5 7 5 11 0 11s-5 -4 0 -11z`)
const puddle = (x: number, y: number) =>
  shape('sky', `M${x - 22} ${y}C${x - 28} ${y - 7} ${x - 8} ${y - 6} ${x - 2} ${y - 8}C${x + 12} ${y - 11} ${x + 30} ${y - 6} ${x + 22} ${y}C${x + 16} ${y + 6} ${x - 14} ${y + 6} ${x - 22} ${y}z`)
const snores = (x: number, y: number) => line(`M${x} ${y}h7l-7 8h7M${x + 12} ${y - 14}h9l-9 10h9`)

const pillar = (x: number) => shape('paper', `M${x} -10V176H${x + 28}V-10z`) + shape('red', `M${x} 52H${x + 28}V76H${x}z`)

const fries = (x: number, y: number) =>
  shape('lamp', `M${x - 9} ${y - 8}l-3 -14h5l2 8l0 -13h5l1 12l3 -11l5 1l-2 17z`)
  + shape('red', `M${x - 11} ${y - 9}C${x - 4} ${y - 5} ${x + 4} ${y - 5} ${x + 11} ${y - 9}L${x + 6} ${y + 12}H${x - 6}z`)

const homeWithLeo = () =>
  sky('pale') + shape('ground', 'M-10 158H340V230H-10z') + pillar(76)
  + at(238, 178, car('sky', sisterHead()))
  + shape('paper', 'M288 44c-9 -1 -9 -13 1 -13c2 -9 15 -10 18 -2c10 0 10 14 1 15z') + line('M280 57c4 -1 6 -3 7 -5')
  + at(44, 206, player([armDown('left'), { path: `${RIGHT_SHOULDER}C24 -50 30 -50 37 -57`, hand: [39, -59] }], 'smile', 3))
  + at(136, 208, leo([
    { path: `${LEFT_SHOULDER}C-26 -50 -36 -54 -44 -63`, hand: [-45, -65], holds: shape('lamp', 'M-50 -69L-46 -92H-39L-42 -67z') },
    { path: `${RIGHT_SHOULDER}C28 -46 24 -40 15 -40`, hand: [13, -40], holds: fries(12, -50) },
  ], 'smile', -3))

const homeWithInes = () =>
  sky() + at(40, 34, moon()) + at(120, 30, cloud())
  + shape('ground', 'M-10 150H340V230H-10z')
  + at(312, 164, bus(), 1.05)
  + at(162, 208, bench(), 1.7)
  + drop(177, 112) + drop(188, 125) + puddle(200, 212)
  + at(136, 203, ines([
    { path: `${LEFT_SHOULDER}C-28 -58 -34 -70 -36 -80`, hand: [-37, -84] },
    { path: `${RIGHT_SHOULDER}C26 -50 27 -42 27 -36`, hand: [28, -31] },
  ], 'smile', -3))
  + at(44, 210, player([armDown('left'), { path: `${RIGHT_SHOULDER}C26 -56 32 -70 34 -80`, hand: [35, -84] }], 'smile', 3))

const darkStairs = () =>
  sky('hair')
  + shape('pale', 'M206 230V66H340V230z')
  + at(290, 202, car('sky', sisterHead(), leoHead('asleep')), 0.92)
  + shape('ground', 'M-10 96H40V120H84V144H128V168H172V192H216V230H-10z')
  + at(106, 144, player([
    { path: `${LEFT_SHOULDER}C-26 -52 -30 -52 -34 -58`, hand: [-35, -60], holds: `<g class="inverse">${phone(-37, -70, false)}</g>` },
    { path: `${RIGHT_SHOULDER}C28 -58 36 -60 44 -58`, hand: [47, -58] },
  ], 'surprised', 4))
  + snores(222, 98)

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
  shape('lamp', 'M-34 -103L-30 -125H18L22 -103z')
  + '<path class="letters" d="M-24 -119l4 9l4 -9M-11 -119h10M-6 -119v9M13 -118c-6 -3 -10 0 -10 4s4 6 10 4"/>'

const fakeRide = () =>
  sky() + at(44, 32, moon())
  + shape('ground', 'M-10 156H340V230H-10z')
  + at(112, 172, busSign())
  + at(236, 188, `<g transform="rotate(-5 -6 -104)">${taxiSign()}</g>` + car('red', fakeDriver()) + limb('sky', 'M38 -52C46 -52 54 -58 58 -66', 6) + disc('light-skin', 60, -70, 5))
  + disc('paper', 140, 182, 6) + disc('paper', 126, 174, 9)
  + line('M147 128h-16M142 142h-16')
  + at(48, 210, player([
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

const longWalk = () =>
  sky() + at(56, 38, moon())
  + shape('ground', 'M-10 134C60 114 120 112 180 92S290 60 340 66V230H-10z')
  + shape('paper', 'M60 230C80 190 250 196 246 168C242 144 120 154 128 130C134 112 236 118 246 78L256 77C254 126 164 122 160 134C160 144 292 138 292 170C292 206 160 200 150 230z')
  + at(262, 76, shape('paper', 'M-16 0V-22H16V0z') + shape('red', 'M-21 -21L0 -38L21 -21z') + shape('lamp', 'M-5 -15h10v9h-10z'))
  + at(114, 214, player([armDown('left'), armDown('right')], 'flat', 4, { legs: ['M-6 -36L-17 -9', 'M6 -36L16 -7'] }))

const PANELS: Record<Ending, Record<Truth, () => string>> = {
  rentre: { A: homeWithLeo, B: homeWithInes },
  eteint: { A: darkStairs, B: phoneOffAtTheBench },
  arnaque: { A: fakeRide, B: emptyParking },
  vu: { A: longWalk, B: longWalk },
}

export const endPanel = (ending: Ending, truth: Truth) => panel('ending', 220, PANELS[ending][truth]())

// ---------- The liar, in their disguise ----------

/** A machine that borrowed Inès's hair. */
const robot = () =>
  line('M-10 -10V0M10 -10V0') + shape('ink', 'M-18 2C-18 -6 -4 -6 -4 2zM4 2C4 -6 18 -6 18 2z')
  + shape('paper', 'M-26 -60L25 -62V-10L-25 -9z') + shape('lamp', 'M-14 -48h28v18h-28z') + line('M-8 -39h16M-14 -20h4M-2 -20h4M10 -20h4')
  + limb('paper', 'M-28 -50C-40 -46 -44 -56 -46 -66', 6) + line('M-52 -76l2 8h8l2 -8')
  + limb('paper', 'M28 -50C40 -44 42 -40 42 -30', 6) + line('M36 -18l2 -8h8l2 8')
  + at(4, -64, `<g transform="rotate(9)">${longHair()}</g>`)
  + shape('paper', 'M-22 -112L24 -113L25 -66L-22 -65z')
  + disc('lamp', -9, -92, 6) + disc('lamp', 12, -92, 6) + line('M-9 -92v0M12 -92v0M-8 -75h20M-3 -78v6M3 -78v6M8 -78v6')
  + `<g transform="translate(2 -112) rotate(9)">${shape('hair', 'M-32 10C-30 -20 -16 -28 2 -28S32 -16 32 12C20 10 8 4 4 -6C-2 4 -18 10 -32 10z')}</g>`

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

export const liarPanel = (truth: Truth) => panel('liar', 172, sky(truth === 'A' ? 'sky' : 'pale')
  + shape('ground', 'M-10 138H340V230H-10z') + at(164, 160, truth === 'A' ? robot() : thief()))

// ---------- The same street from above ----------

const treeTop = (x: number, y: number) =>
  shape('ground', `M${x - 11} ${y}c-3 -8 5 -13 10 -9c6 -5 14 1 11 7c4 6 -2 13 -9 10c-6 4 -13 -1 -12 -8z`) + line(`M${x - 4} ${y + 1}c1 4 5 5 8 3`)
const carTop = (x: number, y: number, colour: Colour) =>
  shape(colour, `M${x - 8} ${y + 14}v-26c0 -5 16 -5 16 0v26c0 4 -16 4 -16 0z`) + shape('paper', `M${x - 5} ${y - 6}h10v5h-10z`)
const label = (x: number, y: number, words: string) => `<text x="${x}" y="${y}">${words}</text>`
const hatTop = () => disc('red', 0, 0, 11) + disc('paper', 0, 0, 4)

export function campusMap(leoMoves: boolean): string {
  return drawing('plan-drawing', [0, 0, 328, 236],
    sky()
    + limb('ground', 'M-20 210H350M160 210V-20M160 96H206', 20)
    + shape('paper', 'M14 116H112V182H14z') + line('M14 116L30 132M112 116L96 132M14 182L30 166M112 182L96 166M30 132H96V166H30z')
    + shape('ground', 'M202 34H316V142H202z') + line('M226 34V66M250 34V66M274 34V66M298 34V66')
    + carTop(238, 50, 'paper') + carTop(286, 50, 'lamp')
    + shape('paper', 'M88 34H132V56H88z') + disc('lamp', 78, 45, 14) + at(78, 45, N4, 0.9)
    + treeTop(32, 38) + treeTop(196, 168) + treeTop(222, 178) + treeTop(300, 166)
    + label(14, 108, 'Salle des fêtes') + label(234, 24, 'Parking') + label(14, 80, 'Arrêt Observatoire')
    + at(130, 155, disc('lamp', 0, 0, 10) + disc('paper', 0, 2, 4)) + label(119, 137, 'Toi')
    + (leoMoves
      ? '<path class="trail" d="M230 88H288C300 88 300 112 288 112H230C218 112 218 88 230 88z"/>' + at(260, 88, hatTop()) + label(248, 133, 'Léo')
      : at(46, 149, hatTop()) + label(62, 155, 'Léo')))
}
