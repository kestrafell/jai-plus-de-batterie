// The entry page: one cover per night, what opens them, and going from one night to another.
const assert = require('node:assert/strict')
const {
  BASE_URL, wait, button, press, open, start, ending, text, travel, onEntry, onLock, runAll, LEO_LIES, ZOE_THERE,
} = require('./lib/harness.cjs')
const { installMeasures } = require('./lib/measure.cjs')
const { enter, checkFocus } = require('./lib/checks.cjs')

const tests = []
const test = (name, run) => tests.push({ name, run })

const BUS = /^Nuit 1/
const FIELD = /^Nuit 2/
const LOCKED = /Termine la nuit 1, bien ou mal, pour ouvrir celle-ci\./
/** Written once: the game then keeps its own. */
const stored = (page, value) => page.addInitScript((words) => {
  if (!localStorage.getItem('bouge-pas')) localStorage.setItem('bouge-pas', words)
}, value)
const isChosen = async (page, name) => await button(page, name).getAttribute('aria-pressed') === 'true'
const isLocked = async (page, name) => await button(page, name).getAttribute('aria-disabled') === 'true'

test('at first, the second night is locked, says why, and does nothing', async (page) => {
  await page.addInitScript(installMeasures)
  await open(page)
  assert.ok(await isChosen(page, BUS))
  assert.ok(await isLocked(page, FIELD))
  // In the name of the button: a screen reader says it.
  await page.getByRole('button', { name: LOCKED }).waitFor()
  await button(page, FIELD).click({ force: true })
  assert.ok(await isChosen(page, BUS))
  assert.match(await text(page), /23:47/)
  // Reached with the keyboard all the same.
  await enter(page, FIELD)
  await checkFocus(page)
  assert.ok(await isChosen(page, BUS))
})

test('the ending that opens the second night says so once, and leads to it', async (page) => {
  await start(page)
  const finish = async () => {
    await wait(page, 16)
    await press(page, /^Léo/)
    await press(page, /Aller au parking/)
  }
  await finish()
  assert.match(await text(page), /La nuit 2 est ouverte\./)
  // The main button is still the first one.
  assert.deepEqual(await page.locator('.end button').allInnerTexts().then((names) => names.map((name) => name.trim())),
    ['Rejouer', 'Voir la nuit 2', 'Accueil et réglages'])
  await press(page, 'Voir la nuit 2')
  await onEntry(page)
  assert.ok(await isChosen(page, FIELD))
  await button(page, BUS).click()
  await press(page, 'Jouer')
  await onLock(page)
  await finish()
  assert.doesNotMatch(await text(page), /est ouverte/)
  assert.equal(await button(page, /Voir la nuit/).count(), 0)
})

test('nothing is announced when every night was already open', async (page) => {
  await stored(page, '{"allNights":true}')
  await start(page)
  await wait(page, 16)
  await press(page, /^Léo/)
  await press(page, /Aller au parking/)
  assert.doesNotMatch(await text(page), /est ouverte/)
})

test('any ending of the first night opens the second, which is then offered', async (page) => {
  await start(page)
  await wait(page, 16)
  await press(page, /^Léo/)
  await press(page, /Aller au parking/)
  await press(page, 'Accueil et réglages')
  await onEntry(page)
  assert.equal(await isLocked(page, FIELD), false)
  assert.doesNotMatch(await text(page), LOCKED)
  // The night just played stays chosen until the next visit.
  assert.ok(await isChosen(page, BUS))
  await page.reload()
  assert.ok(await isChosen(page, FIELD))
  await press(page, 'Jouer')
  await button(page, /^Zoé/).waitFor()
})

for (const [name, value, seen] of [
  ['the list of the first version', '{"timed":false,"endings":["vu","rentre"]}', ['2', '0']],
  ['one list per night', '{"endings":{"bus":["vu"],"festival":["rentre","perdu","vu"]}}', ['1', '2']],
  ['only the second night', '{"endings":{"festival":["vu"]}}', ['0', '1']],
]) test(`stored endings open the second night at once: ${name}`, async (page) => {
  await stored(page, value)
  await open(page)
  assert.equal(await isLocked(page, FIELD), false)
  for (const [i, cover] of [BUS, FIELD].entries()) {
    assert.match(await button(page, cover).innerText(), new RegExp(`Fins vues\\s: ${seen[i]} sur 5`))
  }
})

test('stored endings that mean nothing leave it locked', async (page) => {
  await stored(page, '{"allNights":"yes","endings":{"bus":["perdu"],"lune":["vu"]}}')
  await open(page)
  assert.ok(await isLocked(page, FIELD))
})

test('« Ouvrir toutes les nuits » opens it, is kept, and closes it again', async (page) => {
  await open(page)
  await page.getByLabel(/Ouvrir toutes les nuits/).check()
  assert.equal(await isLocked(page, FIELD), false)
  await button(page, FIELD).click()
  assert.ok(await isChosen(page, FIELD))
  await page.reload()
  assert.ok(await page.getByLabel(/Ouvrir toutes les nuits/).isChecked())
  await button(page, FIELD).click()
  await page.getByLabel(/Ouvrir toutes les nuits/).uncheck()
  assert.ok(await isLocked(page, FIELD))
  assert.ok(await isChosen(page, BUS))
})

test('choosing a cover shows its night, and the page does not move', async (page) => {
  await stored(page, '{"endings":["vu"]}')
  await open(page)
  await button(page, FIELD).click()
  assert.match(await text(page), /02:10.*Trois personnes disent t'attendre/)
  const place = () => button(page, BUS).evaluate((cover) => cover.getBoundingClientRect().top)
  // Low on the page, where a shorter text could pull it. By script: the test tool would scroll before it clicks.
  const tap = (name) => button(page, name).evaluate((cover) => cover.click())
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  const before = await place()
  assert.ok(before < 0)
  await tap(BUS)
  assert.equal(await place(), before)
  assert.match(await text(page), /23:47.*L'une ment/)
  assert.doesNotMatch(await text(page), /02:10/)
  await wait(page, 1)
  await tap(FIELD)
  assert.match(await text(page), /02:10/)
  assert.equal(await place(), before)
})

test('the covers are side by side on a phone, one under the other with large text, and nothing is cut', async (page) => {
  await page.addInitScript(installMeasures)
  const tops = () => page.locator('.cover').evaluateAll((covers) => covers.map((cover) => Math.round(cover.getBoundingClientRect().top)))
  await page.setViewportSize({ width: 320, height: 640 })
  await open(page)
  let [bus, field] = await tops()
  assert.equal(bus, field)
  assert.deepEqual(await page.evaluate(() => measure.cutTexts()), [])
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  ;[bus, field] = await tops()
  assert.ok(field > bus)
  assert.deepEqual(await page.evaluate(() => measure.cutTexts()), [])
})

test('leaving a night for the other leaves nothing behind', async (page) => {
  await page.addInitScript(() => {
    window.contexts = []
    const Real = window.AudioContext
    window.AudioContext = class extends Real { constructor() { super(); window.contexts.push(this) } }
  })
  await stored(page, '{"endings":["vu"]}')
  await open(page)
  await button(page, FIELD).click()
  await press(page, 'Jouer')
  await wait(page, 5)
  await press(page, /^Zoé/)
  // Karim writes: a banner.
  await wait(page, 10)
  await button(page, /^Nouveau.*Karim/).waitFor()
  await press(page, 'Retour')
  await press(page, /Mode Éco/)
  assert.match(await page.title(), /festival/)
  await travel(page, 'goBack')
  await onEntry(page)
  assert.equal(await page.title(), 'Bouge pas')
  assert.ok(await isChosen(page, FIELD))
  const left = await page.evaluate(() => ({
    eco: document.documentElement.hasAttribute('data-eco'), open: window.contexts.filter(({ state }) => state !== 'closed').length,
  }))
  assert.deepEqual(left, { eco: false, open: 0 })
  await button(page, BUS).click()
  await press(page, 'Jouer')
  await onLock(page)
  assert.match(await page.title(), /^Bouge pas\s: Le dernier bus$/)
  await wait(page, 30)
  const shown = await text(page)
  assert.doesNotMatch(shown, /Zoé|Karim|Festival|02:1/)
  assert.equal(await page.locator('.banner:visible').count(), 0)
  assert.equal(await button(page, /Mode Éco/).count(), 1)
})

test('a code opens its night, and is not forced on the other', async (page) => {
  await open(page, ZOE_THERE)
  assert.ok(await isChosen(page, FIELD))
  await button(page, BUS).click()
  await press(page, 'Jouer')
  await onLock(page)
  await page.goto(BASE_URL + LEO_LIES)
  assert.ok(await isChosen(page, BUS))
  assert.ok(await isLocked(page, FIELD))
})

test('« Rejouer » plays the same night, and its endings count apart', async (page) => {
  await start(page, ZOE_THERE)
  await wait(page, 21)
  await press(page, /^Karim/)
  await press(page, /Aller au parking/)
  assert.equal(await ending(page), 'Personne')
  await press(page, 'Rejouer')
  await button(page, /^Zoé/).waitFor()
  await travel(page, 'goBack')
  await onEntry(page)
  assert.match(await button(page, BUS).innerText(), /0 sur 5/)
  assert.match(await button(page, FIELD).innerText(), /1 sur 5/)
})

test('the second night plays without a network after one visit', async (page) => {
  await page.goto(BASE_URL)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.context().setOffline(true)
  await page.goto(BASE_URL + ZOE_THERE)
  await button(page, 'Jouer').click()
  await wait(page, 21)
  await press(page, /Ouvrir le plan/)
  assert.match(await text(page), /Allée des Tilleuls/)
})

runAll('covers.cjs', tests)
