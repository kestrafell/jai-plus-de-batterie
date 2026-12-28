// Keyboard and contrast, the same way on every night. The page needs installMeasures.
const assert = require('node:assert/strict')
const { button, settle } = require('./harness.cjs')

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

module.exports = { checkFocus, tabTo, enter, checkContrast }
