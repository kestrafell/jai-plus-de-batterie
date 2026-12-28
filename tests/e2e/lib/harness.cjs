// What the browser tests share: moves in the game, and the loop that runs the tests.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')

const BASE_URL = process.env.BASE_URL
const PHONE = { width: 360, height: 740 }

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
  for (const { name, run } of tests) {
    const context = await browser.newContext({ viewport: PHONE, locale: 'fr-FR' })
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
      console.log(`ok    ${name}`)
    } catch (error) {
      failures++
      console.error(`FAIL  ${name}\n      ${error.message.split('\n').slice(0, 6).join('\n      ')}`)
    }
    await context.close()
  }
  await browser.close()
  console.log(`${file}: ${tests.length - failures}/${tests.length} passed`)
  process.exitCode = failures ? 1 : 0
}

module.exports = {
  BASE_URL, settle, wait, button, press, open, start, reserve, ending, text, focused, onEntry, onLock, travel, setVisibility, runAll,
}
