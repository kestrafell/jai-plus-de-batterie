// Plays the built game in a phone-sized browser, with a simulated clock.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')

const BASE_URL = process.env.BASE_URL
const PHONE = { width: 360, height: 740 }

const tests = []
const test = (name, run) => tests.push({ name, run })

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
const setVisibility = (page, state) => page.evaluate((value) => {
  Object.defineProperty(document, 'visibilityState', { value, configurable: true })
  Object.defineProperty(document, 'hidden', { value: value === 'hidden', configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
}, state)

test('entry page says what it is and gives the rule', async (page) => {
  await open(page)
  const shown = await text(page)
  assert.match(shown, /Un jeu\. Environ 3 minutes\./)
  assert.match(shown, /Cinq vérifications\. Une seule se trompe\. Deux qui concordent font une preuve\./)
  assert.equal(await ending(page), 'Bouge pas')
})

test('two agreeing clues lead home, without luck', async (page) => {
  await start(page, '?nuit=A-hist')
  await wait(page, 10)
  await press(page, /^Inès/)
  await press(page, /photo d'Inès/)
  assert.match(await text(page), /un logo : une petite voiture/)
  await press(page, 'Retour')
  await press(page, /^Léo/)
  await press(page, /vocal de Léo/)
  assert.match(await text(page), /\[rire de Léo, qui résonne\]/)
  await press(page, /Aller au parking/)
  assert.equal(await ending(page), 'Rentré')
  const shown = await text(page)
  assert.doesNotMatch(shown, /chance/i)
  assert.equal(await page.getByText('Trouvée', { exact: true }).count(), 2)
  assert.equal(await page.getByText('Manquée', { exact: true }).count(), 3)
  const wrong = page.getByRole('listitem').filter({ hasText: 'Fausse' })
  assert.equal(await wrong.count(), 1)
  assert.match(await wrong.innerText(), /historique/)
  assert.match(await wrong.innerText(), /trop bu/)
})

test('following the liar ends badly, then a new game starts', async (page) => {
  await start(page, '?nuit=B-hist')
  await wait(page, 10)
  await press(page, /^Léo/)
  await press(page, /Aller au parking/)
  assert.equal(await ending(page), 'Arnaqué')
  await press(page, 'Rejouer')
  assert.ok(await reserve(page) >= 99)
  await page.reload()
  assert.match(await text(page), /Fins vues : 1 sur 4/)
})

test('a lucky guess is called luck', async (page) => {
  await start(page, '?nuit=A-hist')
  await wait(page, 10)
  await press(page, /^Léo/)
  await press(page, /Aller au parking/)
  assert.match(await text(page), /Tu as eu de la chance\./)
})

test('Éco disables the photo and says why', async (page) => {
  await start(page, '?nuit=A-hist')
  await wait(page, 10)
  await press(page, /Mode Éco/)
  await press(page, /^Inès/)
  const photo = button(page, /photo d'Inès/)
  assert.ok(await photo.isDisabled())
  assert.ok(await photo.getByText('Indisponible en Éco').isVisible())
  const before = await reserve(page)
  await photo.click({ force: true })
  assert.equal(await reserve(page), before)
  await press(page, 'Retour')
  assert.match(await button(page, /Quitter l'Éco/).innerText(), /4/)
})

test('plays to the end when storage throws', async (page) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked') } })
  })
  await start(page, '?nuit=B-hist')
  await wait(page, 10)
  await press(page, /^Inès/)
  await press(page, /Aller à l'arrêt/)
  assert.equal(await ending(page), 'Rentré')
})

test('survives damaged stored settings', async (page) => {
  await page.addInitScript(() => localStorage.setItem('bouge-pas', '{"timed":"no","endings":[1,"vu"]}'))
  await open(page)
  assert.equal(await page.getByLabel(/Sans limite de temps/).isChecked(), false)
  assert.match(await text(page), /Fins vues : 1 sur 4/)
})

test('a low reserve disables what costs too much, never leaving', async (page) => {
  await open(page, '?nuit=A-hist')
  await page.getByLabel(/Sans limite de temps/).check()
  await button(page, 'Jouer').click()
  assert.equal(await reserve(page), 60)
  await press(page, /Ouvrir la carte/)
  assert.match(await text(page), /trois mètres à gauche/)
  await press(page, 'Retour')
  await press(page, /^Inès/)
  await press(page, /photo d'Inès/)
  await press(page, 'Retour')
  await press(page, /^Léo/)
  await press(page, /Appeler Léo/)
  await press(page, /vocal de Léo/)
  await page.locator('summary:visible').click()
  await settle(page)
  await press(page, /T'es où exactement/)
  assert.equal(await reserve(page), 2)
  const history = button(page, /historique de Léo/)
  assert.ok(await history.isDisabled())
  assert.ok(await history.getByText('Pas assez de batterie').isVisible())
  assert.ok(await button(page, /Aller au parking/).isEnabled())
  await press(page, /Aller au parking/)
  assert.equal(await ending(page), 'Rentré, éteint')
  await page.reload()
  assert.ok(await page.getByLabel(/Sans limite de temps/).isChecked())
})

test('a double tap never buys twice, nor buys the neighbour', async (page) => {
  await start(page, '?nuit=A-hist')
  await press(page, /^Léo/)
  const before = await reserve(page)
  const box = await button(page, /vocal de Léo/).boundingBox()
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2)
  assert.equal(await reserve(page), before - 10)
  await settle(page)
  await press(page, 'Retour')
  await button(page, /Mode Éco/).dblclick()
  await button(page, /Quitter l'Éco/).waitFor()
})

test('the reserve does not melt while the page is hidden', async (page) => {
  await start(page)
  await wait(page, 10)
  const before = await reserve(page)
  assert.equal(before, 96, '100 - 3.5, rounded down')
  await setVisibility(page, 'hidden')
  await wait(page, 60)
  await setVisibility(page, 'visible')
  assert.equal(await reserve(page), before)
  await wait(page, 9)
  assert.equal(await reserve(page), 93)
})

test('ticks keep focus and old messages; new messages are announced', async (page) => {
  await start(page, '?nuit=A-hist')
  await press(page, /^Léo/)
  const log = page.getByRole('log', { name: /Léo/ })
  await log.locator(':scope > *').first().evaluate((node) => { node.dataset.kept = 'yes' })
  await button(page, /Appeler Léo/).focus()
  await wait(page, 5)
  const back = await button(page, 'Retour').boundingBox()
  const call = await button(page, /Appeler Léo/).boundingBox()
  await wait(page, 7)
  assert.deepEqual(await button(page, 'Retour').boundingBox(), back, 'nothing moves under the finger')
  assert.deepEqual(await button(page, /Appeler Léo/).boundingBox(), call, 'nothing moves under the finger')
  assert.match(await button(page, /^Nouveau/).innerText(), /Inès/)
  await wait(page, 38)
  assert.equal(await log.locator('[data-kept]').count(), 1)
  assert.equal(await log.getByText("T'as écouté mon vocal").count(), 1)
  assert.match(await page.evaluate(() => document.activeElement.textContent), /Appeler Léo/)
  // Inès wrote elsewhere: announced, and shown as a way to her thread.
  assert.equal(await page.locator('[data-announcer]').getByText(/arrêt observatoire/).count(), 1)
  await press(page, /^Nouveau/)
  assert.match(await text(page), /Nuit\+ : le N4 circule normalement/)
  // Buying with the keyboard keeps the focus in the actions.
  await press(page, /^Léo/)
  await button(page, /historique/).focus()
  const focusedGroup = () => page.evaluate(() => document.activeElement.getAttribute('aria-label'))
  await page.keyboard.press('Enter')
  assert.equal(await focusedGroup(), 'Actions')
  await page.locator('summary:visible').press('Enter')
  await button(page, /T'es où exactement/).focus()
  await page.keyboard.press('Enter')
  assert.equal(await log.getByText('Y a beaucoup de poteaux').count(), 1)
  assert.equal(await focusedGroup(), 'Actions')
})

test('low battery is announced at 50, 25 and 10 only', async (page) => {
  await start(page, '?nuit=A-hist')
  await page.evaluate(() => {
    window.said = []
    new MutationObserver(() => window.said.push(document.querySelector('[role=status]').textContent))
      .observe(document.querySelector('[role=status]'), { childList: true, characterData: true, subtree: true })
  })
  await press(page, /Ouvrir la carte/)
  await press(page, 'Retour')
  await press(page, /^Léo/)
  await press(page, /Appeler Léo/)
  await press(page, /vocal de Léo/)
  await wait(page, 130)
  const said = await page.evaluate(() => window.said)
  assert.equal(said.length, 3, said.join(' | '))
  assert.match(said[0], /50/)
  assert.match(said[1], /25/)
  assert.match(said[2], /10/)
})

test('an unknown night is ignored', async (page) => {
  await start(page, '?nuit=C-rien')
  await press(page, /^Léo/)
  await press(page, /historique de Léo/)
  assert.match(await text(page), /Tu remontes/)
})

async function main() {
  const browser = await chromium.launch()
  let failures = 0
  for (const { name, run } of tests) {
    const context = await browser.newContext({ viewport: PHONE, locale: 'fr-FR' })
    context.setDefaultTimeout(3000)
    const page = await context.newPage()
    const problems = []
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (url.protocol !== 'data:' && url.origin !== new URL(BASE_URL).origin) problems.push(`request to ${url}`)
    })
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(`console: ${message.text()}`)
    })
    page.on('pageerror', (error) => problems.push(`page error: ${error.message}`))
    try {
      await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
      await run(page)
      assert.deepEqual(problems, [])
      console.log(`ok    ${name}`)
    } catch (error) {
      failures++
      console.error(`FAIL  ${name}\n      ${error.message.split('\n').slice(0, 6).join('\n      ')}`)
    }
    await context.close()
  }
  await browser.close()
  console.log(`play.cjs: ${tests.length - failures}/${tests.length} passed`)
  process.exitCode = failures ? 1 : 0
}

main()
