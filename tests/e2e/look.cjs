// The comic: what is drawn, what stays in view, and what is left of it in Éco.
const assert = require('node:assert/strict')
const { BASE_URL, wait, button, press, open, start, reserve, ending, text, onLock, runAll } = require('./lib/harness.cjs')

const tests = []
const test = (name, run) => tests.push({ name, run })

/** Visible drawings, and visible elements written with the font of the comic. */
const look = (page) => page.evaluate(() => {
  const visible = [...document.querySelectorAll('body *')].filter((element) => element.checkVisibility())
  return {
    drawings: visible.filter((element) => element.matches('svg')).length,
    handwritten: visible.filter((element) => /Patrick/.test(getComputedStyle(element).fontFamily)).length,
    colours: [...new Set(visible.flatMap((element) => {
      const { color, backgroundColor, borderTopColor, borderTopWidth } = getComputedStyle(element)
      return [color, backgroundColor, ...(borderTopWidth === '0px' ? [] : [borderTopColor])]
    }))].filter((colour) => !['rgb(0, 0, 0)', 'rgb(255, 255, 255)', 'rgba(0, 0, 0, 0)'].includes(colour)),
  }
})

test('the font comes with the game and is used', async (page) => {
  await open(page)
  await page.evaluate(() => document.fonts.ready)
  assert.ok(await page.evaluate(() => [...document.fonts].some(({ family, status }) => /^"?Patrick Hand"?$/.test(family) && status === 'loaded')))
  const licences = await page.evaluate(() => fetch('licences.txt').then((answer) => answer.text()))
  assert.match(licences, /Patrick Hand[\s\S]*SIL OPEN FONT LICENSE Version 1\.1/)
})

test('Éco has no drawing, no colour and not the font of the comic', async (page) => {
  await start(page, '?nuit=B-vocal')
  await wait(page, 60)
  await press(page, /Ouvrir la carte/)
  assert.ok((await look(page)).drawings > 0)
  await press(page, 'Retour')
  const before = await look(page)
  assert.ok(before.drawings > 0 && before.handwritten > 0)
  await press(page, /Mode Éco/)
  const nothing = { drawings: 0, handwritten: 0, colours: [] }
  assert.deepEqual(await look(page), nothing, 'lock')
  await press(page, /Revoir la carte/)
  assert.deepEqual(await look(page), nothing, 'map')
  await press(page, 'Retour')
  await press(page, /^Léo/)
  assert.deepEqual(await look(page), nothing, 'thread')
  // Without bubbles, each line says who writes.
  const senders = await page.locator('.leo .log .sender').evaluateAll((names) => names.map((name) =>
    name.getBoundingClientRect().width > 10 && name.textContent + getComputedStyle(name, '::after').content))
  assert.ok(senders.length >= 2)
  assert.deepEqual([...new Set(senders)], ['Léo" :"'])
  await press(page, 'Retour')
  await press(page, /Quitter l'Éco/)
  assert.ok((await look(page)).drawings > 0)
})

test('the street leaves the messages and the buttons in view', async (page) => {
  await start(page, '?nuit=A-hist')
  await wait(page, 12)
  const inView = (locator) => locator.evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect()
    const list = element.closest('.scroller')?.getBoundingClientRect() ?? { top: 0, bottom: innerHeight }
    return top >= list.top - 0.5 && bottom <= Math.min(list.bottom, innerHeight) + 0.5
  })
  const check = async (names) => { for (const name of names) assert.ok(await inView(button(page, name)), String(name)) }
  const all = [/^Léo/, /^Inès.*N4 passe encore/, /Ouvrir la carte/, /Mode Éco/]
  await check(all)
  const height = () => page.locator('.scene').evaluate((scene) => scene.clientHeight)
  const early = await height()
  assert.ok(early >= 150, `the street is ${early} px high`)
  await wait(page, 60)
  assert.ok(await height() < early)
  await check([/^Léo/, /Ouvrir la carte/, /Mode Éco/])
})

test('a face comes once per run of messages', async (page) => {
  await start(page, '?nuit=A-hist')
  await wait(page, 60)
  await press(page, /^Léo/)
  const log = page.getByRole('log', { name: /Léo/ })
  assert.ok(await log.locator('.line.leo').count() >= 2)
  assert.equal(await log.locator('svg.face').count(), 1)
  await page.locator('summary:visible').click()
  await wait(page, 1)
  await press(page, /T'es où exactement/)
  assert.equal(await log.locator('svg.face').count(), 2)
})

const LEAVE = { leo: /Aller au parking/, ines: /Aller à l'arrêt/ }
/** How each ending is reached. */
const ENDINGS = [
  ['Rentré', 'A', 'leo'], ['Rentré', 'B', 'ines'],
  ['Rentré, éteint', 'A', 'leo'], ['Rentré, éteint', 'B', 'ines'],
  ['Arnaqué', 'A', 'ines'], ['Arnaqué', 'B', 'leo'],
  ['Vu', 'A', null],
]
test('each of the seven endings has its own panel', async (page) => {
  const panels = new Set()
  await open(page)
  for (const [title, truth, to] of ENDINGS) {
    await page.goto(`${BASE_URL}?nuit=${truth}-hist`)
    await button(page, 'Jouer').click()
    await onLock(page)
    if (to) {
      await wait(page, 10)
      if (title === 'Rentré, éteint') {
        // The proof first, then the battery runs down.
        for (const [who, clue] of [[/^Léo/, /vocal de Léo/], [/^Inès/, /photo d'Inès/]]) {
          await press(page, who)
          await press(page, clue)
          await press(page, 'Retour')
        }
        while (await reserve(page) >= 20) await wait(page, 5)
      }
      await press(page, to === 'leo' ? /^Léo/ : /^Inès/)
      await press(page, LEAVE[to])
    } else await wait(page, 320)
    assert.equal(await ending(page), title)
    assert.equal(await page.locator('.panel svg').count(), 2, 'the ending, then the liar')
    panels.add(await page.locator('.panel').first().innerHTML())
    assert.match(await text(page), truth === 'A' ? /Inès mentait/ : /« Léo » mentait/)
  }
  assert.equal(panels.size, ENDINGS.length)
})

runAll('look.cjs', tests)
