// What the browser tests share: moves in the game, and the loop that runs the tests.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')

const BASE_URL = process.env.BASE_URL
const PHONE = { width: 360, height: 740 }

/** Tests under way together: each has its own profile and its own clock. */
const AT_ONCE = 3

/** Longer than the time during which a second tap in the same place is ignored. */
const settle = (page) => page.clock.runFor(500)
const wait = (page, seconds) => page.clock.runFor(seconds * 1000)
const button = (page, name) => page.getByRole('button', { name })
const press = async (page, name) => {
  await button(page, name).click()
  await settle(page)
}
const open = async (page, query = '') => {
  await page.goto(BASE_URL + query)
  await page.clock.pauseAt(new Date('2026-01-01T00:00:10Z'))
}
const start = async (page, query) => {
  await open(page, query)
  await button(page, 'Jouer').click()
}
const reserve = async (page) => {
  const label = await page.getByRole('img', { name: /^Réserve/ }).getAttribute('aria-label')
  return Number(/\d+/.exec(label)[0])
}
const ending = (page) => page.getByRole('heading', { level: 1 }).textContent()
const text = async (page) => (await page.locator('body').innerText()).replace(/\s+/g, ' ')
const focused = (page) => page.evaluate(() => {
  const { tagName, textContent } = document.activeElement
  return tagName === 'BODY' ? 'BODY' : textContent.replace(/\s+/g, ' ').trim()
})
/** Opens the answers of the conversation on screen and sends one. */
const ask = async (page, name) => {
  await page.locator('summary:visible').click()
  await settle(page)
  await press(page, name)
}
const choice = (page, words) => page.locator('.choice:visible').filter({ hasText: words })
const accuseButton = (page) => button(page, /^Ça ne colle pas/)
const sendButton = (page) => button(page, /^(Envoyer|Relire)/)
/** From a conversation: chooses a phrase and a fact, sends them, and comes back. */
const accuse = async (page, phrase, fact) => {
  await press(page, /^Ça ne colle pas/)
  await choice(page, phrase).click()
  await choice(page, fact).click()
  await press(page, /^Envoyer/)
  await accuseButton(page).waitFor()
}
/** Léo lies about his level. Inès's odd detail is the cloakroom. */
const LEO_LIES = '?nuit=B-L1-L3-I2-121212'
/** Inès lies about the street of her stop. */
const INES_LIES = '?nuit=A-I3-I1-L2-121212'
/** From the lock screen, once both have written: finds the lie of one of the two nights above and sends it. */
const prove = async (page, night) => {
  await press(page, /Ouvrir la carte/)
  await press(page, 'Retour')
  const leoLies = night === LEO_LIES
  await press(page, leoLies ? /^Léo/ : /^Inès/)
  await ask(page, leoLies ? /T'es où exactement/ : /C'est où, ton arrêt/)
  await (leoLies ? accuse(page, /au niveau -/, /deux niveaux/) : accuse(page, /même rue/, /Arrêt Observatoire/))
  await press(page, 'Retour')
}
/** Buys everything that is sold in the two conversations and on the lock screen. */
const buyAll = async (page) => {
  await press(page, /Ouvrir la carte/)
  await press(page, 'Retour')
  await press(page, /^Léo/)
  await press(page, /historique de Léo/)
  await press(page, /vocal de Léo/)
  await press(page, 'Retour')
  await press(page, /^Inès/)
  await press(page, /photo d'Inès/)
  await press(page, 'Retour')
}
/** The festival. Zoé is there: Karim lies about his car, the account about its shuttle. The two personal phrases are strange. */
const ZOE_THERE = '?nuit=festival-Z-VK-NF-PZ.PK-121212'
/** Zoé and Karim say the same false thing about the car. */
const SAME_LIE = '?nuit=festival-F-VZ-VK-PF-111111'
const onEntry = (page) => button(page, 'Jouer').waitFor()
const onLock = (page) => button(page, /^Léo/).waitFor()
/** Lets the browser finish what a Back or a Forward started. */
const travel = async (page, direction) => {
  await page[direction]()
  await page.waitForTimeout(150)
}
const setVisibility = (page, state) => page.evaluate((value) => {
  Object.defineProperty(document, 'visibilityState', { value, configurable: true })
  Object.defineProperty(document, 'hidden', { value: value === 'hidden', configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
}, state)

/**
 * Runs the tests of one file, each in a new browser profile. A test may empty the
 * problems it expected, and allow the origin of a server of its own.
 */
async function runAll(file, tests) {
  const browser = await chromium.launch()
  let failures = 0
  const queue = [...tests]
  const work = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await runOne(next)
  }
  const runOne = async ({ name, run }) => {
    const began = Date.now()
    const context = await browser.newContext({ viewport: PHONE, locale: 'fr-FR', hasTouch: true })
    context.setDefaultTimeout(3000)
    const page = await context.newPage()
    const problems = []
    const origins = new Set([new URL(BASE_URL).origin])
    const allow = (address) => origins.add(new URL(address).origin)
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (url.protocol !== 'data:' && !origins.has(url.origin)) problems.push(`request to ${url}`)
    })
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(`console: ${message.text()}`)
    })
    page.on('pageerror', (error) => problems.push(`page error: ${error.message}`))
    try {
      await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
      await run(page, { problems, allow })
      assert.deepEqual(problems, [])
      console.log(`ok    ${name} (${((Date.now() - began) / 1000).toFixed(1)} s)`)
    } catch (error) {
      failures++
      console.error(`FAIL  ${name}\n      ${error.message.split('\n').slice(0, 6).join('\n      ')}`)
    }
    await context.close()
  }
  await Promise.all(Array.from({ length: AT_ONCE }, work))
  await browser.close()
  console.log(`${file}: ${tests.length - failures}/${tests.length} passed`)
  process.exitCode = failures ? 1 : 0
}

module.exports = {
  BASE_URL, settle, wait, button, press, open, start, reserve, ending, text, focused, onEntry, onLock, travel, setVisibility, runAll,
  ask, choice, accuseButton, sendButton, accuse, prove, buyAll, LEO_LIES, INES_LIES,
  ZOE_THERE, SAME_LIE,
}
