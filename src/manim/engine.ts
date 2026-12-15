// TeX to SVG with every glyph as its own <path>, so strokes can be traced.
// Loaded lazily (see tex.ts) because it is only needed on the calculus slides.
import {mathjax} from 'mathjax-full/js/mathjax.js'
import {TeX} from 'mathjax-full/js/input/tex.js'
import {SVG} from 'mathjax-full/js/output/svg.js'
import {liteAdaptor} from 'mathjax-full/js/adaptors/liteAdaptor.js'
import {RegisterHTMLHandler} from 'mathjax-full/js/handlers/html.js'
import 'mathjax-full/js/input/tex/base/BaseConfiguration.js'
import 'mathjax-full/js/input/tex/ams/AmsConfiguration.js'

const adaptor = liteAdaptor()
RegisterHTMLHandler(adaptor)
const doc = mathjax.document('', {
  InputJax: new TeX({packages: ['base', 'ams']}),
  OutputJax: new SVG({fontCache: 'none'}),
})

// Size in em from the viewBox (1000 units per em), not in ex of the page font.
export function render(expr: string): string {
  const svg = adaptor.firstChild(doc.convert(expr, {display: true}) as any) as any
  const [, minY, w, h] = adaptor.getAttribute(svg, 'viewBox').split(' ').map(Number)
  adaptor.setAttribute(svg, 'width', (w / 1000).toFixed(3) + 'em')
  adaptor.setAttribute(svg, 'height', (h / 1000).toFixed(3) + 'em')
  adaptor.setAttribute(svg, 'style', 'vertical-align:' + (-(h + minY) / 1000).toFixed(3) + 'em')
  adaptor.setAttribute(svg, 'class', 'mjx')
  adaptor.setAttribute(svg, 'aria-hidden', 'true')
  return adaptor.outerHTML(svg)
}
