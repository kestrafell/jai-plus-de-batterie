/**
 * Runs inside the page: what the player can see, from computed styles. Used as an init script.
 * It knows no colour, font or decoration of the theme. A theme that draws words instead of
 * writing them marks the shape with data-drawn-text.
 */
function installMeasures() {
  const pixel = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })
  /** Painted, so that any CSS colour notation can be read. */
  const parse = (color) => {
    pixel.clearRect(0, 0, 1, 1)
    pixel.fillStyle = color
    pixel.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data
    return { rgb: [r, g, b], alpha: a / 255 }
  }
  const over = ({ rgb, alpha }, below) => rgb.map((value, i) => value * alpha + below[i] * (1 - alpha))
  const luminance = (rgb) => {
    const [r, g, b] = rgb.map((value) => value / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const ratio = (a, b) => {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (light + 0.05) / (dark + 0.05)
  }
  const chain = (element) => (element ? [element, ...chain(element.parentElement)] : [])
  /** Text over a picture or a gradient cannot be measured here, which must not pass for a success. */
  const overPicture = (element) => {
    for (const layer of chain(element)) {
      const { backgroundImage, backgroundColor } = getComputedStyle(layer)
      if (backgroundImage !== 'none') return true
      if (parse(backgroundColor).alpha === 1) return false
    }
    return false
  }
  const background = (element) => chain(element).reverse()
    .reduce((below, layer) => over(parse(getComputedStyle(layer).backgroundColor), below), [255, 255, 255])
  const opacity = (element) => chain(element).reduce((product, layer) => product * Number(getComputedStyle(layer).opacity), 1)

  /** Text on screen or a scroll away, without what is only for screen readers. */
  const visibleTexts = () => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    const texts = []
    while (walker.nextNode()) {
      const node = walker.currentNode
      const element = node.parentElement
      if (!node.data.trim() || element.closest('.sr-only, noscript, script, style') || !element.checkVisibility()) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      const rects = [...range.getClientRects()].filter(({ width }) => width > 0)
      if (rects.length > 0) texts.push({ element, rects, words: node.data.trim() })
    }
    return texts
  }

  const SHAPES = 'path, rect, circle, ellipse'
  /** The box of the ink, in the units of the text: without the empty room that a line keeps above and below. */
  const inkBox = (text) => {
    const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(text)
    pixel.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`
    const ink = pixel.measureText(text.textContent)
    const { x, y } = text.getStartPositionOfChar(0)
    return { left: x, right: x + text.getComputedTextLength(), top: y - ink.actualBoundingBoxAscent, bottom: y + ink.actualBoundingBoxDescent }
  }

  /** The lowest contrast of an SVG text: at each point, with what is painted below it, then over it. */
  const svgTextRatio = (text) => {
    const svg = text.ownerSVGElement
    const { left, right, top, bottom } = inkBox(text)
    const toScreen = text.getScreenCTM()
    const { rgb, alpha } = parse(getComputedStyle(text).fill)
    const points = Array.from({ length: 13 * 5 }, (_, i) => ({
      at: new DOMPoint(left + ((right - left) * (i % 13)) / 12, top + ((bottom - top) * Math.floor(i / 13)) / 4).matrixTransform(toScreen),
      around: background(svg),
      ink: null,
    }))
    const write = () => {
      for (const point of points) point.ink ??= over({ rgb, alpha: alpha * opacity(text) }, point.around)
    }
    for (const shape of svg.querySelectorAll(SHAPES)) {
      if (!shape.checkVisibility()) continue
      if (text.compareDocumentPosition(shape) & Node.DOCUMENT_POSITION_FOLLOWING) write()
      const toShape = shape.getScreenCTM().inverse()
      const { fill, stroke, fillOpacity, strokeOpacity } = getComputedStyle(shape)
      const layers = [[fill, fillOpacity, 'isPointInFill'], [stroke, strokeOpacity, 'isPointInStroke']].filter(([paint]) => paint !== 'none')
        .map(([paint, share, covers]) => ({ colour: { rgb: parse(paint).rgb, alpha: parse(paint).alpha * share * opacity(shape) }, covers }))
      for (const point of points) {
        const inShape = point.at.matrixTransform(toShape)
        for (const { colour, covers } of layers) {
          if (!shape[covers](inShape)) continue
          point.around = over(colour, point.around)
          if (point.ink) point.ink = over(colour, point.ink)
        }
      }
    }
    write()
    return Math.min(...points.map(({ ink, around }) => ratio(ink, around)))
  }

  window.measure = {
    /** Each visible text with its lowest contrast. */
    contrasts() {
      const measured = []
      const add = (words, element, colour, behind) => {
        const { rgb, alpha } = parse(colour)
        const seen = { rgb, alpha: alpha * opacity(element) }
        measured.push({ words, ratio: overPicture(element) ? 0 : Math.min(...behind.map((below) => ratio(over(seen, below), below))) })
      }
      for (const { element, words } of visibleTexts()) {
        if (element.ownerSVGElement) measured.push({ words, ratio: overPicture(element.ownerSVGElement) ? 0 : svgTextRatio(element) })
        else add(words, element, getComputedStyle(element).color, [background(element)])
      }
      for (const element of document.querySelectorAll('body *')) {
        if (!element.checkVisibility()) continue
        for (const pseudo of ['::before', '::after']) {
          const { content, color } = getComputedStyle(element, pseudo)
          if (/"[^"]+"/.test(content)) add(`${pseudo} ${content}`, element, color, [background(element)])
        }
      }
      const paint = ({ fill, stroke }) => (fill === 'none' ? stroke : fill)
      for (const drawn of document.querySelectorAll('[data-drawn-text]')) {
        if (!drawn.checkVisibility()) continue
        const svg = drawn.ownerSVGElement
        const others = [...svg.querySelectorAll(SHAPES)].filter((shape) => !shape.matches('[data-drawn-text]'))
          .map((shape) => paint(getComputedStyle(shape))).filter((colour) => colour !== 'none')
        const behind = background(svg)
        add('drawn text', drawn, paint(getComputedStyle(drawn)), [behind, ...others.map((colour) => over(parse(colour), behind))])
      }
      return measured
    },

    /** Smallest text, in pixels. Drawings do not follow the text size. */
    smallestText: () => Math.min(...visibleTexts().filter(({ element }) => !element.ownerSVGElement)
      .map(({ element }) => parseFloat(getComputedStyle(element).fontSize))),

    /** The words that go on to a second line. A line may end after a hyphen. */
    brokenWords() {
      return visibleTexts().flatMap(({ element }) => [...element.childNodes].filter(({ nodeType }) => nodeType === Node.TEXT_NODE).flatMap((node) =>
        [...node.data.matchAll(/[^\s-]+/g)].filter(({ 0: word, index }) => {
          const range = document.createRange()
          range.setStart(node, index)
          range.setEnd(node, index + word.length)
          const tops = [...range.getClientRects()].filter(({ width }) => width > 0).map(({ top }) => top)
          return Math.max(...tops) - Math.min(...tops) > 4
        }).map(([word]) => word)))
    },
    /** Texts out of the screen sideways, out of their painted box, or cut by an ancestor. */
    cutTexts() {
      const cut = visibleTexts().filter(({ element, rects }) => {
        const boxes = chain(element)
          .filter((layer) => {
            const { overflowX, backgroundColor } = getComputedStyle(layer)
            return layer.matches('button, summary') || overflowX !== 'visible' || parse(backgroundColor).alpha > 0
          })
          .filter((layer) => !(layer instanceof SVGElement) && layer !== document.documentElement)
          .map((layer) => layer.getBoundingClientRect())
        boxes.push({ left: 0, right: document.documentElement.clientWidth })
        return rects.some((rect) => boxes.some((box) => rect.left < box.left - 0.5 || rect.right > box.right + 0.5))
      }).map(({ words }) => `text cut: ${words}`)
      const clipped = [...document.querySelectorAll('body *')].filter((element) => {
        const { overflowY } = getComputedStyle(element)
        return element.checkVisibility() && !element.closest('.sr-only') && !(element instanceof SVGElement)
          && ['hidden', 'clip'].includes(overflowY) && element.scrollHeight > element.clientHeight + 1
      }).map((element) => `clipped: ${element.className}`)
      const sideways = [document.documentElement, ...document.querySelectorAll('body *')]
        .filter((element) => element === document.documentElement
          || (element.checkVisibility() && !element.closest('.sr-only') && getComputedStyle(element).overflowX !== 'visible'))
        .filter((element) => element.scrollWidth > element.clientWidth)
        .map((element) => `scrolls sideways: ${element.className || element.tagName}`)
      return [...cut, ...clipped, ...sideways]
    },

    /** Why the focus cannot be seen, or an empty string. */
    hiddenFocus() {
      const element = document.activeElement
      if (element === document.body) return 'no focus'
      // A title only for screen readers has its focus shown by something else on the screen.
      const isOutlined = (candidate) => candidate.checkVisibility() && !candidate.closest('.sr-only')
        && getComputedStyle(candidate).outlineStyle !== 'none'
      const shown = element.matches('.sr-only') ? [...document.querySelectorAll('body *')].find(isOutlined) : element
      if (!shown) return `nothing shows the focus of: ${element.textContent}`
      const { outlineStyle, outlineWidth, outlineColor, outlineOffset } = getComputedStyle(shown)
      const { top, bottom, width } = shown.getBoundingClientRect()
      const name = element.textContent.slice(0, 40)
      if (outlineStyle === 'none' || parseFloat(outlineWidth) < 2) return `no outline: ${name}`
      if (width === 0 || bottom <= 0 || top >= innerHeight) return `off screen: ${name}`
      const around = background(parseFloat(outlineOffset) < 0 ? shown : shown.parentElement)
      return ratio(parse(outlineColor).rgb, around) < 3 ? `faint outline: ${name}` : ''
    },
  }
}

module.exports = { installMeasures }
