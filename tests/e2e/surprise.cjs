// The surprise party: three questions, the facts Inès already has, and what she makes of each answer.
const assert = require('node:assert/strict')
const {
  BASE_URL, settle, wait, button, press, open, start, reserve, ending, text, travel, onEntry, focused, setVisibility, runAll, ask,
} = require('./lib/harness.cjs')
const { installMeasures } = require('./lib/measure.cjs')
const { checkFocus, tabTo, enter, checkContrast } = require('./lib/checks.cjs')

const tests = []
const test = (name, run) => tests.push({ name, run })

/** The library, a choir, on foot. The photo is against the swimming pool, the messages against the supermarket. */
const LIBRARY = '?nuit=surprise-bibliotheque.piscine.supermarche-chorale.tele.enfants-pied.bus.velo-enfants.bus-tele.pied-poste.cinema.fontaine-121122-piscine'
/** What holds on this night. */
const HELD = [/À la bibliothèque/, /Une chorale/, /À pied/]
const INES = /^Inès/
const ROOM = /^Le salon/
const UP = /Dis-lui de monter/
/** After an answer, the excuses rest for a second. */
const say = async (page, excuse) => {
  await button(page, excuse).click()
  await wait(page, 1.2)
}
const again = (page) => press(page, 'Trouver autre chose')
const trust = async (page) => (await page.locator('.trust').innerText()).trim()
const excuse = (page, words) => page.locator('.excuse:visible').filter({ hasText: words })
const loadStill = (page) => page.addInitScript(() => localStorage.setItem('jai-plus-de-batterie', '{"reducedMotion":true}'))

test('no slip, by touch: every source opened, three answers that hold, and the party', async (page) => {
  await start(page, LIBRARY)
  assert.match(await page.title(), /^J'ai plus de batterie\s: La surprise$/)
  await wait(page, 16)
  await press(page, ROOM)
  await press(page, /capture de Karim/)
  await press(page, /Réécouter le vocal/)
  await press(page, 'Retour')
  await press(page, /plan du quartier/)
  await press(page, 'Écrire à Inès')
  await press(page, /photo d'Inès/)
  // The price of a slip and of the way out, before the first answer.
  assert.match(await text(page), /Vendredi 14 janvier t'es où \?.*Un faux pas coûte 10\. Lui dire de monter, 4\./)
  assert.equal(await trust(page), 'Elle te croit.')
  assert.equal(await button(page, UP).count(), 0)
  for (const words of HELD) {
    await excuse(page, words).tap()
    await wait(page, 1.2)
    assert.equal(await trust(page), 'Elle te croit.')
  }
  // Her own moment for each answer that holds, and the same face each time.
  assert.equal(await page.locator('.log .accepts').count(), 3)
  await press(page, 'Retour')
  assert.match(await text(page), /Tes trois réponses tiennent\. Dis à Inès de monter\./)
  await press(page, INES)
  await press(page, UP)
  assert.match(await ending(page), /^Surprise/)
  const shown = await text(page)
  assert.match(shown, /Tes trois réponses Où tu étais Ce qui tenait : À la bibliothèque Inès/)
  assert.match(shown, /Le bruit Ce qui tenait : Une chorale Inès.*Le retour Ce qui tenait : À pied Inès/)
  assert.match(shown, /Fins vues : 1 sur 5/)
})

test('no slip, with Tab and Enter: the focus always visible, and one answer for a held key', async (page) => {
  await page.addInitScript(installMeasures)
  await open(page, LIBRARY)
  await enter(page, 'Jouer')
  await wait(page, 5)
  await enter(page, /plan du quartier/)
  assert.equal(await focused(page), 'Plan du quartier')
  await enter(page, 'Écrire à Inès')
  await tabTo(page, excuse(page, HELD[0]))
  await page.keyboard.down('Enter')
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await wait(page, 1.2)
  assert.equal(await page.locator('.log .moi').count(), 1)
  await checkFocus(page)
  await enter(page, 'Ce qu\'elle sait')
  await checkFocus(page)
  await enter(page, 'Retour')
  assert.equal(await focused(page), 'Ce qu\'elle sait')
  for (const words of HELD.slice(1)) {
    await enter(page, words)
    await checkFocus(page)
    await wait(page, 1)
  }
  await enter(page, UP)
  assert.match(await ending(page), /^Surprise/)
})

test('one slip: she sends it back with her fact, the way the player used to, and the night goes on', async (page) => {
  await start(page, LIBRARY)
  await press(page, INES)
  await say(page, HELD[0])
  const before = await reserve(page)
  await say(page, /Une télé/)
  assert.ok(before - await reserve(page) >= 10)
  // The phrase, then the fact, each on its card, then the words of the button of the other nights.
  const refusal = await page.locator('.log .line').evaluateAll((lines) => lines.slice(-4).map((line) => [line.className.match(/quotes|proves|refuses/)?.[0], line.innerText.replace(/\s+/g, ' ')]))
  assert.deepEqual(refusal.map(([card]) => card), ['quotes', 'proves', 'refuses', undefined])
  assert.match(refusal[0][1], /tu me dis « c'est une télé »\. et moi j'ai ça :/)
  assert.match(refusal[1][1], /Vocal de 19:31 : Karim demande/)
  assert.match(refusal[2][1], /ça ne colle pas/)
  assert.match(await trust(page), /Elle doute\s: encore un faux pas et elle monte\./)
  // The messages have the room until the player asks for the excuses.
  assert.equal(await page.locator('.excuse:visible').count(), 0)
  await again(page)
  assert.equal(await focused(page), 'et c\'est quoi ce bruit derrière toi, dans ton vocal ?')
  const struck = excuse(page, /Une télé/)
  assert.match(await struck.innerText(), /elle n'y croit plus/)
  await struck.click({ force: true })
  await wait(page, 1.2)
  assert.equal(await page.locator('.log .moi').count(), 2)
  // The same excuses in the same order, the refused one still there.
  assert.deepEqual((await page.locator('.excuse:visible .label').allInnerTexts()), ['Une télé', 'Un groupe d\'enfants', 'Une chorale'])
  for (const words of HELD.slice(1)) await say(page, words)
  await press(page, UP)
  assert.equal(await ending(page), 'Elle a fait semblant')
  const shown = await text(page)
  assert.match(shown, /Le bruit Toi c'est une télé Ce qu'elle sait Vocal de 19:31.*Une télé ne répond pas quand on lui parle\. Ce qui tenait : Une chorale/)
  // Her opinions are for a clean night.
  assert.equal(await page.locator('.answered .ines').count(), 0)
})

test('two slips, the second on the last question: read first, then too early, and « On la refait »', async (page) => {
  await start(page, LIBRARY)
  await press(page, INES)
  await say(page, /À la piscine/)
  await again(page)
  for (const words of [HELD[0], HELD[1], /En bus/]) await say(page, words)
  assert.match(await trust(page), /Elle monte\.$/)
  assert.match(await text(page), /sa carte de bus est chez moi/)
  assert.deepEqual(await page.locator('.thread:visible .dock button:visible').allInnerTexts(), ['La suite'])
  await press(page, 'La suite')
  assert.equal(await ending(page), 'Trop tôt')
  const shown = await text(page)
  // Both slips with their reasons, and a place needs two facts.
  assert.match(shown, /je suis à la piscine depuis 19:15 Ce qu'elle sait Photo d'Inès.*Piscine : une seule porte.*Le retour Toi.*sa carte de bus/)
  assert.deepEqual((await page.locator('.end button').allInnerTexts()).map((name) => name.trim()), ['On la refait', 'Défier un ami', 'Accueil et réglages'])
  await press(page, 'On la refait')
  await button(page, INES).waitFor()
  assert.equal(await page.locator('.trust:visible').count(), 0)
})

for (const [how, leave] of [
  ['« Retour »', (page) => press(page, 'Retour')],
  ['the Back button of the phone', (page) => travel(page, 'goBack')],
]) test(`after the last slip, ${how} leads to the end, never back to a night that is over`, async (page) => {
  await start(page, LIBRARY)
  await press(page, INES)
  await say(page, /À la piscine/)
  await again(page)
  await say(page, /Au supermarché/)
  // Time no longer counts.
  await wait(page, 30)
  await button(page, 'La suite').waitFor()
  await leave(page)
  await page.getByRole('heading', { name: 'Trop tôt' }).waitFor()
  await page.waitForTimeout(150)
  await travel(page, 'goBack')
  await onEntry(page)
  assert.match(await button(page, /^Nuit 4/).innerText(), /1 sur 5/)
})

test('silence: at 20:00 she comes with a soup, whatever screen is open', async (page) => {
  await start(page, LIBRARY)
  await press(page, INES)
  await press(page, 'Ce qu\'elle sait')
  await wait(page, 471)
  assert.equal(await ending(page), 'Vu')
  const shown = await text(page)
  assert.match(shown, /Il est 20:00, et tu n'as pas dit à Inès de monter\..*une soupe/)
  // None was given.
  assert.match(shown, /Les trois questions Où tu étais/)
  assert.match(shown, /Ce qui tenait : À la bibliothèque.*Ce qui tenait : Une chorale.*Ce qui tenait : À pied/)
})

test('below the price: the button says so, and the party is in the dark', async (page) => {
  await page.addInitScript(() => localStorage.setItem('jai-plus-de-batterie', '{"timed":false}'))
  await start(page, LIBRARY)
  await press(page, ROOM)
  await press(page, /capture de Karim/)
  await press(page, /Réécouter le vocal/)
  await ask(page, /bien caché/)
  await ask(page, /un cadeau/)
  await press(page, 'Retour')
  await press(page, /plan du quartier/)
  await press(page, 'Écrire à Inès')
  await press(page, /photo d'Inès/)
  await ask(page, /pas froid/)
  assert.match(await text(page), /Un faux pas viderait la batterie, et elle monterait\./)
  await ask(page, /prévu quoi/)
  for (const words of HELD) await say(page, words)
  assert.match(await button(page, UP).innerText(), /s'éteindra en route/)
  await press(page, UP)
  assert.match(await ending(page), /dans le noir$/)
})

test('a slip that empties the battery is read before the end too', async (page) => {
  await page.addInitScript(() => localStorage.setItem('jai-plus-de-batterie', '{"timed":false}'))
  await start(page, LIBRARY)
  await press(page, ROOM)
  await press(page, /capture de Karim/)
  await press(page, /Réécouter le vocal/)
  await ask(page, /bien caché/)
  await ask(page, /un cadeau/)
  await press(page, 'Retour')
  await press(page, /plan du quartier/)
  await press(page, 'Écrire à Inès')
  await press(page, /photo d'Inès/)
  await ask(page, /pas froid/)
  await say(page, /À la piscine/)
  assert.equal(await trust(page), 'Batterie vide. Ton écran s\'éteint.')
  await press(page, 'La suite')
  assert.equal(await ending(page), 'Vu')
  assert.match(await text(page), /Où tu étais Toi je suis à la piscine/)
})

test('one tap, one answer: a double tap never sends the next one, nor the departure', async (page) => {
  await start(page, LIBRARY)
  await press(page, INES)
  for (const [i, words] of HELD.entries()) {
    const box = await excuse(page, words).boundingBox()
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
    // Twice at once, then a third time once a double tap is no longer one.
    await page.mouse.click(x, y)
    await page.mouse.click(x, y)
    await page.clock.runFor(600)
    await page.mouse.click(x, y)
    await page.clock.runFor(1200)
    assert.equal(await page.locator('.log .moi').count(), i + 1)
  }
  // On the departure, exactly where the last excuse was.
  await button(page, UP).waitFor()
})

test('what she knows: the facts found so far by source, with the question, and nothing about what they mean', async (page) => {
  await start(page, LIBRARY)
  await wait(page, 16)
  await press(page, INES)
  await press(page, 'Ce qu\'elle sait')
  assert.match(await text(page), /Vendredi 14 janvier t'es où \? Tu n'as encore rien vérifié\./)
  await press(page, 'Retour')
  await press(page, 'Retour')
  await press(page, /plan du quartier/)
  // Back at the map from the lock screen: opened before any answer, it is still there after.
  await press(page, 'Retour')
  await press(page, 'Revoir le plan')
  await press(page, 'Retour')
  await press(page, ROOM)
  await press(page, /capture de Karim/)
  await press(page, 'Ce qu\'elle sait')
  assert.deepEqual(await page.locator('.known h2:visible').allInnerTexts(), ['La capture de Karim', 'Le plan du quartier'])
  // Nobody sent her what is only written in the room.
  assert.doesNotMatch(await page.locator('.known .scroller').innerText(), /refusait de te revoir/)
  await press(page, 'Revoir le plan')
  await page.getByRole('heading', { name: 'Plan du quartier' }).waitFor()
  await press(page, 'Écrire à Inès')
  await say(page, HELD[0])
  await press(page, 'Ce qu\'elle sait')
  assert.match(await text(page), /ce bruit derrière toi.*Tu lui as dit : À la bibliothèque/)
  await press(page, 'Écrire à Inès')
  await excuse(page, HELD[1]).waitFor()
})

test('the map: three places in the same order, each a heading, five lines each, the day and the hours beside', async (page) => {
  await start(page, LIBRARY)
  await press(page, /plan du quartier/)
  assert.deepEqual(await page.getByRole('heading', { level: 2 }).allInnerTexts(), ['Piscine', 'Supermarché', 'Bibliothèque'])
  assert.deepEqual(await page.locator('.place-card').evaluateAll((cards) => cards.map((card) => card.querySelectorAll('li').length)), [5, 5, 5])
  const first = await page.locator('.place-card').first().innerText()
  assert.match(first.replace(/\s+/g, ' '), /Piscine Porte : une seule, juste en face de la poste\. .*(Télé|Enfants|Chant) : /)
  await page.locator('.map .scroller').evaluate((list) => { list.scrollTop = list.scrollHeight })
  const { y, height } = await page.locator('.when').boundingBox()
  assert.ok(y >= 0 && y + height < 740)
  assert.match(await page.locator('.when').innerText(), /Vendredi 14 janvier\..*19:15.*20\sh/)
})

test('the room: each message with a face and a name, one card for all, and a banner that says where', async (page) => {
  await start(page, LIBRARY)
  await wait(page, 16)
  assert.match(await button(page, ROOM).innerText(), /5 nouveaux/)
  assert.match(await button(page, ROOM).innerText(), /Léo\s: J'ai commencé à écrire à Inès/)
  assert.ok(await page.locator('.card.salon .face .features').count() >= 3)
  await press(page, ROOM)
  await page.getByRole('log', { name: 'Messages du salon' }).waitFor()
  const speakers = await page.locator('.thread.salon .log .first').evaluateAll((lines) => lines.map((line) => [line.querySelector('.sender').textContent, line.querySelectorAll('.face').length]))
  assert.deepEqual(speakers.map(([name]) => name), ['Karim', 'Malo', 'Karim', 'Léo'])
  assert.ok(speakers.every(([, faces]) => faces === 1))
  // The message that nobody sent looks like any other.
  const looks = await page.locator('.thread.salon .log .bubble').evaluateAll((lines) => lines.map((line) => {
    const { color, opacity, textDecorationLine, borderStyle, backgroundColor } = getComputedStyle(line)
    return [color, opacity, textDecorationLine, borderStyle, backgroundColor].join()
  }))
  assert.equal(new Set(looks).size, 1)
  await press(page, 'Retour')
  await press(page, INES)
  await wait(page, 50)
  await button(page, /^Nouveau Le salon, (Malo|Jeanne)/).click()
  await settle(page)
  assert.equal(await page.getByRole('heading', { level: 1 }).innerText(), 'Le salon')
  // Nobody can be accused tonight.
  assert.equal(await button(page, /Ça ne colle pas/).count(), 0)
})

test('the screen before the first answer is the same whatever holds', async (page) => {
  const seen = []
  await loadStill(page)
  await open(page)
  for (const night of [LIBRARY, LIBRARY.replace('chorale.tele.enfants', 'enfants.tele.chorale')]) {
    await page.goto(BASE_URL + night)
    await press(page, 'Jouer')
    await wait(page, 16)
    const shots = [await page.locator('.phone').innerHTML()]
    await press(page, INES)
    shots.push(await page.locator('.phone').innerHTML())
    await press(page, 'Ce qu\'elle sait')
    shots.push(await page.locator('.phone').innerHTML())
    seen.push(shots)
  }
  assert.deepEqual(seen[0], seen[1])
})

/** Every screen of the night, once each, on a night with a slip. */
async function eachScreen(page, look) {
  await wait(page, 16)
  await look('lock')
  await press(page, ROOM)
  await press(page, /capture de Karim/)
  await look('room')
  await press(page, 'Retour')
  if (await button(page, /plan du quartier/).getAttribute('aria-disabled') !== 'true') {
    await press(page, /plan du quartier/)
    await look('map')
    await press(page, 'Retour')
  }
  await press(page, INES)
  await look('question')
  await say(page, HELD[0])
  await look('accepted')
  await say(page, /Une télé/)
  await look('refused')
  await again(page)
  await look('struck')
  await press(page, 'Ce qu\'elle sait')
  await look('known')
  await press(page, 'Écrire à Inès')
  await say(page, /Un groupe d'enfants/)
  await look('last')
  await press(page, 'La suite')
  await look('end')
}

test('every screen has enough contrast, in high contrast too', async (page) => {
  await page.addInitScript(installMeasures)
  await loadStill(page)
  await start(page, LIBRARY)
  let words = ''
  await eachScreen(page, async (screen) => { words += await checkContrast(page, screen, false) })
  assert.match(words, /elle n'y croit plus.*Ce qui tenait/)
})

test('Éco: only text, the same words, enough contrast, and the end is within reach', async (page) => {
  await page.addInitScript(installMeasures)
  await start(page, LIBRARY)
  await press(page, /Mode Éco/)
  const looks = []
  await eachScreen(page, async (screen) => {
    looks.push(screen)
    await checkContrast(page, screen, screen !== 'end')
    if (screen === 'end') return
    assert.equal(await page.locator('.phone .art:visible').count(), 0, screen)
    if (screen === 'refused') assert.match(await text(page), /Elle doute.*tu me dis « c'est une télé »\. et moi j'ai ça :.*ça ne colle pas/)
  })
  assert.ok(looks.includes('end'))
})

for (const [width, height, size] of [[320, 568, 100], [320, 640, 200], [390, 844, 100], [844, 390, 100]]) {
  test(`nothing is cut and every button can be reached at ${width} × ${height}, text at ${size} %`, async (page) => {
    await page.addInitScript(installMeasures)
    await loadStill(page)
    await page.setViewportSize({ width, height })
    await open(page, LIBRARY)
    await page.evaluate((percent) => { document.documentElement.style.fontSize = `${percent}%` }, size)
    await button(page, 'Jouer').click()
    await eachScreen(page, async (screen) => {
      assert.deepEqual(await page.evaluate(() => measure.cutTexts()), [], screen)
      assert.ok(await page.evaluate(() => measure.smallestText()) >= 16 * size / 100, screen)
      assert.deepEqual(await page.evaluate(() => measure.brokenWords()), [], screen)
      const small = await page.locator('button:visible, summary:visible').evaluateAll((buttons) => buttons.map((one) => [one.textContent, one.getBoundingClientRect().height]).filter(([, tall]) => tall < 44))
      assert.deepEqual(small, [], screen)
    })
  })
}

/** How far each line goes out of the part of the messages on screen, from the first chosen one to the last. */
const hiddenPart = (page, first, last) => page.locator('.log:visible').evaluate((log, [from, to]) => {
  const { top, bottom } = log.getBoundingClientRect()
  const start = [...log.querySelectorAll(from)].at(-1).getBoundingClientRect()
  const end = [...log.querySelectorAll(to)].at(-1).getBoundingClientRect()
  return Math.max(0, top - start.top, end.bottom - bottom)
}, [first, last])

for (const [width, height] of [[320, 568], [360, 640], [390, 664]]) {
  test(`at ${width} × ${height}, a refused place shows the phrase, both facts and the verdict at once, a message waiting or not`, async (page) => {
    await loadStill(page)
    await page.setViewportSize({ width, height })
    await start(page, LIBRARY)
    await press(page, INES)
    // The room writes meanwhile.
    await wait(page, 60)
    await page.locator('.banner').waitFor()
    await say(page, /Au supermarché/)
    assert.equal(await page.locator('.log:visible .proves').count(), 2)
    assert.equal(await hiddenPart(page, '.quotes', '.refuses'), 0)
    assert.equal(await page.locator('.banner:visible').count(), 0)
    await again(page)
    await page.locator('.banner').waitFor()
    await say(page, /À la piscine/)
    assert.equal(await page.locator('.log:visible .proves').count(), 4)
    assert.equal(await hiddenPart(page, '.quotes', '.refuses'), 0)
  })
}

test('what does not fit below a refusal is announced by an arrow, until it is read', async (page) => {
  await loadStill(page)
  await page.setViewportSize({ width: 320, height: 568 })
  await open(page, LIBRARY)
  await page.evaluate(() => { document.documentElement.style.fontSize = '150%' })
  await button(page, 'Jouer').click()
  await press(page, INES)
  await say(page, /Au supermarché/)
  await page.locator('.thread.more:visible').waitFor()
  await page.locator('.log:visible').evaluate((log) => { log.scrollTop = log.scrollHeight })
  await page.locator('.thread:not(.more):visible').waitFor()
})

test('the answer to a paid joke comes into view, with Inès and in the room', async (page) => {
  await loadStill(page)
  await page.setViewportSize({ width: 390, height: 664 })
  await start(page, LIBRARY)
  await wait(page, 16)
  for (const [who, jokes] of [[ROOM, [/bien caché/, /un cadeau/]], [INES, [/pas froid/, /prévu quoi/]]]) {
    await press(page, who)
    for (const joke of jokes) {
      await ask(page, joke)
      assert.equal(await hiddenPart(page, '.moi + .line', '.line'), 0, String(joke))
    }
    await press(page, 'Retour')
  }
})

test('« Écrire à Inès » finds the excuses at once, and an answer closes « Bavarder »', async (page) => {
  await start(page, LIBRARY)
  await press(page, INES)
  await say(page, /Une télé|À la piscine/)
  assert.equal(await page.locator('.excuse:visible').count(), 0)
  await press(page, 'Ce qu\'elle sait')
  await press(page, 'Écrire à Inès')
  assert.equal(await page.locator('.excuse:visible').count(), 3)
  await page.locator('summary:visible').click()
  await settle(page)
  assert.ok(await page.locator('.reply:visible').count() > 0)
  await say(page, HELD[0])
  assert.equal(await page.locator('.reply:visible').count(), 0)
})

test('after the last slip, « La suite » says that it rests for a second, and the ending is kept already', async (page) => {
  await start(page, LIBRARY)
  await press(page, INES)
  await say(page, /À la piscine/)
  await again(page)
  await excuse(page, /Au supermarché/).click()
  const next = button(page, 'La suite')
  assert.equal(await next.getAttribute('aria-disabled'), 'true')
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('jai-plus-de-batterie')).endings.surprise), ['arnaque'])
  await wait(page, 1.2)
  assert.equal(await next.getAttribute('aria-disabled'), 'false')
  await press(page, 'La suite')
  assert.equal(await ending(page), 'Trop tôt')
})

test('the face of Inès says what her words say: pleased when she accepts, doubting when she refuses', async (page) => {
  await start(page, LIBRARY)
  await press(page, INES)
  const face = (where) => page.locator(`${where} .face:visible .features`).last().innerHTML()
  const flat = await face('.log .ines')
  const calm = await face('.trust')
  await say(page, HELD[0])
  const pleased = await face('.log .accepts')
  assert.equal(await face('.trust'), calm)
  await say(page, /Une télé/)
  const doubting = await face('.log .refuses')
  assert.equal(await face('.trust'), doubting)
  assert.equal(new Set([flat, pleased, doubting]).size, 3)
  // The next one that holds, with the same face.
  await again(page)
  await say(page, HELD[1])
  assert.equal(await face('.log .accepts'), pleased)
})

test('on a small phone, the three excuses and their price show without a scroll', async (page) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await start(page, LIBRARY)
  await press(page, INES)
  const { y, height } = await page.locator('.prices').boundingBox()
  assert.ok(y + height <= 568, `the price ends at ${y + height}`)
})

test('screen readers: the question is a heading, trust is announced, the refusal is read in order', async (page) => {
  await start(page, LIBRARY)
  await press(page, INES)
  await page.getByRole('heading', { level: 2, name: 't\'es où ?' }).waitFor()
  await page.getByRole('status').filter({ hasText: 'Elle te croit.' }).waitFor()
  await say(page, /Au supermarché/)
  await page.getByRole('status').filter({ hasText: 'Elle doute' }).waitFor()
  const log = page.getByRole('log', { name: 'Messages d\'Inès' })
  assert.match((await log.innerText()).replace(/\s+/g, ' '), /tu me dis « je suis au supermarché depuis 19:15 »\. et moi j'ai ça : Zoé à Inès, 19:38.*Supermarché : une seule porte.*ça ne colle pas/)
  assert.equal(await page.locator('svg:not([aria-hidden="true"]):not(.sign)').count(), 0)
})

test('a hidden page stops the clock of this night too', async (page) => {
  await start(page, LIBRARY)
  await wait(page, 5)
  const before = await reserve(page)
  await setVisibility(page, 'hidden')
  await wait(page, 60)
  await setVisibility(page, 'visible')
  assert.ok(before - await reserve(page) <= 1)
})

test('the fourth night plays without a network after one visit', async (page) => {
  await page.goto(BASE_URL)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.context().setOffline(true)
  await page.goto(BASE_URL + LIBRARY)
  await button(page, 'Jouer').click()
  await wait(page, 5)
  await press(page, /plan du quartier/)
  assert.match(await text(page), /Passerelle/)
  await press(page, 'Écrire à Inès')
  for (const words of HELD) await say(page, words)
  await press(page, UP)
  assert.match(await ending(page), /^Surprise/)
})

runAll('surprise.cjs', tests)
