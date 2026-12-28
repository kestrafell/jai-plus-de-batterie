// Draws the PNG icons of the manifest from public/icon.svg. Run it after changing the drawing.
// Needs Playwright, which is not a dependency of the project.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const { chromium } = createRequire(import.meta.url)('playwright')
const folder = new URL('../public/', import.meta.url)
const svg = readFileSync(new URL('icon.svg', folder), 'utf8')

const ICONS = [
  { name: 'icon-192.png', size: 192, margin: 0 },
  { name: 'icon-512.png', size: 512, margin: 0 },
  // Phones may cut a maskable icon down to a circle of 80 % of its width.
  { name: 'icon-maskable-512.png', size: 512, margin: 0.06 },
]

const browser = await chromium.launch()
for (const { name, size, margin } of ICONS) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<style>
    body { margin: 0; }
    svg { display: block; width: ${size * (1 - 2 * margin)}px; margin: ${size * margin}px; }
  </style>${svg}`)
  await page.evaluate(() => { document.body.style.background = getComputedStyle(document.querySelector('svg rect')).fill })
  await page.screenshot({ path: fileURLToPath(new URL(name, folder)) })
}
await browser.close()
