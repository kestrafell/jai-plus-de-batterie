// The night at the flat: three hours, one send for all, and a notebook to put them in order.
const assert = require('node:assert/strict')
const {
  BASE_URL, settle, wait, button, press, open, start, reserve, ending, text, travel, onEntry, runAll, ask, choice, accuseButton, sendButton, accuse,
} = require('./lib/harness.cjs')
const { installMeasures } = require('./lib/measure.cjs')
const { checkFocus, tabTo, enter, checkContrast } = require('./lib/checks.cjs')

const tests = []
const test = (name, run) => tests.push({ name, run })

/** Jeanne's phone is an hour ahead. The real order: the bike 20:50, the neighbour 22:10, the laundrette 22:20. */
const JEANNE_AHEAD = '?nuit=coloc-2210-2150-2220-J-avance-0'
/** The same, with a strange clock in each photo. */
const ODD = '?nuit=coloc-2210-2150-2220-J-avance-OM.OJ.OI'

/** Idriss says 23:40: an hour later is after midnight. */
const MIDNIGHT = '?nuit=coloc-2310-2320-2340-M-avance-0'
/** Each phone, both ways, and each place for the key. */
const NEUTRAL = ['2300-2320-2330-M-avance-0', '2200-2220-2230-M-retard-0', '2150-2210-2220-J-avance-OM.OJ.OI', '2220-2200-2230-J-retard-0', '2040-2030-2100-I-avance-0', '2220-2230-2200-I-retard-0']

const EARLIER = 0
const LATER = 2
/** The choices of one person in the notebook. */
const shift = (page, who, i) => page.locator(`.hour.${who} .choice`).nth(i)
const order = (page) => page.locator('.notebook .order li').evaluateAll((items) => items.map((item) => item.innerText.replace(/\s+/g, ' ').trim()))
const openNotebook = (page) => press(page, 'Ouvrir le carnet')
/** From the lock screen: the poster of the concert dates the phone of Jeanne. */
const proveJeanne = async (page) => {
  await press(page, /^Jeanne/)
  await press(page, /photo de la cour/)
  await accuse(page, /sacoche du vélo/, /Affiche du concert/)
  await press(page, 'Retour')
}
const leave = async (page, who, where) => {
  await press(page, who)
  await press(page, where)
}
const TO_LAUNDRETTE = [/^Idriss/, /Aller à la laverie/]
const TO_NEIGHBOUR = [/^Malo/, /Sonner chez la voisine/]
const TO_BIKE = [/^Jeanne/, /Fouiller la sacoche/]

test('the phone found, the hours put in order, by touch: home, and the evening told', async (page) => {
  await start(page, JEANNE_AHEAD)
  assert.match(await page.title(), /^J'ai plus de batterie\s: La coloc$/)
  await wait(page, 21)
  await proveJeanne(page)
  await openNotebook(page)
  assert.deepEqual(await order(page), ['21:50 La sacoche du vélo', '22:10 Chez la voisine', '22:20 La laverie'])
  await shift(page, 'jeanne', EARLIER).tap()
  assert.deepEqual(await order(page), ['20:50 La sacoche du vélo', '22:10 Chez la voisine', '22:20 La laverie'])
  await press(page, 'Retour')
  await leave(page, ...TO_LAUNDRETTE)
  assert.equal(await ending(page), 'Rentré')
  const shown = await text(page)
  assert.match(shown, /Ce qui ne collait pas.*À 21:50.*Affiche du concert.*Le téléphone de Jeanne avait une heure d'avance/)
  assert.match(shown, /20:50 dans la sacoche et non 21:50 22:10 chez la voisine 22:20 à la laverie/)
  assert.match(shown, /Quand il affichait 21:50, il n'était que 20:50/)
  assert.match(shown, /Fins vues : 1 sur 5/)
})

test('the same with Tab, arrows and Enter, focus always visible', async (page) => {
  await page.addInitScript(installMeasures)
  await open(page, JEANNE_AHEAD)
  await enter(page, 'Jouer')
  await wait(page, 21)
  await enter(page, /^Jeanne/)
  await enter(page, /photo de la cour/)
  await enter(page, 'Carnet')
  await checkFocus(page)
  await tabTo(page, shift(page, 'jeanne', 1).getByRole('radio'))
  await page.keyboard.press('ArrowLeft')
  await checkFocus(page)
  assert.equal((await order(page))[0], '20:50 La sacoche du vélo')
  await enter(page, 'Retour')
  // Back on the button that led there.
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Carnet')
  await checkFocus(page)
  await enter(page, /^Ça ne colle pas/)
  await tabTo(page, choice(page, /sacoche du vélo/).getByRole('radio'))
  await page.keyboard.press('Space')
  await tabTo(page, page.getByRole('radiogroup', { name: 'Ce que tu as trouvé' }).getByRole('radio').first())
  await page.keyboard.press('Space')
  for (let i = 0; i < 12 && !await choice(page, /Affiche du concert/).getByRole('radio').isChecked(); i++) await page.keyboard.press('ArrowDown')
  await enter(page, /^Envoyer/)
  await accuseButton(page).waitFor()
  await enter(page, 'Retour')
  await enter(page, TO_LAUNDRETTE[0])
  await enter(page, TO_LAUNDRETTE[1])
  assert.equal(await ending(page), 'Rentré')
  await checkFocus(page)
})

test('the right phone, the wrong direction: the end shows the mistake all the same', async (page) => {
  await start(page, JEANNE_AHEAD)
  await wait(page, 21)
  await proveJeanne(page)
  await openNotebook(page)
  await shift(page, 'jeanne', LATER).click()
  assert.equal((await order(page))[2], '22:50 La sacoche du vélo')
  await press(page, 'Retour')
  await leave(page, ...TO_BIKE)
  assert.equal(await ending(page), 'Pas de clé')
  assert.match(await text(page), /Ce qui ne collait pas.*Affiche du concert.*Le téléphone de Jeanne avait une heure d'avance.*20:50.*22:10.*22:20.*enfin à la laverie à 22:20/)
})

test('a wrong send: warned before, nothing told after, home by luck without a name', async (page) => {
  await start(page, JEANNE_AHEAD)
  await wait(page, 21)
  await press(page, /horaires du tram/)
  await press(page, 'Retour')
  await press(page, /^Malo/)
  assert.match(await accuseButton(page).innerText(), /Tu n'as droit qu'à un seul envoi/)
  await press(page, /^Ça ne colle pas/)
  assert.match(await page.locator('.confront:visible .once').innerText(), /Tu n'as droit qu'à un seul envoi, pour toute la nuit\./)
  assert.match(await page.locator('.confront:visible .preview').innerText(), /le fait qui ne va pas avec/)
  await press(page, 'Retour')
  await accuse(page, /voisine d'en face/, /Tram de ta rue/)
  await press(page, 'Retour')
  await press(page, /^Jeanne/)
  assert.equal(await accuseButton(page).getAttribute('aria-disabled'), 'true')
  await accuseButton(page).click({ force: true })
  await settle(page)
  assert.equal(await sendButton(page).count(), 0)
  await press(page, 'Retour')
  await leave(page, ...TO_LAUNDRETTE)
  assert.equal(await ending(page), 'Rentré, sans savoir')
  assert.doesNotMatch(await text(page), /Ce qui ne collait pas|téléphone de|20:50/)
  assert.equal(await page.locator('.strip').count(), 0)
  assert.doesNotMatch(await text(page), /rien envoyé/)
})

for (const [name, to, words] of [['the neighbour', TO_NEIGHBOUR, /voisine/], ['the bike', TO_BIKE, /banane/]]) {
  test(`the wrong place, ${name}: no key, and nothing about the phones`, async (page) => {
    await start(page, JEANNE_AHEAD)
    await wait(page, 21)
    await leave(page, ...to)
    assert.equal(await ending(page), 'Pas de clé')
    assert.match(await text(page), words)
    assert.doesNotMatch(await text(page), /Ce qui ne collait pas|avait une heure|20:50/)
  })
}

test('home by luck without a send: the end says what one was for', async (page) => {
  await start(page, JEANNE_AHEAD)
  await wait(page, 21)
  await leave(page, ...TO_LAUNDRETTE)
  assert.equal(await ending(page), 'Rentré, sans savoir')
  assert.match(await text(page), /Tu n'as rien envoyé\. Un envoi t'aurait dit si tu avais raison\./)
})

test('the wrong place, the laundrette', async (page) => {
  // Malo is an hour behind: he hid it last.
  await start(page, '?nuit=coloc-2150-2210-2220-M-retard-0')
  await wait(page, 21)
  await leave(page, ...TO_LAUNDRETTE)
  assert.equal(await ending(page), 'Pas de clé')
  assert.match(await text(page), /chaussette/)
})

test('the notebook: free, says what it does not have, keeps the choices, and says nothing more whatever they are', async (page) => {
  await start(page, JEANNE_AHEAD)
  await openNotebook(page)
  const notebook = page.locator('.notebook')
  const about = /Le carnet range\. Il ne sait pas si c'est juste\./g
  assert.match(await notebook.innerText(), /n'a pas encore donné d'heure/)
  // The hours come right under the rule, not a screen lower.
  const rule = await notebook.locator('.notebook-rule').boundingBox()
  assert.ok(rule.height < 80, `the rule takes ${rule.height}`)
  assert.ok(await page.getByRole('img', { name: /^Réserve/ }).isVisible())
  // The time goes on, and the others write.
  await wait(page, 21)
  assert.doesNotMatch(await notebook.innerText(), /pas encore donné/)
  assert.equal((await order(page)).length, 3)
  const before = await reserve(page)
  const words = async () => (await notebook.innerText()).replace(/\d\d:\d\d/g, '').split(/\s+/).sort().join(' ')
  const usual = await words()
  // Two wrong phones, or three: allowed, without a word.
  for (const who of ['malo', 'jeanne', 'idriss']) {
    await shift(page, who, LATER).click()
    assert.equal(await words(), usual)
  }
  assert.equal(usual.match(/range/g).length, 1)
  assert.equal((await notebook.innerText()).match(about).length, 1)
  assert.equal(await reserve(page), before)
  assert.equal(await notebook.locator('.dock [role="status"]').count(), 1)
  assert.equal(await page.getByRole('group', { name: /La laverie Idriss dit 22:20/ }).getByRole('radio').count(), 3)
  // From everywhere, the same one, and back where it was opened.
  await press(page, 'Retour')
  await press(page, /^Malo/)
  await press(page, 'Carnet')
  assert.ok(await shift(page, 'malo', LATER).getByRole('radio').isChecked())
  await shift(page, 'malo', EARLIER).click()
  await press(page, 'Retour')
  await press(page, /^Ça ne colle pas/)
  await choice(page, /voisine d'en face/).click()
  await press(page, 'Carnet')
  assert.equal((await order(page))[0], '21:10 Chez la voisine')
  await travel(page, 'goBack')
  assert.ok(await choice(page, /voisine d'en face/).getByRole('radio').isChecked())
  await travel(page, 'goBack')
  await accuseButton(page).waitFor()
  await travel(page, 'goBack')
  await button(page, 'Ouvrir le carnet').waitFor()
  await travel(page, 'goBack')
  await onEntry(page)
  // Another night, another notebook.
  await press(page, 'Jouer')
  await wait(page, 21)
  await openNotebook(page)
  assert.deepEqual(await page.locator('.hour :checked').evaluateAll((radios) => radios.map(({ value }) => value)), ['0', '0', '0'])
})

for (const [width, height] of [[320, 568], [375, 553]]) test(`${width} x ${height}: an arrow tells that hours are hidden below in the notebook, clear of the rings`, async (page) => {
  await page.setViewportSize({ width, height })
  await start(page, JEANNE_AHEAD)
  await wait(page, 21)
  await openNotebook(page)
  await page.waitForTimeout(100)
  const look = () => page.locator('.notebook').evaluate((notebook) => {
    const dock = notebook.querySelector('.dock')
    const { content, width } = getComputedStyle(dock, '::before')
    const middle = dock.getBoundingClientRect().left + dock.clientWidth / 2
    const last = [...notebook.querySelectorAll('.choice')].at(-1).getBoundingClientRect()
    return {
      arrow: content !== 'none' && parseFloat(width) > 20,
      hidden: last.bottom > notebook.querySelector('.scroller').getBoundingClientRect().bottom,
      gaps: [...notebook.querySelectorAll('.rings')].map((rings) => rings.getBoundingClientRect())
        .map(({ left, right }) => Math.max(left - middle, middle - right) - parseFloat(width) / 2),
    }
  })
  const before = await look()
  assert.deepEqual([before.arrow, before.hidden, before.gaps.length], [true, true, 2])
  for (const gap of before.gaps) assert.ok(gap > 8, `the arrow is ${gap} px from the rings`)
  await page.locator('.notebook .scroller').evaluate((list) => { list.scrollTop = list.scrollHeight })
  await page.waitForTimeout(100)
  const after = await look()
  assert.deepEqual([after.arrow, after.hidden], [false, false])
})

test('after midnight stays last, and never reads 24', async (page) => {
  await start(page, MIDNIGHT)
  await wait(page, 21)
  await openNotebook(page)
  await shift(page, 'idriss', LATER).click()
  const hours = (await order(page)).map((line) => line.slice(0, 5))
  assert.match(hours[2], /^00:/)
  assert.deepEqual(hours.slice(0, 2), [...hours.slice(0, 2)].sort())
  assert.match((await order(page))[2], /La laverie/)
})

test('nights 1 and 2 have no notebook', async (page) => {
  await open(page)
  for (const night of ['B-L1-L3-I2-121212', 'festival-Z-VK-NF-PZ.PK-121212']) {
    await page.goto(`${BASE_URL}?nuit=${night}`)
    await button(page, 'Jouer').click()
    await wait(page, 21)
    assert.equal(await page.locator('.notebook, .to-notebook').count(), 0)
    assert.equal(await button(page, /carnet/i).count(), 0)
  }
})

test('the page is built the same whoever is wrong, whichever way, wherever the key is', async (page) => {
  const build = () => page.evaluate(() => {
    const copy = document.querySelector('#app').cloneNode(true)
    const texts = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT)
    while (texts.nextNode()) texts.currentNode.data = texts.currentNode.data.trim() ? '…' : ''
    return copy.innerHTML
  })
  const builds = []
  await open(page)
  for (const night of NEUTRAL) {
    await page.goto(`${BASE_URL}?nuit=coloc-${night}`)
    await button(page, 'Jouer').click()
    await wait(page, 21)
    for (const [who, phrase] of [[/^Malo/, /voisine d'en face/], [/^Jeanne/, /sacoche du vélo/], [/^Idriss/, /laverie/]]) {
      await press(page, who)
      await press(page, /^Ça ne colle pas/)
      await choice(page, phrase).click()
      await press(page, 'Retour')
      await press(page, 'Retour')
    }
    await press(page, /horaires du tram/)
    await press(page, 'Retour')
    await openNotebook(page)
    await press(page, 'Retour')
    await page.waitForTimeout(250)
    // « 1 h 25 » is centred on the timetable.
    builds.push((await build()).replace(/ x="\d+(\.\d+)?"/g, ''))
  }
  assert.ok(builds[0].length > 5000)
  for (const [i, other] of builds.entries()) assert.equal(other === builds[0], true, `night ${i} is built differently`)
})

test('320 px, then text at 200 %: nothing is cut on any screen', async (page) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(installMeasures)
  const check = async (screen) => {
    for (const size of ['', '200%']) {
      await page.evaluate((value) => { document.documentElement.style.fontSize = value }, size)
      assert.deepEqual(await page.evaluate(() => measure.cutTexts()), [], `${screen} ${size}`)
      // The top of a screen: its three parts never lie on each other.
      const over = await page.locator('.top:visible').evaluateAll((tops) => tops.flatMap((top) => {
        const boxes = [...top.children].map((part) => {
          const range = document.createRange()
          range.selectNodeContents(part)
          return range.getBoundingClientRect()
        })
        return boxes.flatMap((one, i) => boxes.slice(i + 1).filter((other) =>
          one.left < other.right && other.left < one.right && one.top < other.bottom && other.top < one.bottom)).map(() => top.textContent)
      }))
      assert.deepEqual(over, [], `${screen} ${size}`)
    }
  }
  await open(page, ODD)
  await check('entry')
  await press(page, 'Jouer')
  await wait(page, 21)
  await check('lock')
  await press(page, /horaires du tram/)
  await check('timetable')
  await press(page, 'Retour')
  await openNotebook(page)
  await check('notebook')
  await press(page, 'Retour')
  await press(page, /^Jeanne/)
  await press(page, /photo de la cour/)
  await check('Jeanne')
  await press(page, /^Ça ne colle pas/)
  await choice(page, /sacoche du vélo/).click()
  await choice(page, /Affiche du concert/).click()
  await check('send')
  // With large text, the first press shows the choice again.
  while (await button(page, /^Relire/).count()) await press(page, /^Relire/)
  await press(page, /^Envoyer/)
  await accuseButton(page).waitFor()
  await press(page, 'Retour')
  await press(page, /Mode Éco/)
  await openNotebook(page)
  await check('notebook, Éco')
  await press(page, 'Retour')
  await leave(page, ...TO_LAUNDRETTE)
  assert.equal(await page.locator('.strip li').count(), 3)
  await check('end')
})

for (const eco of [false, true]) test(`contrast: 4.5, and 7 in high contrast, ${eco ? 'in Éco' : 'usual mode'}`, async (page) => {
  await page.addInitScript(installMeasures)
  await open(page, ODD)
  const check = (screen) => checkContrast(page, screen, eco)
  if (!eco) assert.match(await check('entry'), /Nuit 1.*Nuit 2.*Termine la nuit 1.*Nuit 3.*La coloc/)
  await press(page, 'Jouer')
  await openNotebook(page)
  if (!eco) assert.match(await check('notebook, before the hours'), /pas encore donné d'heure/)
  await press(page, 'Retour')
  await wait(page, 21)
  if (eco) await press(page, /Mode Éco/)
  else {
    await press(page, /horaires du tram/)
    assert.match(await check('timetable'), /Premier.*Dernier/)
    await press(page, 'Retour')
  }
  assert.match(await check('lock'), /Malo.*Jeanne.*Idriss.*Ouvrir le carnet/)
  await openNotebook(page)
  assert.match(await check('notebook'), /Le carnet range.*une heure plus tôt.*telle quelle.*Ton ordre/)
  await press(page, 'Retour')
  await press(page, /^Jeanne/)
  if (eco) return
  await press(page, /photo de la cour/)
  await press(page, /^Ça ne colle pas/)
  assert.match(await check('send'), /ne va pas avec/)
  await press(page, 'Retour')
  await accuse(page, /sacoche du vélo/, /Affiche du concert/)
  await press(page, 'Retour')
  await leave(page, ...TO_LAUNDRETTE)
  assert.match(await check('end'), /et non 21:50/)
})

test('no word of the other nights on its screens', async (page) => {
  await start(page, ODD)
  const shown = []
  const see = async () => shown.push(await page.evaluate(() => [document.body.innerText,
    ...[...document.querySelectorAll('[aria-label]')].map((element) => element.getAttribute('aria-label'))].join(' ')))
  await wait(page, 21)
  await see()
  await openNotebook(page)
  await see()
  await press(page, 'Retour')
  for (const [who] of [TO_NEIGHBOUR, TO_BIKE, TO_LAUNDRETTE]) {
    await press(page, who)
    await see()
    await press(page, /^Ça ne colle pas/)
    await see()
    await press(page, 'Retour')
    await press(page, 'Retour')
  }
  await proveJeanne(page)
  await see()
  await leave(page, ...TO_BIKE)
  await see()
  for (const words of shown) assert.doesNotMatch(words, /accus|ment(i|ait|eur|euse|songe|ent?)\b|contredi|preuve|coupable/i)
})

test('plays without a network after one visit', async (page) => {
  await page.goto(BASE_URL)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.context().setOffline(true)
  await page.goto(BASE_URL + JEANNE_AHEAD)
  await button(page, 'Jouer').click()
  await wait(page, 21)
  await openNotebook(page)
  assert.equal((await order(page)).length, 3)
  await press(page, 'Retour')
  await proveJeanne(page)
  await leave(page, ...TO_LAUNDRETTE)
  assert.equal(await page.locator('.strip svg').count(), 3)
})

runAll('coloc.cjs', tests)
