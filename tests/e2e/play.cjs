// Plays the built game in a phone-sized browser, with a simulated clock.
const assert = require('node:assert/strict')
const {
  BASE_URL, settle, wait, button, press, open, start, reserve, ending, text, focused, onEntry, onLock, travel, setVisibility, runAll,
  ask, choice, accuseButton, sendButton, accuse, prove, buyAll, LEO_LIES, INES_LIES, ZOE_THERE,
} = require('./lib/harness.cjs')

const tests = []
const test = (name, run) => tests.push({ name, run })

test('entry page says what it is and gives the rule', async (page) => {
  await open(page)
  const shown = await text(page)
  assert.match(shown, /Un jeu\. Moins de 8 minutes\./)
  assert.deepEqual((await page.getByRole('listitem').allInnerTexts()).map((words) => words.replace(/\s/g, ' ').trim()), [
    'Deux personnes te disent où aller. L\'une ment.',
    'Parmi les phrases que tu peux leur renvoyer, une seule est fausse : trouve-la, et trouve le fait qui la contredit.',
    'Attention, chacun a aussi un détail bizarre, mais vrai.',
    'Tu ne peux les accuser qu\'une fois chacun.',
  ])
  assert.match(shown, /Il est 23:47, la fête est finie\. Ton téléphone est à 1 %\./)
  assert.match(shown, /Ouvre les conversations, questionne, vérifie, puis choisis qui rejoindre avant que la barre soit vide\./)
  // The title of the night is on its cover only.
  assert.equal(shown.match(/dernier bus/g).length, 2)
  assert.equal(await ending(page), 'J\'ai plus de batterie')
})

test('the licences are one tap away, and Back returns to the entry', async (page) => {
  await open(page)
  await page.getByRole('link', { name: 'Licences' }).click()
  await page.waitForURL(/licences\.txt$/)
  assert.match(await text(page), /GPL-3\.0-or-later.*Patrick Hand, la police de ce jeu/)
  assert.equal(await page.evaluate(() => document.characterSet), 'UTF-8')
  await travel(page, 'goBack')
  await onEntry(page)
  await button(page, 'Jouer').click()
  await onLock(page)
})

test('« À propos » shows the logos of Kestrafell without asking the network, and closes', async (page) => {
  await open(page)
  await button(page, 'À propos').click()
  const panel = page.getByRole('dialog', { name: 'À propos' })
  await panel.getByRole('img', { name: 'Kestrafell, jeux libres, open games' }).waitFor()
  const logos = await panel.locator('img').evaluateAll((images) => images.map((image) => [image.src.slice(0, 5), image.naturalWidth > 0]))
  assert.deepEqual(logos, [['data:', true], ['data:', true]])
  assert.ok(await page.evaluate(() => document.querySelector('.about').scrollWidth <= innerWidth))
  await page.keyboard.press('Escape')
  await panel.waitFor({ state: 'hidden' })
  // Sooner, the next tap would be the second one of a double tap: « Fermer » may stand where « À propos » was.
  await settle(page)
  await press(page, 'À propos')
  await panel.getByRole('button', { name: 'Fermer' }).click()
  await panel.waitFor({ state: 'hidden' })
  await button(page, 'Jouer').click()
  await onLock(page)
})

for (const eco of [false, true]) test(`below the price, the departure says what will happen${eco ? ', in Éco too' : ''}`, async (page) => {
  await start(page, LEO_LIES)
  await wait(page, 16)
  await buyAll(page)
  // Éco drains so slowly that the night would end first.
  while (await reserve(page) > 17) await wait(page, 5)
  if (eco) await press(page, /Mode Éco/)
  await press(page, /^Inès/)
  const leave = button(page, /Aller à l'arrêt/)
  const warning = leave.getByText("Ton téléphone s'éteindra en route.")
  const size = (await leave.boundingBox()).height
  // At exactly 15 left, there is just enough.
  while (await reserve(page) > 15) {
    assert.equal(await warning.count(), 0)
    await wait(page, 1)
  }
  while (await reserve(page) >= 15) await wait(page, 1)
  assert.ok(await warning.isVisible())
  assert.ok(await leave.isEnabled())
  assert.equal((await leave.boundingBox()).height, size, 'the button grew under the finger')
  await leave.click()
  assert.equal(await ending(page), 'Vu')
  assert.match(await text(page), /Tu marches vers l'arrêt.*Ton écran s'éteint en route\. Sans preuve, tu n'oses pas continuer\. Vu\./)
})

test('a night that ends without a walk does not speak of one, nor of who lied', async (page) => {
  await start(page, LEO_LIES)
  await wait(page, 452)
  assert.equal(await ending(page), 'Vu')
  assert.doesNotMatch(await text(page), /en route|mentait|ne collait pas/)
})

test('a phrase and the fact that contradicts it lead home, by touch', async (page) => {
  await start(page, LEO_LIES)
  await wait(page, 16)
  await button(page, /Ouvrir la carte/).tap()
  await settle(page)
  await button(page, 'Retour').tap()
  await settle(page)
  await button(page, /^Léo/).tap()
  await settle(page)
  await page.locator('summary:visible').tap()
  await settle(page)
  await button(page, /T'es où exactement/).tap()
  await settle(page)
  await accuseButton(page).tap()
  assert.match(await text(page), /Tu n'as droit qu'à une accusation avec Léo\. Samedi 19 décembre 2026\./)
  const send = sendButton(page)
  assert.match(await send.innerText(), /Choisis une phrase et un fait\./)
  await choice(page, /au niveau -1/).tap()
  assert.match(await send.innerText(), /Choisis un fait\./)
  assert.ok(await send.isDisabled())
  await choice(page, /deux niveaux/).tap()
  assert.ok(await send.isEnabled())
  const preview = (await page.getByRole('group', { name: 'Ce que tu vas envoyer' }).innerText()).replace(/\s+/g, ' ')
  assert.match(preview, /^Phrase Je suis au niveau -1, près du poteau\. Fait Parking : deux niveaux sous la rue\..*pas l'autre\.$/)
  await settle(page)
  const before = await reserve(page)
  await send.tap()
  await settle(page)
  const log = page.getByRole('log', { name: 'Messages de Léo' })
  await log.getByText('Une accusation par soirée').waitFor()
  assert.ok(before - await reserve(page) >= 12 && before - await reserve(page) <= 13)
  // The answer is in view, whole, with its closing line.
  for (const words of ['Les travaux, les travaux', 'Une accusation par soirée']) {
    assert.ok(await log.locator('.line').filter({ hasText: words }).evaluate((line) => {
      const [box, around] = [line, line.parentElement].map((element) => element.getBoundingClientRect())
      return box.top >= around.top && box.bottom <= around.bottom + 1
    }), words)
  }
  // Nothing says that it was the proof.
  assert.doesNotMatch(await text(page), /preuve/i)
  await button(page, 'Retour').tap()
  await settle(page)
  await button(page, /^Inès/).tap()
  await settle(page)
  await button(page, /Aller à l'arrêt/).tap()
  assert.equal(await ending(page), 'Rentré')
  const shown = await text(page)
  assert.match(shown, /Ce qui ne collait pas Léo Je suis au niveau -1, près du poteau\. Ce que tu as trouvé Parking : deux niveaux/)
  assert.match(shown, /« Léo » mentait/)
})

test('a wrong accusation costs the same, closes that person only, and proves nothing', async (page) => {
  await start(page, LEO_LIES)
  await wait(page, 16)
  await press(page, /Ouvrir la carte/)
  await press(page, 'Retour')
  await press(page, /^Léo/)
  await ask(page, /T'es où exactement/)
  await accuse(page, /au niveau -1/, /3,9 étoiles/)
  assert.match(await text(page), /Je vois pas le rapport entre les deux\. Léo Une accusation par soirée/)
  // The reason is on the button, which can still be reached and does nothing.
  const closed = accuseButton(page)
  assert.ok(await closed.isDisabled())
  assert.ok(await closed.getByText('Léo ne répond plus aux accusations').isVisible())
  await closed.focus()
  await page.keyboard.press('Enter')
  assert.equal(await page.getByRole('heading', { level: 1 }).textContent(), 'Léo')
  // The accusation left in the history cannot be sent again either.
  await settle(page)
  const before = await reserve(page)
  await travel(page, 'goForward')
  assert.ok(await sendButton(page).getByText('Léo ne répond plus aux accusations').isVisible())
  await sendButton(page).click({ force: true })
  assert.equal(await reserve(page), before)
  await travel(page, 'goBack')
  // Léo still answers and waits.
  await ask(page, /descendu quand/)
  assert.match(await text(page), /J'étais à la salle jusqu'à 23:10/)
  await press(page, 'Retour')
  await press(page, /^Inès/)
  assert.ok(await accuseButton(page).isEnabled())
  await press(page, /Aller à l'arrêt/)
  assert.equal(await ending(page), 'Rentré, sans savoir')
  assert.equal(await page.locator('h1 + p').textContent(), 'À moitié réussi\u00a0: bon choix, mais sans preuve.')
  assert.doesNotMatch(await text(page), /mentait|ne collait pas/)
})

test('a double tap on « Envoyer » pays once', async (page) => {
  await start(page, LEO_LIES)
  await wait(page, 16)
  await press(page, /Ouvrir la carte/)
  await press(page, 'Retour')
  await press(page, /^Léo/)
  await ask(page, /T'es où exactement/)
  await press(page, /^Ça ne colle pas/)
  await choice(page, /au niveau/).click()
  await choice(page, /Position relevée/).click()
  const before = await reserve(page)
  await sendButton(page).dblclick()
  await accuseButton(page).waitFor()
  assert.equal(await reserve(page), before - 12)
  assert.equal(await page.getByRole('log', { name: 'Messages de Léo' }).getByText('Une accusation par soirée').count(), 1)
})

for (const delay of [450, 600]) test(`a second tap ${delay} ms after sending does not leave for the parking`, async (page) => {
  await start(page, LEO_LIES)
  await wait(page, 16)
  await press(page, /Ouvrir la carte/)
  await press(page, 'Retour')
  await press(page, /^Léo/)
  await ask(page, /T'es où exactement/)
  await press(page, /^Ça ne colle pas/)
  await choice(page, /au niveau/).click()
  await choice(page, /deux niveaux/).click()
  const { x, y, width, height } = await sendButton(page).boundingBox()
  const tap = () => page.mouse.click(x + width / 2, y + height / 2)
  await tap()
  await accuseButton(page).waitFor()
  const leave = button(page, /Aller au parking/)
  const place = await leave.boundingBox()
  assert.equal(await leave.getAttribute('aria-disabled'), 'true')
  assert.ok(place.y < y + height / 2 && place.y + place.height > y + height / 2, 'the departure is no longer under the finger')
  await page.clock.runFor(delay)
  await tap()
  assert.equal(await ending(page), 'Léo')
  await page.clock.runFor(1000)
  assert.deepEqual(await leave.boundingBox(), place)
  assert.equal(await leave.getAttribute('aria-disabled'), 'false')
  await tap()
  assert.equal(await ending(page), 'Arnaqué')
})

test('the night that ends after a proof still says what did not fit', async (page) => {
  await start(page, LEO_LIES)
  await wait(page, 16)
  await prove(page, LEO_LIES)
  await wait(page, 440)
  assert.equal(await ending(page), 'Vu')
  assert.match(await text(page), /Ce qui ne collait pas Léo Je suis au niveau -1.*deux niveaux.*« Léo » mentait/)
})

test('the accusation says what to do when there is nothing to choose', async (page) => {
  await start(page, LEO_LIES)
  await press(page, /^Léo/)
  await press(page, /^Ça ne colle pas/)
  const shown = await text(page)
  assert.match(shown, /Ce que Léo t'a dit .*Pose-lui des questions\./)
  assert.match(shown, /Ce que tu as trouvé .*Vérifie quelque chose\./)
  assert.equal(await page.getByRole('radio').count(), 0)
  const before = await reserve(page)
  await sendButton(page).click({ force: true })
  assert.equal(await reserve(page), before)
  assert.equal(await page.getByRole('heading', { level: 1 }).textContent(), 'Ça ne colle pas')
})

test('the accusation sends back to the questions while a phrase is unheard, whoever lies', async (page) => {
  await open(page)
  for (const night of [LEO_LIES, INES_LIES]) {
    await page.goto(BASE_URL + night)
    await button(page, 'Jouer').click()
    // Until the phrase that comes by itself, from each.
    await wait(page, 120)
    for (const [who, source, questions] of [
      // The last question of each brings no phrase.
      [/^Léo/, /historique de Léo/, [/T'es où/, /descendu quand/, /deux minutes/]],
      [/^Inès/, /photo d'Inès/, [/parlé où/, /ton arrêt/, /mon numéro/]],
    ]) {
      await press(page, who)
      // Brings a first phrase.
      await press(page, source)
      for (let asked = 0; ; asked++) {
        await press(page, /^Ça ne colle pas/)
        const told = page.locator('.confront:visible .ask-more')
        assert.equal(await told.isVisible(), asked < 2)
        if (asked < 2) {
          assert.equal(await told.innerText(), 'Il te reste des questions à lui poser.')
          const last = await page.locator('.confront:visible .choices').first().locator('.choice').last().boundingBox()
          assert.ok((await told.boundingBox()).y >= last.y + last.height)
        }
        await press(page, 'Retour')
        if (asked === questions.length) break
        await ask(page, questions[asked])
      }
      await press(page, 'Retour')
    }
  }
})

test('« de », « que » and the like fit both names', async (page) => {
  await start(page, LEO_LIES)
  const wrong = []
  const look = async (where) => {
    const words = await page.evaluate(() => [document.body.textContent,
      ...[...document.querySelectorAll('[aria-label]')].map((element) => element.getAttribute('aria-label'))].join('\n'))
    wrong.push(...(words.match(/\b(?:de|que|le|la|je|ne|se|te|me|si|jusque|lorsque) Inès|\b(?:d|qu|l|j|n|s|t|m)['’]Léo/gi) ?? []).map((found) => `${where}: ${found}`))
  }
  // Hidden screens are read too.
  await look('start')
  await wait(page, 16)
  await buyAll(page)
  await look('bought')
  await press(page, /^Inès/)
  await press(page, /^Ça ne colle pas/)
  await look('accusation')
  assert.match(await text(page), /Ce qu'Inès t'a dit/)
  await press(page, 'Retour')
  await wait(page, 440)
  await look('end')
  assert.deepEqual([...new Set(wrong)], [])
})

test('the choices, the focus and the place stay while messages come', async (page) => {
  await start(page, LEO_LIES)
  // Past the first notice, before Léo names his driver at 67.
  await wait(page, 16)
  await press(page, /Ouvrir la carte/)
  await press(page, 'Retour')
  await press(page, /^Léo/)
  await ask(page, /T'es où exactement/)
  await press(page, /^Ça ne colle pas/)
  await choice(page, /au niveau -1/).click()
  const fact = choice(page, /deux niveaux/)
  await fact.click()
  await fact.getByRole('radio').focus()
  await page.waitForTimeout(100)
  const top = async () => Math.round((await fact.boundingBox()).y)
  const place = await top()
  assert.equal(await button(page, /^Nouveau/).count(), 0)
  // The notice of 37, then Léo at 67: a banner, then a new phrase above the facts.
  await wait(page, 24)
  assert.match(await button(page, /^Nouveau/).innerText(), /Nuit\+/)
  assert.ok(Math.abs(await top() - place) <= 1, `moved by ${await top() - place} with the banner`)
  assert.equal(await choice(page, /qui conduit/).count(), 0)
  await wait(page, 30)
  assert.match(await button(page, /^Nouveau/).innerText(), /Léo/)
  assert.equal(await choice(page, /qui conduit/).count(), 1)
  assert.ok(Math.abs(await top() - place) <= 1, `moved by ${await top() - place} with the phrase`)
  assert.ok(await fact.getByRole('radio').evaluate((radio) => radio === document.activeElement && radio.checked))
  assert.ok(await sendButton(page).isEnabled())
  // Back, then again: the same choices at the same place.
  await press(page, 'Retour')
  assert.match(await focused(page), /^Ça ne colle pas/)
  await press(page, /^Ça ne colle pas/)
  assert.ok(await fact.getByRole('radio').isChecked())
  assert.ok(await choice(page, /au niveau -1/).getByRole('radio').isChecked())
  // The banner is gone, so the list begins higher up.
  assert.ok(await fact.evaluate((card) => {
    const box = card.getBoundingClientRect()
    return box.top >= card.closest('.scroller').getBoundingClientRect().top && box.bottom <= innerHeight
  }))
})

test('the night can end on the accusation', async (page) => {
  await start(page, LEO_LIES)
  await press(page, /^Léo/)
  await press(page, /^Ça ne colle pas/)
  await wait(page, 452)
  await page.waitForTimeout(150)
  assert.equal(await ending(page), 'Vu')
  assert.equal(await focused(page), 'Vu')
  await travel(page, 'goForward')
  assert.equal(await ending(page), 'Vu')
  await travel(page, 'goBack')
  await onEntry(page)
})

test('Back goes from the accusation to its conversation, and a banner leads elsewhere', async (page) => {
  await start(page, LEO_LIES)
  await press(page, /^Léo/)
  await press(page, /^Ça ne colle pas/)
  await travel(page, 'goBack')
  assert.equal(await page.getByRole('heading', { level: 1 }).textContent(), 'Léo')
  await press(page, /^Ça ne colle pas/)
  await wait(page, 16)
  // The banner follows, until it is used.
  await press(page, 'Retour')
  assert.ok(await button(page, /^Nouveau.*Inès/).isVisible())
  await press(page, /^Ça ne colle pas/)
  await press(page, /^Nouveau.*Inès/)
  const title = page.getByRole('heading', { level: 1 })
  await title.getByText('Inès').waitFor()
  // Still one step from the lock screen.
  await travel(page, 'goBack')
  await onLock(page)
  await press(page, /^Inès/)
  await press(page, /^Ça ne colle pas/)
  await wait(page, 22)
  await press(page, /^Nouveau.*Nuit/)
  await onLock(page)
  await travel(page, 'goBack')
  await onEntry(page)
})

test('sending says when too little will be left to arrive with a lit screen', async (page) => {
  await open(page, LEO_LIES)
  await page.getByLabel(/Sans limite de temps/).check()
  await button(page, 'Jouer').click()
  await press(page, /^Léo/)
  const warning = page.getByText(/quoi arriver avec un écran allumé/)
  await press(page, 'Retour')
  await buyAll(page)
  // 82 - 62 = 20: enough to send, not to leave afterwards.
  assert.equal(await reserve(page), 20)
  await press(page, /^Léo/)
  await ask(page, /T'es où exactement/)
  await press(page, /^Ça ne colle pas/)
  assert.equal((await warning.innerText()).replace(/\s/g, ' '), "Après ça, tu n'auras plus de quoi arriver avec un écran allumé.")
  await choice(page, /au niveau -1/).click()
  await choice(page, /deux niveaux/).click()
  await press(page, /^Envoyer/)
  await accuseButton(page).waitFor()
  assert.equal(await reserve(page), 4)
  await press(page, 'Retour')
  await press(page, /^Inès/)
  await press(page, /Aller à l'arrêt/)
  assert.equal(await ending(page), 'Rentré, éteint')
  assert.match(await text(page), /Ce qui ne collait pas.*« Léo » mentait/)
})

test('before any accusation, the page is built the same whoever lies', async (page) => {
  /** The page without what the story writes, nor the map, which draws the facts. */
  const build = () => page.evaluate(() => {
    const copy = document.querySelector('#app').cloneNode(true)
    for (const plan of copy.querySelectorAll('.plan')) plan.replaceChildren()
    const texts = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT)
    while (texts.nextNode()) texts.currentNode.data = texts.currentNode.data.trim() ? '…' : ''
    return copy.innerHTML
  })
  const builds = []
  await open(page)
  // Each liar with each lie, then other odd details and other versions.
  for (const night of ['B-L1-L3-I2-121212', 'B-L2-L1-I1-121212', 'B-L3-L2-I3-212121', 'A-I1-I3-L2-121212', 'A-I2-I1-L1-212121', 'A-I3-I2-L3-121212']) {
    await page.goto(`${BASE_URL}?nuit=${night}`)
    await button(page, 'Jouer').click()
    await wait(page, 16)
    await buyAll(page)
    for (const [who, questions] of [[/^Léo/, [/T'es où/, /descendu quand/]], [/^Inès/, [/parlé où/, /ton arrêt/]]]) {
      await press(page, who)
      for (const question of questions) await ask(page, question)
      await press(page, /^Ça ne colle pas/)
      await press(page, 'Retour')
      await press(page, 'Retour')
    }
    await onLock(page)
    // The bubbles have finished popping.
    await page.waitForTimeout(250)
    builds.push(await build())
  }
  assert.ok(builds[0].length > 5000)
  for (const [i, other] of builds.entries()) assert.equal(other === builds[0], true, `night ${i} is built differently`)
})

test('following the liar ends badly and only names the liar, then a new game starts', async (page) => {
  await start(page, LEO_LIES)
  await wait(page, 16)
  await prove(page, LEO_LIES)
  await press(page, /^Léo/)
  await press(page, /Aller au parking/)
  assert.equal(await ending(page), 'Arnaqué')
  assert.match(await text(page), /« Léo » mentait/)
  assert.doesNotMatch(await text(page), /ne collait pas/)
  await press(page, 'Rejouer')
  assert.ok(await reserve(page) >= 99)
  await page.reload()
  assert.match(await text(page), /Fins vues : 1 sur 5/)
})



test('Éco disables the photo and says why', async (page) => {
  await start(page, INES_LIES)
  await wait(page, 16)
  await press(page, /Mode Éco/)
  for (const empty of await page.locator('.notice.empty').all()) assert.equal((await empty.boundingBox()).height, 0)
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
  await start(page, LEO_LIES)
  await wait(page, 16)
  await press(page, /^Inès/)
  await press(page, /Aller à l'arrêt/)
  assert.equal(await ending(page), 'Rentré, sans savoir')
})

test('survives damaged stored settings, and keeps the endings of the former version', async (page) => {
  await page.addInitScript(() => localStorage.setItem('jai-plus-de-batterie', '{"timed":"no","endings":[1,"vu","rentre","eteint","arnaque"]}'))
  await open(page)
  assert.equal(await page.getByLabel(/Sans limite de temps/).isChecked(), false)
  assert.match(await text(page), /Fins vues : 4 sur 5/)
})

const JOKES = [/3,9 étoiles/, /4,1 étoiles/, /3,8 étoiles/]
/** The jokes of the game under way, read on the map, then the end of that game. */
const jokesOf = async (page) => {
  await wait(page, 16)
  await press(page, /Ouvrir la carte/)
  const shown = await text(page)
  await press(page, 'Retour')
  await press(page, /^Léo/)
  await press(page, /Aller au parking/)
  return JOKES.findIndex((joke) => joke.test(shown))
}

test('the same jokes never come twice in a row, by « Rejouer » or by the entry page', async (page) => {
  // The draw alone would always give the last ones.
  await page.addInitScript(() => { Math.random = () => 0.99 })
  await start(page)
  const seen = [await jokesOf(page)]
  for (const again of [['Rejouer'], ['Accueil et réglages', 'Jouer'], ['Rejouer']]) {
    for (const name of again) await press(page, name)
    await onLock(page)
    seen.push(await jokesOf(page))
  }
  assert.equal(seen[0], 2)
  assert.ok(!seen.includes(-1))
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1], seen.join(' '))
  // Nothing is stored: the next visit is a plain draw.
  assert.doesNotMatch(await page.evaluate(() => JSON.stringify({ ...localStorage })), /flavour|saveur/)
})

test('a night asked by its code keeps its jokes at each replay', async (page) => {
  await start(page, `${LEO_LIES}-1`)
  for (let i = 0; i < 2; i++) {
    assert.equal(await jokesOf(page), 1)
    await press(page, 'Rejouer')
    await onLock(page)
  }
})

test('the settings and the endings of the former version stay after a new ending', async (page) => {
  // Once only: the game then writes its own.
  await page.addInitScript(() => {
    if (!localStorage.getItem('jai-plus-de-batterie')) {
      localStorage.setItem('jai-plus-de-batterie', '{"timed":false,"contrast":true,"reducedMotion":true,"sound":false,"endings":["vu","rentre"]}')
    }
  })
  await open(page, LEO_LIES)
  assert.match(await text(page), /Fins vues : 2 sur 5/)
  await press(page, 'Jouer')
  await press(page, /^Léo/)
  await press(page, /Aller au parking/)
  assert.equal(await ending(page), 'Arnaqué')
  assert.match(await text(page), /Fins vues : 3 sur 5/)
  await page.reload()
  assert.match(await text(page), /Fins vues : 3 sur 5/)
  for (const [name, checked] of [[/Sans limite/, true], [/Contraste/, true], [/Mouvements/, true], [/Sons/, false]]) {
    assert.equal(await page.getByLabel(name).isChecked(), checked, String(name))
  }
})

for (const [endings, seen] of [
  ['{"bus":["vu","perdu","vu"],"lune":["vu","rentre"]}', 1], ['{"lune":["vu"]}', 0], ['{"bus":"vu"}', 0], ['null', 0], ['"vu"', 0],
]) test(`unknown nights and endings are ignored: ${endings}`, async (page) => {
  await page.addInitScript((stored) => localStorage.setItem('jai-plus-de-batterie', `{"endings":${stored}}`), endings)
  await open(page)
  assert.match(await text(page), new RegExp(`Fins vues : ${seen} sur 5`))
})

for (const [flavour, joke] of [['', /3,9 étoiles/], ['-0', /3,9 étoiles/], ['-1', /4,1 étoiles/], ['-2', /3,8 étoiles/]]) {
  test(`the night can be asked with its jokes: « ${flavour} »`, async (page) => {
    await start(page, LEO_LIES + flavour)
    await press(page, /Ouvrir la carte/)
    assert.match(await text(page), joke)
    // The rest of the night is the same.
    assert.match(await text(page), /Le plus proche de la surface est fermé pour travaux/)
  })
}

test('a low reserve disables what costs too much, never leaving', async (page) => {
  await open(page, INES_LIES)
  await page.getByLabel(/Sans limite de temps/).check()
  await button(page, 'Jouer').click()
  assert.equal(await reserve(page), 82)
  await press(page, /Ouvrir la carte/)
  assert.match(await text(page), /deux niveaux sous la rue/)
  await press(page, 'Retour')
  await press(page, /^Léo/)
  await press(page, /historique de Léo/)
  await press(page, /vocal de Léo/)
  for (const question of [/T'es où/, /descendu quand/, /Attends-moi/]) await ask(page, question)
  await press(page, 'Retour')
  await press(page, /^Inès/)
  for (const question of [/parlé où/, /ton arrêt/]) await ask(page, question)
  assert.equal(await reserve(page), 12)
  for (const name of [/photo d'Inès/, /^Ça ne colle pas/]) {
    assert.ok(await button(page, name).isDisabled())
    assert.ok(await button(page, name).getByText('Pas assez de batterie').isVisible())
  }
  await press(page, 'Retour')
  await press(page, /^Léo/)
  assert.ok(await button(page, /Aller au parking/).isEnabled())
  await press(page, /Aller au parking/)
  assert.equal(await ending(page), 'Vu')
  await page.reload()
  assert.ok(await page.getByLabel(/Sans limite de temps/).isChecked())
})

test('a double tap never buys twice, nor buys the neighbour', async (page) => {
  await start(page, INES_LIES)
  await press(page, /^Léo/)
  const before = await reserve(page)
  const box = await button(page, /vocal de Léo/).boundingBox()
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2)
  assert.equal(await reserve(page), before - 12)
  await settle(page)
  await press(page, 'Retour')
  await button(page, /Mode Éco/).dblclick()
  await button(page, /Quitter l'Éco/).waitFor()
})

test('the reserve does not melt while the page is hidden', async (page) => {
  await start(page)
  await wait(page, 16)
  const before = await reserve(page)
  assert.equal(before, 98)
  await setVisibility(page, 'hidden')
  await wait(page, 60)
  await setVisibility(page, 'visible')
  assert.equal(await reserve(page), before)
  await wait(page, 13)
  assert.equal(await reserve(page), 97)
})

test('ticks keep focus and old messages; new messages are announced', async (page) => {
  await start(page, INES_LIES)
  await press(page, /^Léo/)
  const log = page.getByRole('log', { name: /Léo/ })
  await log.locator(':scope > *').first().evaluate((node) => { node.dataset.kept = 'yes' })
  await button(page, /vocal de Léo/).focus()
  await wait(page, 5)
  const back = await button(page, 'Retour').boundingBox()
  const call = await button(page, /vocal de Léo/).boundingBox()
  await wait(page, 11)
  assert.deepEqual(await button(page, 'Retour').boundingBox(), back, 'nothing moves under the finger')
  assert.deepEqual(await button(page, /vocal de Léo/).boundingBox(), call, 'nothing moves under the finger')
  assert.match(await button(page, /^Nouveau/).innerText(), /Inès/)
  await wait(page, 53)
  assert.equal(await log.locator('[data-kept]').count(), 1)
  assert.equal(await log.getByText("c'est ma poche").count(), 1)
  assert.match(await focused(page), /vocal de Léo/)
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

test('a double tap on « Répondre » sends nothing', async (page) => {
  await start(page, INES_LIES)
  await wait(page, 16)
  await press(page, /^Léo/)
  const before = await reserve(page)
  const box = await page.locator('summary:visible').boundingBox()
  await page.mouse.dblclick(box.x + 60, box.y + box.height / 2)
  await settle(page)
  assert.ok(before - await reserve(page) <= 1)
  assert.doesNotMatch(await page.getByRole('log', { name: /Léo/ }).innerText(), /Toi/)
})

test('a refused reply keeps the list open, its reason and the focus', async (page) => {
  await open(page, INES_LIES)
  await page.getByLabel(/Sans limite de temps/).check()
  await button(page, 'Jouer').click()
  await buyAll(page)
  await press(page, /^Léo/)
  for (const question of [/T'es où/, /descendu quand/, /Attends-moi/]) await ask(page, question)
  await press(page, 'Retour')
  await press(page, /^Inès/)
  await ask(page, /parlé où/)
  const refused = button(page, /Comment t'as eu mon numéro/)
  await page.locator('summary:visible').click()
  await settle(page)
  assert.equal(await reserve(page), 4)
  await refused.click({ force: true })
  assert.equal(await reserve(page), 4)
  assert.ok(await refused.getByText('Pas assez de batterie').isVisible())
  assert.match(await focused(page), /Comment t'as eu mon numéro/)
})

test('a new message keeps the focus on the banner', async (page) => {
  await start(page, INES_LIES)
  await press(page, /^Léo/)
  await wait(page, 16)
  await button(page, /^Nouveau/).focus()
  await wait(page, 24)
  assert.match(await focused(page), /^Nouveau.*le N4 circule/)
})

test('the first notices land in a log that was already there', async (page) => {
  await start(page, INES_LIES)
  for (const name of ['Nuit+', 'Publicité']) {
    assert.equal(await page.getByRole('log', { name, exact: true }).count(), 1, name)
  }
  await wait(page, 38)
  assert.equal(await page.getByRole('log', { name: 'Nuit+' }).getByText(/le N4 circule/).count(), 1)
  assert.equal(await page.locator('[data-announcer]').getByText(/le N4 circule/).count(), 0, 'announced twice')
})

test('low battery is announced at 50, 25 and 10 only', async (page) => {
  await start(page, INES_LIES)
  await page.evaluate(() => {
    window.said = []
    new MutationObserver(() => window.said.push(document.querySelector('[role=status]').textContent))
      .observe(document.querySelector('[role=status]'), { childList: true, characterData: true, subtree: true })
  })
  await wait(page, 16)
  await buyAll(page)
  await wait(page, 290)
  const said = await page.evaluate(() => window.said)
  assert.deepEqual(said.map((words) => Number(/\d+/.exec(words)[0])), [48, 24, 9], said.join(' | '))
})

test('the announcement is true when the reserve is exactly at the threshold', async (page) => {
  await open(page, INES_LIES)
  await page.getByLabel(/Sans limite de temps/).check()
  await button(page, 'Jouer').click()
  await press(page, /Ouvrir la carte/)
  await press(page, 'Retour')
  await press(page, /^Léo/)
  await press(page, /vocal de Léo/)
  assert.equal(await reserve(page), 50)
  assert.equal((await page.getByRole('status').textContent()).replace(/\s/g, ' '), 'Batterie : il reste 50 sur 100.')
})

for (const night of ['A-hist', 'B-I1-L3-I2-121212', 'B-L1-L1-I2-121212', 'A-I1-I2-L1-121213', 'a-I1-I2-L1-121212', 'A-I1-I2-L1-121212-3']) test(`an unknown night is ignored: ${night}`, async (page) => {
  // The draw is then the only source: 0.99 gives truth B.
  await page.addInitScript(() => { Math.random = () => 0.99 })
  await start(page, `?nuit=${night}`)
  await wait(page, 16)
  await press(page, /^Inès/)
  await press(page, /Aller à l'arrêt/)
  assert.equal(await ending(page), 'Rentré, sans savoir')
})

test('a second game runs on one clock, from the start', async (page) => {
  await page.addInitScript(() => {
    const { setInterval: set, clearInterval: clear } = window
    window.timers = new Set()
    window.setInterval = (...args) => { const id = set(...args); window.timers.add(id); return id }
    window.clearInterval = (id) => { window.timers.delete(id); clear(id) }
  })
  await start(page, LEO_LIES)
  await wait(page, 16)
  await press(page, /^Léo/)
  await press(page, /Aller au parking/)
  assert.equal(await page.evaluate(() => window.timers.size), 0)
  await button(page, 'Rejouer').click()
  await onLock(page)
  await wait(page, 16)
  assert.equal(await reserve(page), 98)
  assert.equal(await page.evaluate(() => window.timers.size), 1)
})

test('« Défier un ami » opens the sharing menu of the phone, copies elsewhere, and shows the message when both fail', async (page) => {
  await page.addInitScript(() => {
    const matches = window.matchMedia.bind(window)
    window.matchMedia = (query) => (query === '(pointer: coarse)' ? { matches: true } : matches(query))
    navigator.share = async (data) => { window.shared = data }
    window.copied = []
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (words) => { window.copied.push(words) } } })
  })
  await start(page, LEO_LIES)
  for (let i = 0; i < 20 && await page.locator('.end').count() === 0; i++) await wait(page, 60)
  await press(page, 'Défier un ami')
  const { text: words, url } = await page.evaluate(() => window.shared)
  assert.match(words, /j'ai raté la nuit 1, « Le dernier bus »/)
  // Not the code of this night.
  assert.equal(url, BASE_URL)
  assert.deepEqual(await page.evaluate(() => window.copied), [])
  await page.evaluate(() => { navigator.share = undefined; delete navigator.share; Object.defineProperty(Navigator.prototype, 'share', { value: () => Promise.reject(new Error('refused')), configurable: true }) })
  await press(page, 'Défier un ami')
  await page.getByRole('status').filter({ hasText: 'Message copié. Colle-le à ton ami.' }).waitFor()
  assert.deepEqual(await page.evaluate(() => window.copied), [`${words} ${url}`])
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('refused')) })
  await press(page, 'Défier un ami')
  await page.getByRole('status').filter({ hasText: url }).waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
})

test('« Accueil et réglages » leads to the entry heading', async (page) => {
  await start(page, LEO_LIES)
  await wait(page, 16)
  await press(page, /^Léo/)
  await press(page, /Aller au parking/)
  await press(page, 'Accueil et réglages')
  await onEntry(page)
  assert.equal(await focused(page), 'J\'ai plus de batterie')
})

test('Back goes from a thread or the map to the same lock screen, then to the entry', async (page) => {
  await start(page, INES_LIES)
  await wait(page, 16)
  await press(page, /^Léo/)
  await press(page, /vocal de Léo/)
  const before = await reserve(page)
  await travel(page, 'goBack')
  await onLock(page)
  assert.equal(await reserve(page), before)
  await press(page, /Ouvrir la carte/)
  await travel(page, 'goBack')
  await button(page, /Revoir la carte/).waitFor()
  await travel(page, 'goBack')
  await onEntry(page)
  // The abandoned game neither comes back nor ends on its own.
  await travel(page, 'goForward')
  await onEntry(page)
  await wait(page, 455)
  await onEntry(page)
  await button(page, 'Jouer').click()
  await onLock(page)
  await wait(page, 16)
  assert.equal(await reserve(page), 98)
})

for (const [kind, block] of [
  ['ignores the moves in its history', () => { history.go = () => {} }],
  ['refuses any use of its history', () => {
    const refuse = () => { throw new DOMException('refused', 'SecurityError') }
    Object.assign(history, { go: refuse, pushState: refuse, replaceState: refuse })
  }],
]) test(`no screen is a dead end in a window that ${kind}`, async (page) => {
  await page.addInitScript(block)
  await start(page, INES_LIES)
  await wait(page, 16)
  for (const name of [/^Léo/, /^Inès/]) {
    await press(page, name)
    await press(page, 'Retour')
    await wait(page, 1)
    await onLock(page)
  }
  await press(page, /Ouvrir la carte/)
  await press(page, 'Retour')
  await onLock(page)
  await press(page, /^Léo/)
  await press(page, /Aller au parking/)
  assert.equal(await ending(page), 'Rentré, sans savoir')
  await press(page, 'Rejouer')
  await wait(page, 1)
  await onLock(page)
  await wait(page, 16)
  await press(page, /^Léo/)
  await press(page, /Aller au parking/)
  await press(page, 'Accueil et réglages')
  await wait(page, 1)
  await onEntry(page)
})

test('« Retour » leaves no entries behind', async (page) => {
  await start(page, INES_LIES)
  await wait(page, 16)
  await press(page, /^Léo/)
  const length = await page.evaluate(() => history.length)
  for (const name of [/^Inès/, /^Léo/, /^Inès/]) {
    await press(page, 'Retour')
    await press(page, name)
  }
  assert.equal(await page.evaluate(() => history.length), length)
  // The banner goes from one thread to the other: still one step from the lock screen.
  await wait(page, 52)
  await press(page, /^Nouveau.*Léo/)
  await button(page, 'Retour').dblclick()
  await page.waitForTimeout(150)
  await onLock(page)
  await travel(page, 'goBack')
  await onEntry(page)
})

test('Back from the end goes to the entry, and Forward revives nothing', async (page) => {
  await start(page, LEO_LIES)
  await wait(page, 16)
  await press(page, /^Léo/)
  await press(page, /Aller au parking/)
  await page.waitForTimeout(150)
  assert.equal(await ending(page), 'Arnaqué')
  await travel(page, 'goForward')
  assert.equal(await ending(page), 'Arnaqué')
  await press(page, 'Rejouer')
  await onLock(page)
  await travel(page, 'goForward')
  await onLock(page)
  await wait(page, 16)
  await press(page, /^Inès/)
  await press(page, /Aller à l'arrêt/)
  await page.waitForTimeout(150)
  assert.equal(await ending(page), 'Rentré, sans savoir')
  await travel(page, 'goBack')
  await onEntry(page)
  await travel(page, 'goForward')
  await onEntry(page)
})

test('a reload in a thread starts over with a clean history', async (page) => {
  await start(page, INES_LIES)
  await press(page, /^Léo/)
  await page.reload()
  await page.waitForTimeout(150)
  await onEntry(page)
  await travel(page, 'goForward')
  await onEntry(page)
  await button(page, 'Jouer').click()
  await onLock(page)
  await travel(page, 'goBack')
  await onEntry(page)
})

test('the answer to a question comes into view, in the three nights with a liar or a wrong clock', async (page) => {
  await page.addInitScript(() => localStorage.setItem('jai-plus-de-batterie', '{"reducedMotion":true,"allNights":true}'))
  await page.setViewportSize({ width: 390, height: 664 })
  await open(page)
  for (const [night, contacts] of [[LEO_LIES, [/^Léo/, /^Inès/]], [ZOE_THERE, [/^Zoé/, /^Karim/]], ['?nuit=coloc-2210-2150-2220-J-avance-0', [/^Malo/, /^Jeanne/]]]) {
    await page.goto(BASE_URL + night)
    await button(page, 'Jouer').click()
    await wait(page, 45)
    for (const who of contacts) {
      await press(page, who)
      while (await page.locator('.replies:visible').count() > 0 && await page.locator('.reply').count() > 0) {
        await page.locator('.replies:visible summary').click()
        await settle(page)
        const reply = page.locator('.reply:visible').first()
        if (await reply.getAttribute('aria-disabled') === 'true') break
        await reply.click()
        await settle(page)
        const hidden = await page.locator('.log:visible').evaluate((log) => {
          const { top, bottom } = log.getBoundingClientRect()
          const answer = [...log.querySelectorAll('.moi')].at(-1).nextElementSibling.getBoundingClientRect()
          return Math.max(0, top - answer.top, log.lastElementChild.getBoundingClientRect().bottom - bottom)
        })
        assert.equal(hidden, 0, `${night} ${who}`)
      }
      await press(page, 'Retour')
    }
  }
})

runAll('play.cjs', tests)
