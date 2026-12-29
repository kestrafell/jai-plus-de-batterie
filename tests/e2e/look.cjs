// The comic: what is drawn, what stays in view, and what is left of it in Éco.
const assert = require('node:assert/strict')
const {
  BASE_URL, settle, wait, button, press, open, start, reserve, ending, text, onLock, runAll,
  ask, choice, accuseButton, sendButton, prove, buyAll, LEO_LIES, INES_LIES,
} = require('./lib/harness.cjs')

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
  assert.match(licences, /GPL-3\.0-or-later[\s\S]*GNU GENERAL PUBLIC LICENSE\s+Version 3/)
})

test('Éco has no drawing, no colour and not the font of the comic', async (page) => {
  await start(page, LEO_LIES)
  await wait(page, 70)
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
  await press(page, /^Ça ne colle pas/)
  await choice(page, /étoiles/).click()
  assert.deepEqual(await look(page), nothing, 'accusation')
  await press(page, 'Retour')
  await press(page, 'Retour')
  await press(page, /Quitter l'Éco/)
  assert.ok((await look(page)).drawings > 0)
})

test('the street leaves the messages and the buttons in view', async (page) => {
  await start(page, INES_LIES)
  await wait(page, 16)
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
  // One message fills its line to the pixel: on some machines it wraps, and the street gives 24 px.
  assert.ok(early >= 140, `the street is ${early} px high`)
  await wait(page, 60)
  assert.ok(await height() < early)
  await check([/^Léo/, /Ouvrir la carte/, /Mode Éco/])
})

test('a face comes once per run of messages', async (page) => {
  await start(page, INES_LIES)
  await wait(page, 70)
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
  await start(page, INES_LIES)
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
  await start(page, INES_LIES)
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
  await start(page)
  await onLock(page)
  for (const [version, height] of [['tall', 200], ['short', 92]]) {
    const { player, signs, middle } = await page.evaluate(([name, px]) => {
      const scene = document.querySelector('.scene')
      scene.style.flex = 'none'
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
  await start(page, INES_LIES)
  await wait(page, 70)
  await press(page, new RegExp(`^${who}`))
  await page.locator('summary:visible').click()
  await settle(page)
  const check = async (moment) => {
    assert.equal(await hidden(button(page, /^Aller/)), 0, `${moment}: the departure`)
    const lines = page.getByRole('log', { name: `Messages ${who === 'Léo' ? 'de Léo' : 'd\'Inès'}` }).locator('.line')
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
    await start(page, INES_LIES)
    await settle(page)
    await press(page, /^Léo/)
    await page.locator('summary:visible').press('Enter')
    await settle(page)
    const answers = page.locator('.reply:visible')
    assert.equal(await answers.count(), 3)
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 3; i++) {
        if (key === 'Tab' || i > 0) await page.keyboard.press(key)
        await page.waitForTimeout(30)
        const answer = answers.nth(key === 'Tab' ? i : 2 - i)
        assert.ok(await answer.evaluate((element) => element === document.activeElement))
        assert.equal(await hidden(answer, '.reply-list'), 0, `${key} ${i}`)
      }
    }
  })
}

test('the first lock screen says what to do, until a conversation is opened', async (page) => {
  await start(page, INES_LIES)
  const goal = page.getByText('Ouvre une conversation pour questionner, vérifier, accuser ou partir.')
  const check = async (moment, buttons) => {
    assert.ok(await goal.isVisible(), moment)
    assert.equal(await hidden(goal), 0, `${moment}: the goal`)
    for (const name of buttons) assert.equal(await hidden(button(page, name)), 0, `${moment}: ${name}`)
    for (const name of buttons.slice(0, 2)) {
      assert.equal(await hidden(button(page, name), '.scroller'), 0, `${moment}: ${name}, in the list`)
    }
  }
  const all = [/^Léo/, /^Inès/, /Ouvrir la carte/, /Mode Éco/]
  await check('start', [all[0]])
  await wait(page, 16)
  await check('both contacts', all)
  await wait(page, 80)
  await check('every notice', all)
  await press(page, /Mode Éco/)
  await check('Éco', [...all.slice(0, 3), /Quitter l'Éco/])
  // The map is not a conversation.
  await press(page, /Quitter l'Éco/)
  await press(page, /Ouvrir la carte/)
  await press(page, 'Retour')
  assert.ok(await goal.isVisible())
  await press(page, /^Inès/)
  await press(page, 'Retour')
  assert.equal(await goal.isVisible(), false)
})

test('both contacts look equally like buttons, and their messages stand apart', async (page) => {
  await start(page, INES_LIES)
  await wait(page, 82)
  const looks = await page.locator('.card').evaluateAll((cards) => cards.map((card) => {
    const { boxShadow } = getComputedStyle(card.querySelector('.bubble'))
    const { content, width, right } = getComputedStyle(card.querySelector('.bubble'), '::after')
    return { boxShadow, content, width, right }
  }))
  assert.equal(looks.length, 2)
  assert.deepEqual(looks[0], looks[1])
  assert.notEqual(looks[0].boxShadow, 'none')
  assert.notEqual(looks[0].content, 'none')
  for (const card of await page.locator('.card').all()) {
    const [first, second] = await card.locator('.excerpt > *').evaluateAll((messages) =>
      messages.map((message) => message.getBoundingClientRect()).map(({ top, bottom }) => ({ top, bottom })))
    const gap = second.top - first.bottom
    assert.ok(gap >= 3 && gap <= 10, `${gap} px between two messages`)
  }
})

/** Where each line of the conversation starts, from the top of what is visible, and whether the end is in view. */
const reading = (page) => page.locator('.log:visible').evaluate((log) => {
  const { top } = log.getBoundingClientRect()
  return {
    starts: [...log.children].map((line) => Math.round(line.getBoundingClientRect().top - top)),
    height: log.clientHeight,
    atEnd: log.scrollHeight - log.scrollTop - log.clientHeight < 2,
  }
})
for (const height of [740, 640]) {
  test(`what was just bought shows from its first line: 360x${height}`, async (page) => {
    await page.setViewportSize({ width: 360, height })
    await start(page, LEO_LIES)
    // Past the first notice, so that no banner comes in between.
    await wait(page, 40)
    await press(page, /^Léo/)
    let overflowed = false
    for (const name of [/vocal de Léo/, /historique de Léo/]) {
      const { starts: { length } } = await reading(page)
      await press(page, name)
      await page.waitForTimeout(250)
      const { starts, height: visible, atEnd } = await reading(page)
      assert.ok(starts[length] >= 0 && starts[length] < visible - 24, `${name}: starts at ${starts[length]} of ${visible}`)
      overflowed ||= !atEnd
      // Either the end is in view, or the first new line is at the top.
      assert.ok(atEnd || starts[length] <= 16, `${name}: starts at ${starts[length]}, end out of view`)
    }
    // On the higher screen, everything fits.
    assert.ok(overflowed || height > 640, 'no result was too long')
  })

  test(`a message that comes does not move what is being read: 360x${height}`, async (page) => {
    await page.setViewportSize({ width: 360, height })
    await start(page, LEO_LIES)
    await wait(page, 40)
    await press(page, /^Léo/)
    for (const name of [/vocal de Léo/, /historique de Léo/]) await press(page, name)
    await page.locator('.log:visible').evaluate((log) => { log.scrollTop = 20 })
    // The bubbles have finished popping.
    await page.waitForTimeout(300)
    const before = await reading(page)
    assert.equal(before.atEnd, false)
    // Léo writes at 180: the history has already brought his message of 67.
    await wait(page, 145)
    const after = await reading(page)
    assert.ok(after.starts.length > before.starts.length)
    assert.deepEqual(after.starts.slice(0, before.starts.length), before.starts)
    // At the end of the conversation, the next message comes into view. Léo writes at 315.
    await page.locator('.log:visible').evaluate((log) => { log.scrollTop = log.scrollHeight })
    await page.waitForTimeout(100)
    await wait(page, 135)
    const end = await reading(page)
    assert.ok(end.starts.length > after.starts.length)
    assert.ok(end.atEnd)
  })
}

test('below the price, with the answers open, the departure stays in view', async (page) => {
  await start(page, LEO_LIES)
  await wait(page, 40)
  await buyAll(page)
  // The banners come and change while the conversation is open.
  await press(page, /^Inès/)
  while (await reserve(page) >= 15) await wait(page, 3)
  assert.ok((await reading(page)).atEnd, 'before')
  await page.locator('summary:visible').click()
  await settle(page)
  const leave = button(page, /^Aller/)
  assert.ok(await leave.getByText(/s'éteindra en route/).isVisible())
  assert.equal(await hidden(leave), 0)
  await page.waitForTimeout(100)
  assert.ok((await reading(page)).atEnd, 'the last message went out of view')
})

/** How each ending is reached: who is real, who is joined, and with what. */
const ENDINGS = [
  ['Rentré', INES_LIES, /^Léo/, 'proof'], ['Rentré', LEO_LIES, /^Inès/, 'proof'],
  ['Rentré, éteint', INES_LIES, /^Léo/, 'proof, then nothing left'], ['Rentré, éteint', LEO_LIES, /^Inès/, 'proof, then nothing left'],
  ['Rentré, sans savoir', INES_LIES, /^Léo/], ['Rentré, sans savoir', LEO_LIES, /^Inès/],
  ['Arnaqué', INES_LIES, /^Inès/], ['Arnaqué', LEO_LIES, /^Léo/],
]
test('each ending has its own panel, and tells what it should', async (page) => {
  const panels = new Set()
  await open(page)
  for (const [title, night, to, how] of ENDINGS) {
    await page.goto(BASE_URL + night)
    await button(page, 'Jouer').click()
    await onLock(page)
    await wait(page, 16)
    if (how) await prove(page, night)
    if (how === 'proof, then nothing left') {
      await press(page, /^Léo/)
      for (const name of [/historique de Léo/, /vocal de Léo/]) await press(page, name)
      await press(page, 'Retour')
      await press(page, /^Inès/)
      await press(page, /photo d'Inès/)
      await press(page, 'Retour')
      while (await reserve(page) >= 15) await wait(page, 5)
    }
    await press(page, to)
    await press(page, /^Aller/)
    assert.equal(await ending(page), title)
    const shown = await text(page)
    const liar = night === INES_LIES ? /Inès mentait/ : /« Léo » mentait/
    if (title === 'Rentré, sans savoir') {
      assert.doesNotMatch(shown, /mentait|robot|volé/)
      assert.match(shown, /Tu n'as rien pu prouver/)
    } else assert.match(shown, liar)
    assert.equal(/Ce qui ne collait pas/.test(shown), Boolean(how), title)
    assert.equal(await page.locator('.panel > svg').count(), title === 'Rentré, sans savoir' ? 1 : 2, 'the ending, then the liar')
    panels.add(await page.locator('.panel').first().innerHTML())
  }
  assert.equal(panels.size, ENDINGS.length)
  await page.goto(BASE_URL)
  assert.match(await text(page), /Fins vues : 4 sur 5/)
})

/** Of the accusation: what is on screen, and the sizes to touch. */
for (const size of [{ width: 390, height: 844 }, { width: 360, height: 640 }, { width: 375, height: 553 }, { width: 320, height: 568 }, { width: 740, height: 360 }]) {
  test(`accusing: the send button stays, the preview and the choice show whole: ${size.width}x${size.height}`, async (page) => {
    await page.setViewportSize(size)
    await start(page, LEO_LIES)
    await wait(page, 16)
    await press(page, /Ouvrir la carte/)
    await press(page, 'Retour')
    await press(page, /^Léo/)
    for (const name of [/historique de Léo/, /vocal de Léo/]) await press(page, name)
    await ask(page, /T'es où exactement/)
    await press(page, /^Ça ne colle pas/)
    const send = sendButton(page)
    assert.equal(await hidden(send), 0, 'send, at first')
    const cards = page.locator('.choice:visible')
    const count = await cards.count()
    // Two phrases, one of them brought by the history, then the facts.
    assert.equal(count, 2 + 4 + 2 + 5)
    for (let i = 0; i < count; i++) {
      const card = cards.nth(i)
      const { width, height } = await card.boundingBox()
      assert.ok(height >= 44 && width >= 200, `choice ${i}: ${width}x${height}`)
      // Anywhere on the card, here near its right end.
      await card.click({ position: { x: width - 12, y: height - 10 } })
      assert.ok(await card.getByRole('radio').isChecked())
      assert.equal(await hidden(send), 0, `send, choice ${i}`)
      const covered = await card.evaluate((element) =>
        Math.round(element.getBoundingClientRect().bottom - document.querySelector('.confront:not([hidden]) .dock').getBoundingClientRect().top))
      assert.ok(covered <= 0, `choice ${i} is under the dock by ${covered} px`)
    }
    // By its shape too, not only by its colour.
    const looks = (card) => card.evaluate((element) => [getComputedStyle(element).boxShadow, getComputedStyle(element.querySelector('input'), '::before').content])
    assert.notDeepEqual(await looks(cards.first()), await looks(cards.last()))
  })
}

for (const [size, zoom] of [[{ width: 320, height: 568 }, '200%'], [{ width: 390, height: 844 }, '200%'], [{ width: 360, height: 740 }, '150%']]) {
  test(`with large text, the pair is shown before it can be sent: ${size.width}x${size.height}, ${zoom}`, async (page) => {
    await page.setViewportSize(size)
    await page.addInitScript((value) => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = value }), zoom)
    await start(page, LEO_LIES)
    await wait(page, 16)
    await press(page, /Ouvrir la carte/)
    await press(page, 'Retour')
    await press(page, /^Léo/)
    await ask(page, /T'es où exactement/)
    await press(page, /^Ça ne colle pas/)
    const preview = page.getByRole('group', { name: 'Ce que tu vas envoyer' })
    /** Which pixels of the preview can be seen, from its top. */
    const seen = () => preview.evaluate((element) => {
      const { top, bottom } = element.getBoundingClientRect()
      const end = document.querySelector('.confront:not([hidden]) .foot').getBoundingClientRect().top
      return { from: Math.max(0, -top), to: Math.min(bottom, end) - top, whole: bottom - top }
    })
    for (const fact of [/étoiles/, /deux niveaux/]) {
      await choice(page, /au niveau -1/).click()
      await choice(page, fact).click()
      await settle(page)
      assert.ok((await seen()).to < 8, 'the preview was already in view')
      const before = await reserve(page)
      let read = 0
      for (let i = 0; i < 4 && read < (await seen()).whole - 4; i++) {
        await press(page, /^Relire avant d'envoyer/)
        await page.waitForTimeout(100)
        const { from, to } = await seen()
        assert.ok(from <= read, `skipped from ${read} to ${from}`)
        assert.ok(to > read, 'did not move')
        read = to
      }
      assert.ok(before - await reserve(page) <= 1, 'reading is free')
      assert.equal(await hidden(sendButton(page)), 0)
      assert.match(await sendButton(page).innerText(), /^Envoyer à Léo/)
    }
    await press(page, /^Envoyer/)
    await accuseButton(page).waitFor()
    assert.ok(await accuseButton(page).getByText('Léo ne répond plus aux accusations').isVisible())
  })
}

test('an arrow says that the preview goes on, until its end', async (page) => {
  await page.setViewportSize({ width: 740, height: 360 })
  await start(page, LEO_LIES)
  await wait(page, 70)
  await press(page, /^Léo/)
  await press(page, /historique de Léo/)
  await press(page, /^Ça ne colle pas/)
  const frame = page.locator('.preview-frame:visible')
  const arrow = () => frame.evaluate((element) => getComputedStyle(element, '::before').content !== 'none')
  await choice(page, /qui conduit/).click()
  await page.waitForTimeout(100)
  assert.equal(await arrow(), false)
  await choice(page, /En septembre/).click()
  await page.waitForTimeout(100)
  assert.equal(await arrow(), true)
  assert.match(await sendButton(page).innerText(), /^Relire avant d'envoyer/)
  await frame.locator('.preview').evaluate((preview) => { preview.scrollTop = preview.scrollHeight })
  await page.waitForTimeout(100)
  assert.equal(await arrow(), false)
  assert.match(await sendButton(page).innerText(), /^Envoyer à Léo/)
})

test('« Ça ne colle pas » is in view in both conversations from their first message', async (page) => {
  await start(page, LEO_LIES)
  await wait(page, 16)
  for (const who of [/^Léo/, /^Inès/]) {
    await press(page, who)
    assert.equal(await hidden(accuseButton(page)), 0)
    await press(page, 'Retour')
  }
})

test('back from the accusation, the conversation is where it was read', async (page) => {
  await start(page, LEO_LIES)
  await wait(page, 40)
  await press(page, /^Léo/)
  for (const name of [/vocal de Léo/, /historique de Léo/]) await press(page, name)
  await page.locator('.log:visible').evaluate((log) => { log.scrollTop = 30 })
  await page.waitForTimeout(300)
  const before = await reading(page)
  await press(page, /^Ça ne colle pas/)
  await press(page, 'Retour')
  await accuseButton(page).waitFor()
  assert.deepEqual(await reading(page), before)
})

runAll('look.cjs', tests)
