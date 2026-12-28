import { h } from './dom'

/** 5 × 7 dot matrix letters, one string per row. Only what the game displays. */
const GLYPHS: Record<string, string> = {
  '0': '.###. #...# #..## #.#.# ##..# #...# .###.',
  '1': '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.',
  '2': '.###. #...# ....# ..##. .#... #.... #####',
  '3': '.###. #...# ....# ..##. ....# #...# .###.',
  '4': '...#. ..##. .#.#. #..#. ##### ...#. ...#.',
  '5': '##### #.... ####. ....# ....# #...# .###.',
  '6': '.###. #.... #.... ####. #...# #...# .###.',
  '7': '##### ....# ...#. ..#.. ..#.. .#... .#...',
  '8': '.###. #...# #...# .###. #...# #...# .###.',
  '9': '.###. #...# #...# .#### ....# ....# .###.',
  ':': '. # # . # # .',
  ',': '.. .. .. .. .. .# #.',
  ' ': '... ... ... ... ... ... ...',
  A: '.###. #...# #...# ##### #...# #...# #...#',
  B: '####. #...# #...# ####. #...# #...# ####.',
  E: '##### #.... #.... ####. #.... #.... #####',
  G: '.###. #...# #.... #.### #...# #...# .###.',
  I: '### .#. .#. .#. .#. .#. ###',
  N: '#...# ##..# ##..# #.#.# #..## #..## #...#',
  O: '.###. #...# #...# #...# #...# #...# .###.',
  P: '####. #...# #...# ####. #.... #.... #....',
  Q: '.###. #...# #...# #...# #.#.# #..#. .##.#',
  R: '####. #...# #...# ####. #.#.. #..#. #...#',
  S: '.#### #.... #.... .###. ....# ....# ####.',
  T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
  U: '#...# #...# #...# #...# #...# #...# .###.',
  V: '#...# #...# #...# #...# #...# .#.#. ..#..',
}
const ACUTE = ['...#.', '..#..']
const LETTER_ROWS = 7
const SVG = 'http://www.w3.org/2000/svg'

function lineRows(text: string): string[] {
  const accented = text.normalize('NFD').includes('\u0301')
  const rows = Array.from({ length: LETTER_ROWS + (accented ? ACUTE.length : 0) }, () => '')
  for (const letter of text) {
    const [base, accent] = letter.normalize('NFD')
    const glyph = GLYPHS[base].split(' ')
    const blank = '.'.repeat(glyph[0].length)
    const top = accented ? (accent ? ACUTE : [blank, blank]) : []
    ;[...top, ...glyph].forEach((dots, y) => { rows[y] += `${dots}.` })
  }
  return rows.map((row) => row.slice(0, -1))
}

/**
 * Text as a bus shelter would show it. Purely decorative: the caller gives the
 * same text to screen readers. A new line in the text starts a new row, and
 * unlit dots fill the display up to minColumns.
 */
export function dotMatrix(text: string, minColumns = 0): HTMLElement {
  const lines = text.toUpperCase().split('\n').map(lineRows)
  const columns = Math.max(minColumns, ...lines.map((rows) => rows[0].length))
  const grid = lines.flatMap((rows, i) => [...(i > 0 ? ['', ''] : []), ...rows]).map((row) => row.padEnd(columns, '.'))
  let lit = ''
  let unlit = ''
  grid.forEach((row, y) => [...row].forEach((dot, x) => {
    const mark = `M${x + 0.5} ${y + 0.5}h0`
    if (dot === '#') lit += mark
    else unlit += mark
  }))

  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('viewBox', `0 0 ${columns} ${grid.length}`)
  for (const [name, d] of [['unlit', unlit], ['lit', lit]]) {
    const path = document.createElementNS(SVG, 'path')
    path.setAttribute('class', name)
    path.setAttribute('d', d)
    // The contrast test measures drawn words as it measures text.
    if (name === 'lit') path.setAttribute('data-drawn-text', '')
    svg.append(path)
  }
  return h('div', { class: 'dots', 'aria-hidden': 'true' }, svg)
}
