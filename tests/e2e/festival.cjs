// The night of the festival: three conversations, two accusations for all, testimonies.
const assert = require('node:assert/strict')
const {
  BASE_URL, wait, button, press, open, start, reserve, ending, text, travel, onEntry, runAll, ask, choice, accuseButton, sendButton, accuse,
  ZOE_THERE, SAME_LIE,
} = require('./lib/harness.cjs')
const { installMeasures } = require('./lib/measure.cjs')
const { checkFocus, tabTo, enter, checkContrast } = require('./lib/checks.cjs')

const tests = []
const test = (name, run) => tests.push({ name, run })

/** From the lock screen. The lie of Karim, then the one of the account. */
const proveCar = async (page) => {
  await press(page, /^Karim/)
  await press(page, /covoiturage/)
  await accuse(page, /trois rangées/, /quatre voyages/)
  await press(page, 'Retour')
}
const proveShuttle = async (page) => {
  await press(page, /^Info/)
  await press(page, /dos du billet/)
  await accuse(page, /Prochaine navette/, /un seul départ/)
  await press(page, 'Retour')
}
const leave = async (page, who, where) => {
  await press(page, who)
  await press(page, where)
}
/** Zoé is there: Karim lies about his car, the account about the ride, « les autos tamponneuses ». */
const LONG_WORD = '?nuit=festival-Z-VK-PF-0-121211'
const count = (page) => page.locator('.confront:not([hidden]) .left').innerText()

test('both lies found, by touch: home, each contradiction side by side, both absent told', async (page) => {
  await start(page, ZOE_THERE)
  assert.match(await page.title(), /^J'ai plus de batterie\s: Le festival$/)
  await wait(page, 21)
  await proveCar(page)
  await proveShuttle(page)
  await leave(page, /^Zoé/, /Aller aux tentes/)
  assert.equal(await ending(page), 'Rentré')
  assert.equal(await page.locator('.clash').count(), 2)
  const shown = await text(page)
  assert.match(shown, /trois rangées.*quatre voyages.*Prochaine navette.*un seul départ.*Karim était parti.*Info Festival » vendait du vent/)
  assert.doesNotMatch(shown, /échappé|Zoé n'était pas/)
  assert.match(shown, /Fins vues : 1 sur 5/)
})

test('both lies found with Tab, arrows and Enter, focus always visible', async (page) => {
  await page.addInitScript(installMeasures)
  await open(page, ZOE_THERE)
  await enter(page, 'Jouer')
  await wait(page, 21)
  for (const [who, source, phrase, fact] of [
    [/^Karim/, /covoiturage/, /trois rangées/, /quatre voyages/], [/^Info/, /dos du billet/, /Prochaine navette/, /un seul départ/],
  ]) {
    await enter(page, who)
    await checkFocus(page)
    await enter(page, source)
    await enter(page, /^Ça ne colle pas/)
    await checkFocus(page)
    await tabTo(page, choice(page, phrase).getByRole('radio'))
    await page.keyboard.press('Space')
    await tabTo(page, page.getByRole('radiogroup', { name: 'Ce que tu as trouvé' }).getByRole('radio').first())
    await page.keyboard.press('Space')
    for (let i = 0; i < 12 && !await choice(page, fact).getByRole('radio').isChecked(); i++) {
      await page.keyboard.press('ArrowDown')
      await checkFocus(page)
    }
    assert.ok(await choice(page, phrase).getByRole('radio').isChecked())
    await enter(page, /^Envoyer/)
    await accuseButton(page).waitFor()
    await checkFocus(page)
    await enter(page, 'Retour')
  }
  await enter(page, /^Zoé/)
  await enter(page, /Aller aux tentes/)
  assert.equal(await ending(page), 'Rentré')
  await checkFocus(page)
})

test('one lie found: home without knowing, one contradiction, nobody named', async (page) => {
  await start(page, ZOE_THERE)
  await wait(page, 21)
  await proveCar(page)
  await leave(page, /^Zoé/, /Aller aux tentes/)
  assert.equal(await ending(page), 'Rentré, sans savoir')
  assert.equal(await page.locator('.clash').count(), 1)
  const shown = await text(page)
  assert.match(shown, /Il en restait une autre/)
  assert.doesNotMatch(shown, /échappé|était parti|vendait du vent|n'était pas à vos tentes|Info Festival/)
})

for (const [name, who, where, told, untold] of [
  ['the car park', /^Karim/, /Aller au parking/, /Karim était parti/, /vendait du vent/],
  ['the shuttle', /^Info/, /Aller à la porte sud/, /Info Festival » vendait du vent/, /Karim était parti/],
]) test(`the wrong place, ${name}: only the one who was not there is named`, async (page) => {
  await start(page, ZOE_THERE)
  await wait(page, 21)
  await leave(page, who, where)
  assert.equal(await ending(page), 'Personne')
  assert.match(await text(page), told)
  assert.doesNotMatch(await text(page), untold)
  assert.equal(await page.locator('.clash').count(), 0)
})

test('the wrong place, the tents, after one lie found: the other one stays without a name', async (page) => {
  await start(page, SAME_LIE)
  await wait(page, 21)
  await press(page, /^Karim/)
  await press(page, /covoiturage/)
  await accuse(page, /deux sièges/, /quatre enfants/)
  await press(page, 'Retour')
  await leave(page, /^Zoé/, /Aller aux tentes/)
  assert.equal(await ending(page), 'Personne')
  assert.match(await text(page), /deux sièges.*quatre enfants.*Une autre phrase était fausse.*Zoé n'était pas à vos tentes/)
  assert.doesNotMatch(await text(page), /Karim était parti/)
})

test('two lies about the same thing: the end gives the fact once', async (page) => {
  await start(page, SAME_LIE)
  await wait(page, 21)
  await press(page, /^Zoé/)
  await ask(page, /voiture de Karim/)
  await press(page, 'Retour')
  await press(page, /^Karim/)
  await press(page, /covoiturage/)
  await accuse(page, /deux sièges/, /quatre enfants/)
  await press(page, 'Retour')
  await press(page, /^Zoé/)
  await accuse(page, /la caisse de karim/, /quatre enfants/)
  await press(page, 'Retour')
  await leave(page, /^Info/, /Aller à la porte sud/)
  assert.equal(await ending(page), 'Rentré')
  assert.equal(await page.locator('.clash').count(), 1)
  assert.equal(await page.locator('.clash .bubble').count(), 2)
  assert.equal((await text(page)).match(/quatre enfants/g).length, 1)
})

test('what the others say comes under the phrase once heard, and cannot be sent', async (page) => {
  await start(page, ZOE_THERE)
  await wait(page, 21)
  await press(page, /^Karim/)
  await press(page, /^Ça ne colle pas/)
  await choice(page, /trois rangées/).click()
  const others = page.locator('.confront:not([hidden]) .others')
  assert.equal(await others.count(), 0)
  await press(page, 'Retour')
  await press(page, 'Retour')
  await press(page, /^Zoé/)
  await ask(page, /voiture de Karim/)
  await press(page, 'Retour')
  await press(page, /^Karim/)
  await press(page, /^Ça ne colle pas/)
  const shown = (await others.innerText()).replace(/\s+/g, ' ')
  assert.match(shown, /^Ce que les autres en disent À lire\. Ça ne s'envoie pas\. Zoé la caisse de karim/)
  // Not a word on whether they agree.
  assert.doesNotMatch(shown, /accord|contre|pareil|même|confirme/i)
  assert.equal(await others.locator('input, button').count(), 0)
  const radio = choice(page, /trois rangées/).getByRole('radio')
  assert.equal(await radio.getAttribute('aria-describedby'), await others.getAttribute('id'))
  assert.doesNotMatch(await page.locator('.confront:not([hidden]) .preview').innerText(), /caisse/)
})

test('the accusations left are always told, and nothing is sent after the second', async (page) => {
  await start(page, ZOE_THERE)
  await wait(page, 21)
  await press(page, /^Karim/)
  assert.match(await accuseButton(page).innerText(), /Il te reste deux accusations/)
  await press(page, /covoiturage/)
  await press(page, /^Ça ne colle pas/)
  assert.equal(await count(page), 'Il te reste deux accusations.')
  await choice(page, /trois rangées/).click()
  await choice(page, /ni fumée/).click()
  await press(page, /^Envoyer/)
  await accuseButton(page).waitFor()
  // Already accused, and one is left for someone else.
  assert.match((await accuseButton(page).innerText()).replace(/\s+/g, ' '), /Karim ne répond plus aux accusations\. Il te reste une accusation\./)
  assert.equal(await accuseButton(page).getAttribute('aria-disabled'), 'true')
  await press(page, 'Retour')
  assert.match(await page.locator('.lock .goal').innerText(), /^Il te reste une accusation\.$/)
  await press(page, /^Zoé/)
  await press(page, /^Ça ne colle pas/)
  assert.equal(await count(page), 'Il te reste une accusation.')
  await choice(page, /nos tentes/).click()
  await choice(page, /quatre voyages/).click()
  await button(page, /^Envoyer/).dblclick()
  await accuseButton(page).waitFor()
  await wait(page, 1)
  const after = await reserve(page)
  await press(page, 'Retour')
  assert.match(await text(page), /Tu n'as plus d'accusation\. Ouvre une conversation pour partir\./)
  await press(page, /^Info/)
  assert.equal(await accuseButton(page).getAttribute('aria-disabled'), 'true')
  assert.match(await accuseButton(page).innerText(), /Tu n'as plus d'accusation\. Choisis qui rejoindre\./)
  await accuseButton(page).click({ force: true })
  await wait(page, 1)
  assert.equal(await sendButton(page).count(), 0)
  assert.ok(await reserve(page) >= after - 2)
  assert.equal(await button(page, /Aller à la porte sud/).getAttribute('aria-disabled'), 'false')
})

test('the page is built the same whoever is there', async (page) => {
  const build = () => page.evaluate(() => {
    const copy = document.querySelector('#app').cloneNode(true)
    for (const plan of copy.querySelectorAll('.plan')) plan.replaceChildren()
    const texts = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT)
    while (texts.nextNode()) texts.currentNode.data = texts.currentNode.data.trim() ? '…' : ''
    return copy.innerHTML
  })
  const builds = []
  await open(page)
  for (const night of ['Z-VK-NF-PZ.PK-121212', 'K-TZ-PF-0-212121', 'F-VZ-VK-PF-111111', 'F-PZ-NK-0-122112']) {
    await page.goto(`${process.env.BASE_URL}?nuit=festival-${night}`)
    await button(page, 'Jouer').click()
    await wait(page, 21)
    for (const [who, question, phrase] of [
      [/^Zoé/, /voiture de Karim/, /nos tentes/], [/^Karim/, /navette/, /Ma voiture/], [/^Info/, /au camping/, /Prochaine/],
    ]) {
      await press(page, who)
      await ask(page, question)
      await press(page, /^Ça ne colle pas/)
      await choice(page, phrase).click()
      await press(page, 'Retour')
      await press(page, 'Retour')
    }
    await press(page, /Ouvrir le plan/)
    await press(page, 'Retour')
    await page.waitForTimeout(250)
    builds.push(await build())
  }
  assert.ok(builds[0].length > 5000)
  for (const [i, other] of builds.entries()) assert.equal(other === builds[0], true, `night ${i} is built differently`)
})

test('the accusation sends back to the questions while a phrase is unheard, whoever is there', async (page) => {
  await open(page)
  for (const night of [ZOE_THERE, SAME_LIE]) {
    await page.goto(BASE_URL + night)
    await button(page, 'Jouer').click()
    await wait(page, 21)
    for (const [who, questions] of [
      // « Attends-moi » is still there at the end, and brings no phrase.
      [/^Zoé/, [/voiture de Karim/, /partie quand/]], [/^Karim/, [/elle roule encore/, /passes par où/]], [/^Info/, [/au camping/, /part d'où/]],
    ]) {
      await press(page, who)
      for (const question of [...questions, null]) {
        await press(page, /^Ça ne colle pas/)
        assert.equal(await page.locator('.confront:visible .ask-more').isVisible(), question !== null)
        await press(page, 'Retour')
        if (question) await ask(page, question)
      }
      await press(page, 'Retour')
    }
  }
})

test('the end puts phrase and fact side by side when they fit, and breaks no word', async (page) => {
  await start(page, LONG_WORD)
  await wait(page, 21)
  await proveCar(page)
  await press(page, /^Info/)
  await press(page, 'Retour')
  await press(page, /Ouvrir le plan/)
  await press(page, 'Retour')
  await press(page, /^Info/)
  await ask(page, /part d'où/)
  await accuse(page, /tamponneuses/, /admirent la vue/)
  await press(page, 'Retour')
  await leave(page, /^Zoé/, /Aller aux tentes/)
  assert.equal(await ending(page), 'Rentré')
  for (const width of [320, 360, 390, 412, 430, 600]) {
    await page.setViewportSize({ width, height: 915 })
    const { broken, columns, outside } = await page.locator('.clash').evaluateAll((pairs) => {
      const broken = []
      for (const pair of pairs) {
        const walker = document.createTreeWalker(pair, NodeFilter.SHOW_TEXT)
        while (walker.nextNode()) {
          for (const { index, 0: word } of walker.currentNode.data.matchAll(/[^\s-]+/g)) {
            const range = document.createRange()
            range.setStart(walker.currentNode, index)
            range.setEnd(walker.currentNode, index + word.length)
            if (new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size > 1) broken.push(word)
          }
        }
      }
      const [phrase, fact] = pairs[0].children
      return {
        broken,
        columns: phrase.getBoundingClientRect().right < fact.getBoundingClientRect().left ? 2 : 1,
        outside: pairs.some((pair) => [...pair.children].some((part) => part.getBoundingClientRect().right > pair.getBoundingClientRect().right + 1)),
      }
    })
    assert.deepEqual([width, broken, outside], [width, [], false])
    if (width >= 412) assert.equal(columns, 2, `${width} px`)
  }
})

test('320 x 640, after the last accusation: the message and the way out are in view', async (page) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await start(page, ZOE_THERE)
  await wait(page, 21)
  // Karim last: his card is in view without scrolling, the last conversation is not.
  await proveShuttle(page)
  await proveCar(page)
  await wait(page, 1)
  const hidden = await page.locator('.lock').evaluate((lock) => {
    const list = lock.querySelector('.scroller').getBoundingClientRect()
    return ['.goal', '.zoe', '.karim'].filter((name) => {
      const { top, bottom } = lock.querySelector(name).getBoundingClientRect()
      return top < list.top || bottom > list.bottom
    })
  })
  assert.deepEqual(hidden, [])
  const last = await button(page, /^Info/).evaluate((card) =>
    document.querySelector('.lock .scroller').getBoundingClientRect().bottom - card.getBoundingClientRect().top)
  assert.ok(last > 60, `only ${last} px of the last conversation`)
})

test('three conversations on a small phone: counts, arrow, last message and banner', async (page) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addInitScript(installMeasures)
  await start(page, ZOE_THERE)
  await wait(page, 21)
  const lock = page.locator('.lock')
  for (const who of [/^Zoé/, /^Karim/, /^Info/]) {
    assert.match(await button(page, who).innerText(), /2 nouveaux/)
    assert.equal(await button(page, who).locator('.message:not(:empty)').count(), 1)
  }
  await page.waitForTimeout(100)
  assert.equal(await lock.evaluate((element) => element.classList.contains('more')), true)
  await lock.locator('.scroller').evaluate((list) => { list.scrollTop = list.scrollHeight })
  await page.waitForTimeout(100)
  assert.equal(await lock.evaluate((element) => element.classList.contains('more')), false)
  await press(page, /^Zoé/)
  await press(page, 'Retour')
  assert.doesNotMatch(await button(page, /^Zoé/).innerText(), /nouveau/)
  assert.match(await button(page, /^Info/).innerText(), /2 nouveaux/)
  // Karim writes at 80.
  await press(page, /^Zoé/)
  while (!await button(page, /^Nouveau.*Karim/).isVisible()) await wait(page, 5)
  assert.deepEqual(await page.evaluate(() => measure.cutTexts()), [])
  await press(page, /^Nouveau.*Karim/)
  await press(page, 'Retour')
  assert.doesNotMatch(await button(page, /^Karim/).innerText(), /nouveau/)
})

test('320 px with text at 200 %: nothing is cut', async (page) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(installMeasures)
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%' }))
  const check = async (screen) => assert.deepEqual(await page.evaluate(() => measure.cutTexts()), [], screen)
  await open(page, ZOE_THERE)
  await check('entry')
  await press(page, 'Jouer')
  await wait(page, 55)
  await check('lock')
  await press(page, /Ouvrir le plan/)
  await check('map')
  await press(page, 'Retour')
  await press(page, /^Zoé/)
  await ask(page, /voiture de Karim/)
  await check('Zoé')
  await press(page, 'Retour')
  await press(page, /^Karim/)
  await press(page, /covoiturage/)
  await press(page, /^Ça ne colle pas/)
  await choice(page, /trois rangées/).click()
  await check('accusation, with a testimony')
  await press(page, 'Retour')
  await press(page, 'Retour')
  await press(page, /Mode Éco/)
  await check('Éco')
  const lines = await page.locator('.lock .notice .note:visible').evaluateAll((notes) => notes.map((note) => {
    const word = document.createRange()
    word.setStart(note.firstChild, 0)
    word.setEnd(note.firstChild, 'Indisponible'.length)
    return word.getClientRects().length
  }))
  assert.deepEqual(lines, [1], 'the word is broken')
  await leave(page, /^Karim/, /Aller au parking/)
  await check('end')
})

for (const eco of [false, true]) test(`contrast: 4.5, and 7 in high contrast, ${eco ? 'in Éco' : 'usual mode'}`, async (page) => {
  await page.addInitScript(installMeasures)
  await open(page, ZOE_THERE)
  const check = (screen) => checkContrast(page, screen, eco)
  if (!eco) assert.match(await check('entry'), /Nuit 1.*Nuit 2.*Le festival.*Fins vues/)
  await press(page, 'Jouer')
  await wait(page, 55)
  await press(page, /Ouvrir le plan/)
  if (eco) {
    await press(page, 'Retour')
    await press(page, /Mode Éco/)
    await press(page, /Revoir le plan/)
  }
  assert.match(await check('map'), eco ? /Arrêt de la navette/ : /Parking nord.*Allée des Pins.*Toi.*Scène.*Porte sud.*Manège.*Ce soir/)
  await press(page, 'Retour')
  assert.match(await check('lock'), /Zoé.*Karim.*Info Festival.*Météo/)
  await press(page, /^Zoé/)
  await ask(page, /voiture de Karim/)
  assert.match(await check('Zoé'), /la caisse de karim/)
  await press(page, 'Retour')
  await press(page, /^Karim/)
  await press(page, /covoiturage/)
  await press(page, /^Ça ne colle pas/)
  await choice(page, /trois rangées/).click()
  assert.match(await check('accusation'), /Ce que les autres en disent.*la caisse de karim.*Il te reste deux accusations/)
  if (eco) return
  await choice(page, /quatre voyages/).click()
  await press(page, /^Envoyer/)
  await press(page, 'Retour')
  await leave(page, /^Karim/, /Aller au parking/)
  assert.match(await check('end'), /Karim était parti/)
})

test('Back goes from an accusation to its conversation, the lock screen, then the entry', async (page) => {
  await start(page, ZOE_THERE)
  await wait(page, 21)
  await press(page, /^Info/)
  await press(page, /^Ça ne colle pas/)
  await travel(page, 'goBack')
  await accuseButton(page).waitFor()
  await travel(page, 'goBack')
  await button(page, /^Karim/).waitFor()
  await travel(page, 'goBack')
  await onEntry(page)
  assert.equal(await page.title(), 'J\'ai plus de batterie')
})

runAll('festival.cjs', tests)
