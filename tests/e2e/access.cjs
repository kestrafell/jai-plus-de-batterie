// Accessibility, then the game without a network, on the built files.
const assert = require('node:assert/strict')
const { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } = require('node:fs')
const { createServer } = require('node:http')
const { tmpdir } = require('node:os')
const { extname, join } = require('node:path')
const {
  BASE_URL, settle, wait, button, press, open, start, reserve, ending, text, onEntry, onLock, runAll,
} = require('./lib/harness.cjs')
const { installMeasures } = require('./lib/measure.cjs')

const ROOT = join(__dirname, '../..')
const tests = []
const test = (name, run) => tests.push({ name, run })

// ---------- Keyboard ----------

const checkFocus = async (page) => assert.equal(await page.evaluate(() => measure.hiddenFocus()), '')

/** Presses Tab until this button has the focus, which must be visible at each step. */
async function tabTo(page, name) {
  const target = await button(page, name).elementHandle()
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab')
    // Past the last button, the focus leaves the page before coming back.
    if (await page.evaluate(() => document.activeElement === document.body)) continue
    await checkFocus(page)
    if (await target.evaluate((element) => element === document.activeElement)) return
  }
  assert.fail(`Tab never reaches ${name}`)
}

const enter = async (page, name) => {
  await tabTo(page, name)
  await page.keyboard.press('Enter')
  await settle(page)
}

for (const mode of ['normal', 'high contrast']) test(`a whole game with Tab and Enter, focus always visible: ${mode}`, async (page) => {
  await page.addInitScript(installMeasures)
  await open(page, '?nuit=A-hist')
  if (mode === 'high contrast') await page.getByLabel(/Contraste élevé/).check()
  await enter(page, 'Jouer')
  await onLock(page)
  await checkFocus(page)
  await wait(page, 10)
  await enter(page, /^Inès/)
  await checkFocus(page)
  await enter(page, /photo d'Inès/)
  await checkFocus(page)
  await enter(page, 'Retour')
  await onLock(page)
  await checkFocus(page)
  await enter(page, /Ouvrir la carte/)
  await checkFocus(page)
  await enter(page, 'Retour')
  await onLock(page)
  await enter(page, /Mode Éco/)
  await enter(page, /Quitter l'Éco/)
  await enter(page, /^Léo/)
  await page.locator('summary:visible').focus()
  await page.keyboard.press('Enter')
  await settle(page)
  await enter(page, /T'es où exactement/)
  await checkFocus(page)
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
  await open(page, '?nuit=B-hist')
  await check('entry')
  await press(page, 'Jouer')
  await wait(page, 60)
  await check('lock')
  await press(page, /^Inès/)
  await check('Inès')
  await press(page, 'Retour')
  await press(page, /Ouvrir la carte/)
  await check('map')
  await press(page, 'Retour')
  await press(page, /^Léo/)
  await wait(page, 20)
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
  await open(page, '?nuit=B-hist')
  const check = (screen) => checkContrast(page, screen, eco)
  if (!eco) assert.match(await check('entry'), /Un jeu.*Réglages/)
  await press(page, 'Jouer')
  await wait(page, 60)
  await press(page, /^Inès/)
  await press(page, /photo d'Inès/)
  await press(page, 'Retour')
  await press(page, /^Léo/)
  await press(page, /vocal de Léo/)
  await press(page, 'Retour')
  await press(page, /Ouvrir la carte/)
  if (eco) {
    await press(page, 'Retour')
    await press(page, /Mode Éco/)
    await press(page, /Revoir la carte/)
  }
  assert.match(await check('map'), eco ? /Arrêt Observatoire/ : /Salle des fêtes.*Toi.*Léo.*Toi/)
  await press(page, 'Retour')
  assert.match(await check('lock'), /Publicité.*Voir mon cadeau/)
  await press(page, /^Inès/)
  assert.match(await check('Inès'), /bracelet/)
  await press(page, 'Retour')
  await press(page, /^Léo/)
  const replies = page.locator('summary:visible')
  for (const reply of [/T'es où exactement/, /Attends-moi/, /descendu sans moi/]) {
    await replies.click()
    await settle(page)
    await press(page, reply)
  }
  await replies.click()
  while (await reserve(page) >= 5) await wait(page, 5)
  const low = await check('Léo, low reserve')
  assert.match(low, /Nouveau/)
  assert.match(low, /Pas assez de batterie/)
  if (eco) assert.match(low, /Indisponible en Éco/)
  // Éco stops with the night: the end has only the usual colours.
  if (eco) return
  await press(page, /Aller au parking/)
  assert.match(await check('end'), /Trouvée.*Fausse|Fausse.*Trouvée/)
})

test('the high contrast setting is what the measures switch on', async (page) => {
  await open(page)
  await page.getByLabel(/Contraste élevé/).check()
  assert.ok(await page.evaluate(() => document.documentElement.hasAttribute('data-contrast')))
})

// ---------- Motion and sound ----------

for (const source of ['none', 'setting', 'system']) test(`reduced motion, asked by: ${source}`, async (page) => {
  if (source === 'system') await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, '?nuit=A-hist')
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
  await open(page, '?nuit=B-hist')
  await page.getByLabel(/^Sons/).uncheck()
  await button(page, 'Jouer').click()
  await press(page, /^Léo/)
  await press(page, /vocal de Léo/)
  for (const caption of ['[souffle, puis une voix]', '[klaxon, deux coups brefs]', '[vieux vocal : même klaxon, deux coups brefs]']) {
    assert.ok((await text(page)).includes(caption), caption)
  }
  assert.equal(await page.evaluate(() => window.sounds), 0)
})

// ---------- Without a network ----------

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.txt': 'text/plain', '.webmanifest': 'application/manifest+json',
}
const FOLDER = '/jeux/bouge-pas/'

/** A plain file host with the game in a subfolder. Pages may be ten minutes old, as on many hosts. */
async function host(files) {
  const site = { files, down: false, url: '', close: () => {} }
  const server = createServer((request, response) => {
    if (site.down) return request.socket.destroy()
    const { pathname } = new URL(request.url, 'http://host')
    const path = pathname.startsWith(FOLDER) ? pathname.slice(FOLDER.length) || 'index.html' : null
    const file = path && [site.files].flat().map((folder) => join(folder, path)).find(existsSync)
    if (!file) return response.writeHead(404).end()
    response.writeHead(200, { 'Content-Type': TYPES[extname(file)], 'Cache-Control': 'max-age=600' }).end(readFileSync(file))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  site.url = `http://127.0.0.1:${server.address().port}${FOLDER}`
  site.close = () => { server.closeAllConnections(); server.close() }
  return site
}

/** The next deployment: another title, another style sheet, another script. */
async function buildNext(folder) {
  const { build } = await import('vite')
  await build({
    root: ROOT,
    configFile: join(ROOT, 'vite.config.ts'),
    logLevel: 'error',
    build: { outDir: folder, emptyOutDir: true },
    plugins: [{
      name: 'next-version',
      transform: (code, id) => (id.endsWith('/src/ui/entry.ts') ? code.replace('Un jeu. Environ', 'Version deux. Environ')
        : id.endsWith('/src/ui/style.css') ? `${code}\n:root { --build: 2; }` : undefined),
    }],
  })
}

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

test('after one visit, the game starts and plays without a network, from a subfolder', async (page, problems) => {
  const site = await host(join(ROOT, 'dist'))
  try {
    await visit(page, site.url)
    assert.ok((await kept(page)).settled)
    site.down = true
    await page.context().setOffline(true)
    for (const address of ['', '?nuit=A-hist', 'index.html?nuit=A-hist']) {
      await page.goto(site.url + address)
      await onEntry(page)
    }
    await page.reload()
    await button(page, 'Jouer').click()
    await onLock(page)
    await press(page, /^Léo/)
    await press(page, /vocal de Léo/)
    assert.match(await text(page), /rire de Léo/)
    const missing = await page.evaluate(async () => {
      const files = ['manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'licences.txt']
      const answers = await Promise.all(files.map((file) => fetch(file).then(({ ok }) => ok, () => false)))
      return files.filter((_, i) => !answers[i])
    })
    assert.deepEqual(missing, [])
    forgiveNetwork(problems)
  } finally { site.close() }
})

test('a new deployment replaces the old one whole, and a half-finished one changes nothing', async (page, problems) => {
  const folder = mkdtempSync(join(tmpdir(), 'bouge-pas-'))
  const [next, mixed] = [join(folder, 'next'), join(folder, 'mixed')]
  const old = join(ROOT, 'dist')
  const site = await host(old)
  try {
    await buildNext(next)
    // Everything is new except the page, as when a host still serves its old copy.
    cpSync(next, mixed, { recursive: true })
    cpSync(join(old, 'index.html'), join(mixed, 'index.html'))

    await visit(page, site.url)
    const [before] = (await kept(page)).caches
    // Another copy of the game on the same site keeps its own files.
    await page.evaluate(() => caches.open('bouge-pas http://127.0.0.1/other/ 1'))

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

    // The deployment ends while a game is being played.
    site.files = next
    await visit(page, site.url)
    await button(page, 'Jouer').click()
    await onLock(page)
    await update(page)
    await press(page, /^Léo/)
    await press(page, /vocal de Léo/)
    assert.match(await text(page), /Vocal, 0:06/)
    const after = await kept(page)
    assert.ok(after.settled)
    assert.equal(after.caches.length, 2, after.caches.join())
    assert.ok(!after.caches.includes(before), 'the old files are still there')
    site.down = true
    await visit(page, site.url)
    assert.deepEqual(await version(page), TWO)
    forgiveNetwork(problems)
  } finally {
    site.close()
    rmSync(folder, { recursive: true, force: true })
  }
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
