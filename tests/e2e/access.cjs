// Accessibility, then the game without a network, on the built files.
const assert = require('node:assert/strict')
const { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } = require('node:fs')
const { createServer } = require('node:http')
const { tmpdir } = require('node:os')
const { extname, join } = require('node:path')
const {
  BASE_URL, settle, wait, button, press, open, start, reserve, ending, text, onEntry, onLock, runAll,
  ask, choice, accuseButton, sendButton, buyAll, prove, LEO_LIES, INES_LIES,
} = require('./lib/harness.cjs')
const { installMeasures } = require('./lib/measure.cjs')

const ROOT = join(__dirname, '../..')
const tests = []
const test = (name, run) => tests.push({ name, run })

// ---------- Keyboard ----------

const checkFocus = async (page) => assert.equal(await page.evaluate(() => measure.hiddenFocus()), '')

/** Presses Tab until this element has the focus, which must be visible at each step. */
async function tabTo(page, locator) {
  const target = await locator.elementHandle()
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab')
    // Past the last button, the focus leaves the page before coming back.
    if (await page.evaluate(() => document.activeElement === document.body)) continue
    await checkFocus(page)
    if (await target.evaluate((element) => element === document.activeElement)) return
  }
  assert.fail(`Tab never reaches ${locator}`)
}

const enter = async (page, name) => {
  await tabTo(page, button(page, name))
  await page.keyboard.press('Enter')
  await settle(page)
}

for (const mode of ['normal', 'high contrast']) test(`a whole game with Tab and Enter, focus always visible: ${mode}`, async (page) => {
  await page.addInitScript(installMeasures)
  await open(page, INES_LIES)
  if (mode === 'high contrast') await page.getByLabel(/Contraste élevé/).check()
  await enter(page, 'Jouer')
  await onLock(page)
  await checkFocus(page)
  await wait(page, 16)
  await enter(page, /Ouvrir la carte/)
  await checkFocus(page)
  await enter(page, 'Retour')
  await onLock(page)
  await checkFocus(page)
  await enter(page, /Mode Éco/)
  await enter(page, /Quitter l'Éco/)
  await enter(page, /^Léo/)
  await checkFocus(page)
  await enter(page, /historique de Léo/)
  await checkFocus(page)
  await enter(page, 'Retour')
  await enter(page, /^Inès/)
  await tabTo(page, page.locator('summary:visible'))
  await page.keyboard.press('Enter')
  await settle(page)
  await enter(page, /C'est où, ton arrêt/)
  await checkFocus(page)
  await enter(page, /^Ça ne colle pas/)
  await checkFocus(page)
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Ça ne colle pas')
  // Tab enters each list, the arrows move in it, whatever the source.
  await tabTo(page, choice(page, /même rue/).getByRole('radio'))
  await page.keyboard.press('Space')
  await tabTo(page, page.getByRole('radiogroup', { name: 'Ce que tu as trouvé' }).getByRole('radio').first())
  const wanted = choice(page, /Arrêt Observatoire/).getByRole('radio')
  for (let i = 0; i < 12 && !await wanted.isChecked(); i++) {
    await page.keyboard.press('ArrowDown')
    await checkFocus(page)
    const covered = await page.evaluate(() => {
      const { bottom } = document.activeElement.closest('.choice').getBoundingClientRect()
      return bottom - document.querySelector('.confront:not([hidden]) .dock').getBoundingClientRect().top
    })
    assert.ok(covered <= 0, `the choice is under the dock by ${covered} px`)
  }
  assert.ok(await choice(page, /même rue/).getByRole('radio').isChecked())
  await enter(page, /^Envoyer/)
  await accuseButton(page).waitFor()
  await checkFocus(page)
  assert.ok(await page.locator('[data-announcer]').getByText(/c'est une accusation par soirée/).count(), 'the answer is not announced')
  await enter(page, 'Retour')
  await onLock(page)
  await enter(page, /^Léo/)
  await enter(page, /Aller au parking/)
  assert.equal(await ending(page), 'Rentré')
  await checkFocus(page)
  await enter(page, 'Rejouer')
  await onLock(page)
})

// ---------- Small screen, large text ----------

test('320 px with text at 200 %: nothing is cut and leaving stays within reach', async (page) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(installMeasures)
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%' }))
  const check = async (screen) => {
    assert.deepEqual(await page.evaluate(() => measure.cutTexts()), [], screen)
    // Nothing under 11 px at the usual size, and all of it doubles.
    const smallest = await page.evaluate(() => measure.smallestText())
    assert.ok(smallest >= 22, `${screen}: a text stays at ${smallest} px`)
  }
  await open(page, LEO_LIES)
  await check('entry')
  await press(page, 'Jouer')
  await wait(page, 70)
  await check('lock')
  await press(page, /^Inès/)
  await check('Inès')
  await press(page, 'Retour')
  await press(page, /Ouvrir la carte/)
  await check('map')
  await press(page, 'Retour')
  await press(page, /^Léo/)
  await press(page, /historique de Léo/)
  await press(page, /^Ça ne colle pas/)
  await check('accusation, nothing chosen')
  await choice(page, /qui conduit/).click()
  await choice(page, /Ce soir, 21:10/).click()
  await wait(page, 20)
  await button(page, /^Nouveau/).waitFor()
  await check('accusation, ready, with a banner')
  assert.ok(await sendButton(page).evaluate((element) => element.getBoundingClientRect().bottom <= innerHeight), 'the send button is out of view')
  // The whole message to come can be read at the end of the lists.
  const preview = page.getByRole('group', { name: 'Ce que tu vas envoyer' })
  await preview.evaluate((element) => { element.closest('.phone').scrollTop = 1e6 })
  const [box, send] = [await preview.boundingBox(), await sendButton(page).boundingBox()]
  assert.ok(box.y + box.height <= send.y, 'the preview is under the button')
  assert.ok(await preview.evaluate((element) => element.scrollHeight <= element.clientHeight + 1), 'the preview is cut')
  // Sending shows the answer.
  await press(page, /^Envoyer/)
  await accuseButton(page).waitFor()
  await check('Léo, accused')
  assert.ok(await page.getByRole('log', { name: 'Messages de Léo' }).locator('.line.leo').nth(-2).evaluate((line) => {
    const { top, bottom } = line.getBoundingClientRect()
    return top < innerHeight - 40 && bottom > 40
  }), 'the answer is out of view')
  await wait(page, 30)
  await button(page, /^Nouveau/).waitFor()
  await page.locator('summary:visible').click()
  await settle(page)
  await check('Léo, with a banner and the replies')
  await page.locator('summary:visible').click()
  await settle(page)
  const conversation = page.getByRole('log', { name: /Messages de Léo/ })
  const height = await conversation.evaluate((log) => log.clientHeight)
  assert.ok(height >= 240, `the conversation is ${height} px high`)
  // Scrolling from the conversation itself must lead down to the departure.
  await button(page, 'Retour').scrollIntoViewIfNeeded()
  const log = await conversation.boundingBox()
  await page.mouse.move(160, log.y + 40)
  const leave = button(page, /Aller au parking/)
  const onScreen = () => leave.evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect()
    return top >= 0 && bottom <= innerHeight
  })
  for (let i = 0; i < 20 && !await onScreen(); i++) {
    await page.mouse.wheel(0, 200)
    await page.waitForTimeout(30)
  }
  assert.ok(await onScreen(), 'the departure is out of reach')
  await press(page, 'Retour')
  await press(page, /Mode Éco/)
  await check('lock, Éco')
  await press(page, /^Léo/)
  await check('Léo, Éco')
  await press(page, /Aller au parking/)
  assert.equal(await ending(page), 'Arnaqué')
  await check('end')
})

test('320 px with text at 200 %: the warning on the departure is whole', async (page) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(installMeasures)
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%' }))
  await open(page, LEO_LIES)
  await page.getByLabel(/Sans limite de temps/).check()
  await press(page, 'Jouer')
  assert.deepEqual(await page.evaluate(() => measure.cutTexts()), [], 'first lock screen')
  await buyAll(page)
  await press(page, /^Inès/)
  for (const question of [/parlé où/, /ton arrêt/]) await ask(page, question)
  assert.equal(await reserve(page), 12)
  const check = async (mode) => {
    await page.locator('summary:visible').click()
    await settle(page)
    const warning = button(page, /^Aller/).getByText(/s'éteindra en route/)
    await warning.scrollIntoViewIfNeeded()
    assert.ok(await warning.isVisible())
    assert.deepEqual(await page.evaluate(() => measure.cutTexts()), [], mode)
  }
  await check('usual')
  await press(page, 'Retour')
  await press(page, /Mode Éco/)
  await press(page, /^Inès/)
  await page.locator('summary:visible').click()
  await settle(page)
  await check('Éco')
})

// ---------- Contrast ----------

/** Measures this screen as it is, then in high contrast. Returns the words measured. */
async function checkContrast(page, screen, isEco) {
  const words = []
  for (const contrast of [false, true]) {
    const measured = await page.evaluate((on) => {
      const root = document.documentElement
      root.toggleAttribute('data-contrast', on)
      for (const animation of document.getAnimations()) {
        if (animation.effect.getComputedTiming().endTime !== Infinity) animation.finish()
      }
      const found = { eco: root.hasAttribute('data-eco'), texts: measure.contrasts() }
      root.removeAttribute('data-contrast')
      return found
    }, contrast)
    const floor = contrast ? 7 : 4.5
    assert.equal(measured.eco, isEco)
    assert.deepEqual(measured.texts.filter(({ ratio }) => ratio < floor), [], `${screen}, ${contrast ? 'high contrast' : 'usual'}`)
    words.push(...measured.texts.map((item) => item.words))
  }
  return words.join(' | ').replace(/\s/g, ' ')
}

for (const eco of [false, true]) test(`contrast: 4.5, and 7 in high contrast, ${eco ? 'in Éco' : 'usual mode'}`, async (page) => {
  await page.addInitScript(installMeasures)
  await open(page, LEO_LIES)
  const check = (screen) => checkContrast(page, screen, eco)
  if (!eco) assert.match(await check('entry'), /Un jeu.*Réglages.*drawn text/)
  await press(page, 'Jouer')
  await wait(page, 91)
  await press(page, /^Inès/)
  await press(page, /photo d'Inès/)
  await press(page, 'Retour')
  await press(page, /^Léo/)
  // In Éco, one source is left to be refused.
  if (!eco) await press(page, /vocal de Léo/)
  await press(page, 'Retour')
  await press(page, /Ouvrir la carte/)
  if (eco) {
    await press(page, 'Retour')
    await press(page, /Mode Éco/)
    await press(page, /Revoir la carte/)
  }
  assert.match(await check('map'), eco ? /Arrêt Observatoire/ : /Rue du Port.*Rue des Lilas.*Salle des fêtes.*Toi.*Léo/)
  await press(page, 'Retour')
  assert.match(await check('lock'), /Publicité.*Voir mon cadeau/)
  await press(page, /^Inès/)
  assert.match(await check('Inès'), /bracelet/)
  if (eco) for (const question of [/parlé où/, /ton arrêt/, /mon numéro/]) await ask(page, question)
  await press(page, 'Retour')
  await press(page, /^Léo/)
  await press(page, /historique de Léo/)
  await ask(page, /T'es où exactement/)
  await press(page, /^Ça ne colle pas/)
  assert.match(await check('accusation, nothing chosen'), /Samedi 19 décembre.*Choisis une phrase et un fait/)
  await choice(page, /au niveau -1/).click()
  await choice(page, /deux niveaux/).click()
  // Sending would leave too little to arrive.
  assert.ok(await reserve(page) < 27)
  assert.match(await check('accusation, ready, low reserve'), /quoi arriver avec un écran allumé/)
  // Inès writes at 225.
  while (!await button(page, /^Nouveau/).isVisible()) await wait(page, 5)
  assert.match(await check('accusation, with a banner'), /Nouveau/)
  await press(page, 'Retour')
  await page.locator('summary:visible').click()
  while (await reserve(page) >= 12 || !await button(page, /^Nouveau/).isVisible()) await wait(page, 5)
  const low = await check('Léo, low reserve')
  assert.match(low, /Nouveau/)
  assert.match(low, /Pas assez de batterie/)
  if (eco) assert.match(low, /Indisponible en Éco/)
  // Éco stops with the night: the end has only the usual colours.
  if (eco) return
  await press(page, /Aller au parking/)
  assert.match(await check('end'), /« Léo » mentait.*drawn text/)
  await page.goto(BASE_URL + LEO_LIES)
  await press(page, 'Jouer')
  await wait(page, 16)
  await prove(page, LEO_LIES)
  await press(page, /^Inès/)
  await press(page, /Aller à l'arrêt/)
  assert.match(await check('end, with the proof'), /Ce qui ne collait pas.*deux niveaux/)
})

test('the contrast of a word in a drawing counts what is really painted at its place', async (page) => {
  await page.addInitScript(installMeasures)
  await open(page)
  const ratios = await page.evaluate(() => {
    const word = '<text x="20" y="40" font-size="20" fill="#000">mot</text>'
    return Object.fromEntries(Object.entries({
      plain: word,
      ellipse: `<ellipse cx="40" cy="35" rx="60" ry="40" fill="#000"/>${word}`,
      covered: `<rect width="200" height="80" fill="#000"/><rect width="200" height="80" fill="#fff"/>${word}`,
      // Black at 50 % over white is a grey, over black it stays black.
      veil: `<rect width="200" height="80" fill="#000" fill-opacity="0.5"/>${word}`,
      'veil on black': `<rect width="200" height="80" fill="#000"/><rect width="200" height="80" fill="rgb(0 0 0 / 0.5)"/>${word}`,
      'painted after': `${word}<rect x="25" y="20" width="12" height="30" fill="#fff"/>`,
      'line under it': `${word}<path d="M0 48H200" stroke="#000" stroke-width="3"/>`,
    }).map(([name, content]) => {
      document.body.innerHTML = `<svg width="200" height="80" style="background:#fff">${content}</svg>`
      return [name, Math.round(measure.contrasts()[0].ratio * 10) / 10]
    }))
  })
  assert.deepEqual(ratios, { plain: 21, ellipse: 1, covered: 21, veil: 5.3, 'veil on black': 1, 'painted after': 1, 'line under it': 21 })
})

test('the high contrast setting is what the measures switch on', async (page) => {
  await open(page)
  await page.getByLabel(/Contraste élevé/).check()
  assert.ok(await page.evaluate(() => document.documentElement.hasAttribute('data-contrast')))
})

// ---------- Motion and sound ----------

for (const source of ['none', 'setting', 'system']) test(`reduced motion, asked by: ${source}`, async (page) => {
  if (source === 'system') await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, INES_LIES)
  const box = page.getByLabel(/Mouvements réduits/)
  if (source === 'setting') await box.check()
  assert.equal(await box.isChecked(), source !== 'none')
  await button(page, 'Jouer').click()
  const moving = () => page.evaluate(() => document.getAnimations().length)
  const seen = [await moving()]
  await press(page, /^Léo/)
  seen.push(await moving())
  await button(page, /vocal de Léo/).click()
  seen.push(await moving())
  await settle(page)
  await press(page, 'Retour')
  await press(page, /Ouvrir la carte/)
  seen.push(await moving())
  // Something moves by default, so the zeros below mean something.
  if (source === 'none') assert.ok(seen.some((count) => count > 0))
  else assert.deepEqual(seen, [0, 0, 0, 0])
})

test('the voice message shows its captions with the sound off', async (page) => {
  await page.addInitScript(() => {
    window.sounds = 0
    const Context = window.AudioContext
    window.AudioContext = class extends Context { constructor() { super(); window.sounds++ } }
  })
  await open(page, LEO_LIES)
  await page.getByLabel(/^Sons/).uncheck()
  await button(page, 'Jouer').click()
  await press(page, /^Léo/)
  await press(page, /vocal de Léo/)
  for (const caption of ['[tissu qui frotte]', '[portière, musique, puis une voix de radio]']) {
    assert.ok((await text(page)).includes(caption), caption)
  }
  assert.equal(await page.evaluate(() => window.sounds), 0)
})

// ---------- Without a network ----------

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain', '.webmanifest': 'application/manifest+json',
}
const FOLDER = '/jeux/bouge-pas/'

/**
 * A plain file host with the game in a subfolder. Pages may be ten minutes old, as on many hosts.
 * `page` is what happens to the page itself: sent, rewritten, refused, or stuck before or after its first bytes.
 */
async function host(files) {
  const site = { files, missing: [], page: 'sent', down: false, url: '', close: () => {} }
  const server = createServer((request, response) => {
    if (site.down) return request.socket.destroy()
    const { pathname } = new URL(request.url, 'http://host')
    const path = pathname.startsWith(FOLDER) ? pathname.slice(FOLDER.length) || 'index.html' : null
    const file = path && !site.missing.includes(path) && join(site.files, path)
    if (!file || !existsSync(file)) return response.writeHead(404).end()
    const headers = { 'Content-Type': TYPES[extname(file)], 'Cache-Control': 'max-age=600' }
    const content = readFileSync(file)
    if (path !== 'index.html' || site.page === 'sent') return response.writeHead(200, headers).end(content)
    if (site.page === 'rewritten') return response.writeHead(200, headers).end(`${content}<!-- added by the host -->`)
    if (site.page === 'refused') return response.writeHead(503, headers).end('Try later')
    if (site.page === 'stuck halfway') response.writeHead(200, headers).write(content.subarray(0, 100))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  site.url = `http://127.0.0.1:${server.address().port}${FOLDER}`
  site.close = () => { server.closeAllConnections(); server.close() }
  return site
}

const OLD = join(ROOT, 'dist')
const builds = mkdtempSync(join(tmpdir(), 'bouge-pas-'))
process.on('exit', () => rmSync(builds, { recursive: true, force: true }))

/** The next deployment, built once: other words on the entry page and in the game, another style sheet. */
let next = null
const buildNext = () => (next ??= (async () => {
  const folder = join(builds, 'next')
  const { build } = await import('vite')
  await build({
    root: ROOT,
    configFile: join(ROOT, 'vite.config.ts'),
    logLevel: 'error',
    build: { outDir: folder, emptyOutDir: true },
    plugins: [{
      name: 'next-version',
      enforce: 'pre',
      transform: (code, id) => (id.endsWith('/src/ui/entry.ts') ? code.replace('Un jeu. Moins', 'Version deux. Moins')
        : id.endsWith('/src/ui/thread.ts') ? code.replace("'Répondre'", "'Répondre deux'")
          : id.endsWith('/src/ui/style.css') ? `${code}\n:root { --build: 2; }` : undefined),
    }],
  })
  return folder
})())

/** A test with a host of its own, where the player has already come once. */
const testReturning = (name, run) => test(name, async (page, { problems, allow }) => {
  const site = await host(OLD)
  allow(site.url)
  try {
    await visit(page, site.url)
    assert.ok((await kept(page)).settled)
    await run(page, site)
    forgiveNetwork(problems)
  } finally { site.close() }
})

const visit = async (page, url) => {
  await page.goto(url)
  await onEntry(page)
}
/** Waits until a version keeps the files and no other is on its way. */
const kept = (page) => page.evaluate(async () => {
  const registration = await navigator.serviceWorker.ready
  const settled = () => !registration.installing && !registration.waiting && registration.active.state === 'activated'
  for (let i = 0; i < 100 && !settled(); i++) await new Promise((resolve) => { requestAnimationFrame(resolve) })
  return { settled: settled(), caches: await caches.keys() }
})
/** Asks for a new version and waits for the answer: installed, or refused. */
const update = (page) => page.evaluate(async () => {
  const registration = await navigator.serviceWorker.ready
  await registration.update().catch(() => {})
  const worker = registration.installing ?? registration.waiting
  if (!worker) return
  await new Promise((resolve) => {
    const check = () => { if (['activated', 'redundant'].includes(worker.state)) resolve() }
    worker.addEventListener('statechange', check)
    check()
  })
})
const version = async (page) => ({
  words: /Version deux/.test(await text(page)) ? 2 : 1,
  style: await page.evaluate(() => (getComputedStyle(document.documentElement).getPropertyValue('--build').trim() === '2' ? 2 : 1)),
})
const ONE = { words: 1, style: 1 }
const TWO = { words: 2, style: 2 }
/** The browser reports each file it could not fetch, which is the point of these tests. */
const forgiveNetwork = (problems) => {
  assert.deepEqual(problems.filter((problem) => !/^console: .*(Failed to load resource|fetching the script|integrity)/.test(problem)), [])
  problems.length = 0
}

testReturning('after one visit, the game starts at once and plays without a network, from a subfolder', async (page, site) => {
  site.down = true
  await page.context().setOffline(true)
  for (const address of ['', INES_LIES, `index.html${INES_LIES}`]) {
    const before = Date.now()
    await visit(page, site.url + address)
    assert.ok(Date.now() - before < 1500, `took ${Date.now() - before} ms`)
  }
  await page.reload()
  await button(page, 'Jouer').click()
  await onLock(page)
  await press(page, /^Léo/)
  await press(page, /vocal de Léo/)
  assert.match(await text(page), /pas un mot de lui/)
  const missing = await page.evaluate(async () => {
    const files = ['manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'licences.txt']
    const answers = await Promise.all(files.map((file) => fetch(file).then(({ ok }) => ok, () => false)))
    return files.filter((_, i) => !answers[i])
  })
  assert.deepEqual(missing, [])
  await page.goto(site.url)
  await page.getByRole('link', { name: 'Licences' }).click()
  await page.waitForURL(/licences\.txt$/)
  assert.match(await text(page), /Bouge pas, code/)
  await page.goBack()
  await onEntry(page)
})

testReturning('a page that is refused or stuck gives way to the one kept', async (page, site) => {
  site.page = 'refused'
  await visit(page, site.url)
  assert.deepEqual(await version(page), ONE)
  const second = await page.context().newPage()
  for (const [tab, trouble] of [[page, 'stuck'], [second, 'stuck halfway']]) {
    site.page = trouble
    const before = Date.now()
    // Its own address each time: the browser queues two requests for the same one.
    await tab.goto(`${site.url}?${encodeURIComponent(trouble)}`, { timeout: 6000 })
    await onEntry(tab)
    assert.ok(Date.now() - before < 5000, `${trouble}: took ${Date.now() - before} ms`)
    assert.deepEqual(await version(tab), ONE)
  }
})

for (const [trouble, change] of [
  ['rewrites the page', { page: 'rewritten' }],
  ['no longer has sw.js', { missing: ['sw.js'] }],
]) testReturning(`a returning player gets the new version from a host that ${trouble}`, async (page, site) => {
  Object.assign(site, change, { files: await buildNext() })
  await visit(page, site.url)
  assert.deepEqual(await version(page), TWO)
  await update(page)
  await visit(page, site.url)
  assert.deepEqual(await version(page), TWO)
  // The new files could not be kept: without a network, the old ones still make a whole game.
  site.down = true
  await visit(page, site.url)
  assert.deepEqual(await version(page), ONE)
})

testReturning('a new deployment replaces the old one whole, and a half-finished one changes nothing', async (page, site) => {
  const [before] = (await kept(page)).caches
  // Another copy of the game on the same site keeps its own files.
  await page.evaluate(() => caches.open('bouge-pas http://127.0.0.1/other/ 1'))

  // Everything is new except the page, as when a host still serves its old copy.
  const mixed = join(builds, 'mixed')
  cpSync(await buildNext(), mixed, { recursive: true })
  cpSync(join(OLD, 'index.html'), join(mixed, 'index.html'))
  site.files = mixed
  await visit(page, site.url)
  await update(page)
  await visit(page, site.url)
  assert.deepEqual(await version(page), ONE)
  assert.ok((await kept(page)).caches.includes(before), 'the version that works is gone')
  site.down = true
  await visit(page, site.url)
  assert.deepEqual(await version(page), ONE)
  site.down = false

  // The deployment ends while a game is being played: that game stays as it was.
  await button(page, 'Jouer').click()
  await onLock(page)
  site.files = await buildNext()
  await update(page)
  const after = await kept(page)
  assert.ok(after.settled)
  assert.equal(after.caches.length, 2, after.caches.join())
  assert.ok(!after.caches.includes(before), 'the old files are still there')
  await press(page, /^Léo/)
  await press(page, /vocal de Léo/)
  assert.match(await text(page), /pas un mot de lui/)
  assert.equal(await page.locator('summary:visible').innerText(), 'Répondre')
  assert.equal((await version(page)).style, 1)

  site.down = true
  await visit(page, site.url)
  assert.deepEqual(await version(page), TWO)
  await button(page, 'Jouer').click()
  await press(page, /^Léo/)
  assert.equal(await page.locator('summary:visible').innerText(), 'Répondre deux')
})

testReturning('a version that takes over leaves alone the files of a newer one', async (page, site) => {
  // Holds the takeover, long enough for a newer version to begin its own cache.
  await page.evaluate(() => {
    const { postMessage } = ServiceWorker.prototype
    ServiceWorker.prototype.postMessage = function hold(message) { window.takeOver = () => postMessage.call(this, message) }
  })
  site.files = await buildNext()
  const names = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready
    const [old] = await caches.keys()
    await registration.update()
    while (!window.takeOver) await new Promise(requestAnimationFrame)
    const newer = `bouge-pas ${registration.scope} newer`
    await caches.open(newer)
    window.takeOver()
    while (await caches.has(old)) await new Promise(requestAnimationFrame)
    return { newer, left: await caches.keys() }
  })
  assert.equal(names.left.length, 2)
  assert.ok(names.left.includes(names.newer))
})

for (const refusal of ['missing', 'forbidden', 'rejected']) test(`the game plays when service workers are ${refusal}`, async (page) => {
  await page.addInitScript((kind) => {
    if (kind === 'missing') delete Navigator.prototype.serviceWorker
    else Object.defineProperty(Navigator.prototype, 'serviceWorker', {
      get() {
        if (kind === 'forbidden') throw new DOMException('no', 'SecurityError')
        return { register: () => Promise.reject(new DOMException('no', 'SecurityError')) }
      },
    })
  }, refusal)
  await start(page)
  await onLock(page)
})

test('the manifest is valid and its icons have the sizes it gives', async (page) => {
  await open(page)
  const session = await page.context().newCDPSession(page)
  const { url, errors, data } = await session.send('Page.getAppManifest')
  assert.equal(url, `${BASE_URL}manifest.webmanifest`)
  assert.deepEqual(errors, [])
  const manifest = JSON.parse(data)
  assert.deepEqual([manifest.name, manifest.lang, manifest.display, manifest.orientation], ['Bouge pas', 'fr', 'standalone', 'portrait'])
  assert.equal(manifest.theme_color, await page.locator('meta[name=theme-color]').getAttribute('content'))
  const [shown, announced] = await page.evaluate((colour) => {
    const page = getComputedStyle(document.documentElement).backgroundColor
    document.documentElement.style.backgroundColor = colour
    return [page, getComputedStyle(document.documentElement).backgroundColor]
  }, manifest.background_color)
  assert.equal(announced, shown)
  const pngs = manifest.icons.filter(({ type }) => type === 'image/png')
  const sizes = await page.evaluate((icons) => Promise.all(icons.map(async ({ src }) => {
    const { width, height } = await createImageBitmap(await (await fetch(src)).blob())
    return `${width}x${height}`
  })), pngs)
  assert.deepEqual(sizes, pngs.map((icon) => icon.sizes))
  assert.deepEqual(pngs.map(({ sizes: size, purpose }) => [size, purpose]),
    [['192x192', undefined], ['512x512', undefined], ['512x512', 'maskable']])
})

runAll('access.cjs', tests)
