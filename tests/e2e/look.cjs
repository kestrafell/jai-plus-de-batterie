// The comic: what is drawn, what stays in view, and what is left of it in Éco.
const assert = require('node:assert/strict')
const { BASE_URL, settle, wait, button, press, open, start, reserve, ending, text, onLock, runAll } = require('./lib/harness.cjs')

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

test('a bubble pops once, when it arrives, and never in Éco', async (page) => {
  await page.addInitScript(() => {
    window.pops = 0
    addEventListener('animationstart', ({ animationName }) => { if (animationName === 'pop') window.pops++ }, true)
  })
  /** Bubbles that popped while this was done. */
  const popsOf = async (what) => {
    await page.evaluate(() => { window.pops = 0 })
    await what()
    // Real time: the clock of the tests does not hold the animations.
    await page.waitForTimeout(250)
    return page.evaluate(() => window.pops)
  }
  await start(page, '?nuit=A-hist')
  await wait(page, 60)
  assert.equal(await popsOf(() => press(page, /^Léo/)), 0, 'old messages, first time')
  assert.ok(await popsOf(() => press(page, /vocal de Léo/)) > 0, 'new messages')
  await press(page, 'Retour')
  assert.equal(await popsOf(() => press(page, /^Léo/)), 0, 'old messages, second time')
  await press(page, 'Retour')
  await press(page, /Mode Éco/)
  await press(page, /^Léo/)
  assert.equal(await popsOf(() => press(page, /historique de Léo/)), 0, 'Éco')
  await press(page, 'Retour')
  await press(page, /Quitter l'Éco/)
  assert.equal(await popsOf(() => press(page, /^Léo/)), 0, 'after Éco')
})

test('messages come and pop on a browser without checkVisibility', async (page) => {
  await page.addInitScript(() => {
    delete Element.prototype.checkVisibility
    window.pops = 0
    addEventListener('animationstart', ({ animationName }) => { if (animationName === 'pop') window.pops++ }, true)
  })
  await start(page, '?nuit=A-hist')
  assert.equal(await page.evaluate(() => 'checkVisibility' in Element.prototype), false)
  await wait(page, 60)
  await press(page, /^Léo/)
  const lines = page.getByRole('log', { name: 'Messages de Léo' }).locator('.line')
  const before = await lines.count()
  assert.ok(before > 0)
  await press(page, /vocal de Léo/)
  await page.waitForTimeout(250)
  assert.ok(await lines.count() > before)
  assert.ok(await page.evaluate(() => window.pops) > 0)
  await press(page, /^Aller/)
  assert.ok(await ending(page))
})

test('the player stands exactly between the two places', async (page) => {
  await open(page)
  for (const [version, height] of [['tall', 200], ['short', 92]]) {
    const { player, signs, middle } = await page.evaluate(([name, px]) => {
      const scene = document.querySelector('.scene')
      scene.style.height = `${px}px`
      const centre = (element) => {
        const { left, width } = element.getBoundingClientRect()
        return left + width / 2
      }
      const street = scene.querySelector(`.${name}`)
      return {
        player: centre(street.querySelector('ellipse')),
        signs: [...street.querySelectorAll('.sign > :first-child')].map(centre),
        middle: centre(scene),
      }
    }, [version, height])
    assert.equal(signs.length, 2)
    assert.ok(Math.abs(player - middle) < 2, `${version}: player ${player}, middle ${middle}`)
    assert.ok(Math.abs((signs[0] + signs[1]) / 2 - middle) < 2, `${version}: signs ${signs}, middle ${middle}`)
  }
})

test('the bars of the browser follow the page', async (page) => {
  const match = async () => {
    const [bars, shown] = await page.evaluate(() => {
      const { style } = document.body
      style.color = document.querySelector('meta[name=theme-color]').content
      const colours = [getComputedStyle(document.body).color, getComputedStyle(document.documentElement).backgroundColor]
      style.color = ''
      return colours
    })
    assert.equal(bars, shown)
    return bars
  }
  await open(page)
  assert.equal(await match(), 'rgb(255, 255, 255)')
  await page.getByLabel(/Contraste élevé/).check()
  assert.equal(await match(), 'rgb(255, 255, 255)')
  await button(page, 'Jouer').click()
  await press(page, /Mode Éco/)
  assert.equal(await match(), 'rgb(0, 0, 0)')
  await press(page, /Quitter l'Éco/)
  assert.equal(await match(), 'rgb(255, 255, 255)')
})

/** How far the element goes out of what is visible of its list, or of the screen: 0 when wholly shown. */
const hidden = (locator, list) => locator.evaluate((element, selector) => {
  const box = element.getBoundingClientRect()
  const around = selector ? element.closest(selector).getBoundingClientRect() : { top: 0, bottom: innerHeight }
  return Math.round(Math.max(0, around.top - box.top, 0 - box.top, box.bottom - around.bottom, box.bottom - innerHeight))
}, list)

for (const who of ['Léo', 'Inès']) test(`with the answers open, the departure and two messages stay in view: ${who}`, async (page) => {
  await start(page, '?nuit=A-hist')
  await wait(page, 60)
  await press(page, new RegExp(`^${who}`))
  await page.locator('summary:visible').click()
  await settle(page)
  const check = async (moment) => {
    assert.equal(await hidden(button(page, /^Aller/)), 0, `${moment}: the departure`)
    const lines = page.getByRole('log', { name: `Messages de ${who}` }).locator('.line')
    for (const last of [-1, -2]) assert.equal(await hidden(lines.nth(last), '.log'), 0, `${moment}: message ${last}`)
  }
  await check('open')
  const more = page.locator('.replies:visible')
  assert.match(await more.getAttribute('class'), /more/)
  const list = page.locator('.reply-list:visible')
  await list.evaluate((element) => { element.scrollTop = element.scrollHeight })
  await page.waitForTimeout(100)
  assert.doesNotMatch(await more.getAttribute('class'), /more/)
  // A message from someone else adds a banner.
  await list.evaluate((element) => { element.scrollTop = 0 })
  for (let i = 0; i < 12 && !await button(page, /^Nouveau/).isVisible(); i++) await wait(page, 5)
  assert.ok(await button(page, /^Nouveau/).isVisible())
  await check('with a banner')
  for (let i = 0; i < 24; i++) {
    await wait(page, 5)
    assert.equal(await hidden(button(page, /^Aller/)), 0, await button(page, /^Nouveau/).innerText())
  }
})

for (const [size, large] of [[{ width: 360, height: 740 }, false], [{ width: 320, height: 568 }, true]]) {
  test(`Tab shows each answer whole: ${size.width} px${large ? ', text at 200 %' : ''}`, async (page) => {
    await page.setViewportSize(size)
    if (large) await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%' }))
    await start(page, '?nuit=A-hist')
    await settle(page)
    await press(page, /^Léo/)
    await page.locator('summary:visible').press('Enter')
    await settle(page)
    const answers = page.locator('.reply:visible')
    assert.equal(await answers.count(), 5)
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 5; i++) {
        if (key === 'Tab' || i > 0) await page.keyboard.press(key)
        await page.waitForTimeout(30)
        const answer = answers.nth(key === 'Tab' ? i : 4 - i)
        assert.ok(await answer.evaluate((element) => element === document.activeElement))
        assert.equal(await hidden(answer, '.reply-list'), 0, `${key} ${i}`)
      }
    }
  })
}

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
    assert.equal(await page.locator('.panel > svg').count(), 2, 'the ending, then the liar')
    panels.add(await page.locator('.panel').first().innerHTML())
    assert.match(await text(page), truth === 'A' ? /Inès mentait/ : /« Léo » mentait/)
  }
  assert.equal(panels.size, ENDINGS.length)
})

runAll('look.cjs', tests)
