// Manim-style moves for equations rendered by ./engine (one <path> per glyph).
//   write:              trace each glyph's outline, then fill it (Manim's Write)
//   transformFromCopy:  glyphs shared with an earlier line fly into the new one
//   circumscribe:       draw a box around a result, then let it fade
import {gsap} from 'gsap'

type Glyph = SVGGraphicsElement
const NS = 'http://www.w3.org/2000/svg'

export function glyphs(root: Element): Glyph[] {
  return Array.from(root.querySelectorAll<Glyph>('svg.mjx path[data-c], svg.mjx rect'))
}
const key = (g: Glyph) => g.tagName === 'rect' ? 'rect' : 'c' + g.getAttribute('data-c')

export function hide(list: Glyph[]) {
  for (const g of list) g.style.opacity = '0'
}
function settle(list: Glyph[]) {
  for (const g of list) g.removeAttribute('style')
}

// Outline first, then fill, staggered left to right like Manim's lag_ratio.
export function write(list: Glyph[]) {
  const tl = gsap.timeline({onComplete: () => settle(list)})
  if (!list.length) return tl
  const each = .62
  const total = Math.min(1.9, Math.max(.9, .45 + .05 * list.length))
  const lag = list.length > 1 ? (total - each) / (list.length - 1) : 0
  list.forEach((g, i) => {
    const at = i * lag
    if (g.tagName === 'rect') {
      gsap.set(g, {opacity: 1, transformBox: 'fill-box', transformOrigin: '0% 50%', scaleX: 0})
      tl.to(g, {scaleX: 1, duration: each, ease: 'power2.inOut'}, at)
      return
    }
    let length = 0
    try { length = (g as SVGPathElement).getTotalLength() } catch { /* not measurable */ }
    if (!length) {
      tl.fromTo(g, {opacity: 0}, {opacity: 1, duration: each}, at)
      return
    }
    gsap.set(g, {opacity: 1, fillOpacity: 0, strokeWidth: 26, strokeDasharray: length, strokeDashoffset: length})
    tl.to(g, {strokeDashoffset: 0, duration: each * .7, ease: 'power1.inOut'}, at)
      .to(g, {fillOpacity: 1, strokeWidth: 0, duration: each * .45, ease: 'power1.out'}, at + each * .55)
  })
  return tl
}

// Longest common subsequence of glyph keys keeps matches in reading order,
// so shared symbols move together instead of crossing each other.
function match(from: Glyph[], to: Glyph[]): [Glyph, Glyph][] {
  const a = from.map(key), b = to.map(key)
  const table = Array.from({length: a.length + 1}, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
  const pairs: [Glyph, Glyph][] = []
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) pairs.push([from[i++], to[j++]])
    else if (table[i + 1][j] >= table[i][j + 1]) i++
    else j++
  }
  return pairs
}

// The stage is scaled to fit the window. Work in the container's own pixels.
function frame(container: HTMLElement) {
  const box = container.getBoundingClientRect()
  const zoom = box.width / container.offsetWidth || 1
  return {box, zoom}
}
function overlay(container: HTMLElement) {
  const layer = document.createElement('div')
  layer.className = 'manim-layer'
  container.appendChild(layer)
  return layer
}

// A copy of each shared glyph travels from the earlier line to its place in
// the new line and changes color on the way. The rest of the new line writes in.
export function transformFromCopy(from: Glyph[], to: Glyph[], container: HTMLElement) {
  const pairs = match(from, to)
  const moved = new Set(pairs.map(([, t]) => t))
  const tl = gsap.timeline()
  if (!pairs.length) return {tl, moved}
  const {box, zoom} = frame(container)
  const layer = overlay(container)
  pairs.forEach(([s, t], i) => {
    const m = s.getScreenCTM(), sr = s.getBoundingClientRect(), tr = t.getBoundingClientRect()
    if (!m || !sr.width || !tr.width) { moved.delete(t); return }
    const copy = document.createElementNS(NS, 'svg')
    Object.assign(copy.style, {
      position: 'absolute', overflow: 'visible', transformOrigin: '0 0',
      left: (sr.left - box.left) / zoom + 'px', top: (sr.top - box.top) / zoom + 'px',
      width: sr.width / zoom + 'px', height: sr.height / zoom + 'px',
    })
    const shape = s.cloneNode() as Glyph
    shape.removeAttribute('style')
    shape.setAttribute('transform', `matrix(${m.a / zoom} ${m.b / zoom} ${m.c / zoom} ${m.d / zoom} ${(m.e - sr.left) / zoom} ${(m.f - sr.top) / zoom})`)
    shape.setAttribute('fill', getComputedStyle(s).color)
    copy.appendChild(shape)
    layer.appendChild(copy)
    const scale = tr.width / sr.width
    const at = i * Math.min(.035, .5 / pairs.length)
    tl.to(copy, {x: (tr.left - sr.left) / zoom, y: (tr.top - sr.top) / zoom, scale, duration: 1.05, ease: 'power3.inOut'}, at)
      .to(shape, {attr: {fill: getComputedStyle(t).color}, duration: 1.05}, at)
      .add(() => { t.style.opacity = '1'; copy.remove() }, at + 1.05)
  })
  tl.add(() => layer.remove())
  return {tl, moved}
}

// Manim's Circumscribe: a box traces around the result, holds, then fades.
export function circumscribe(target: HTMLElement, container: HTMLElement, color: string) {
  const {box, zoom} = frame(container)
  const r = target.querySelector('svg.mjx')?.getBoundingClientRect() ?? target.getBoundingClientRect()
  const pad = 13
  const w = r.width / zoom + 2 * pad, h = r.height / zoom + 2 * pad
  const layer = overlay(container)
  const ring = document.createElementNS(NS, 'svg')
  Object.assign(ring.style, {
    position: 'absolute', overflow: 'visible',
    left: (r.left - box.left) / zoom - pad + 'px', top: (r.top - box.top) / zoom - pad + 'px',
    width: w + 'px', height: h + 'px',
  })
  const rect = document.createElementNS(NS, 'rect')
  const perimeter = 2 * (w + h)
  for (const [k, v] of Object.entries({width: w, height: h, rx: 10, fill: 'none', stroke: color, 'stroke-width': 2.2,
    'stroke-dasharray': perimeter, 'stroke-dashoffset': perimeter}))
    rect.setAttribute(k, String(v))
  ring.appendChild(rect)
  layer.appendChild(ring)
  return gsap.timeline({onComplete: () => layer.remove()})
    .to(rect, {attr: {'stroke-dashoffset': 0}, duration: .7, ease: 'power2.inOut'})
    .to(ring, {opacity: 0, duration: .55}, '+=.6')
}

// One build step of a derivation: carry shared symbols down from the previous
// step, write the rest, add a glow while writing, and circle any gold result.
export function playStage(stage: HTMLElement, previous: HTMLElement | null, container: HTMLElement) {
  const targets = glyphs(stage)
  hide(targets)
  const lines = Array.from(stage.querySelectorAll<HTMLElement>('.eq'))
  lines.forEach(l => l.classList.add('writing'))
  const tl = gsap.timeline({onComplete: () => lines.forEach(l => l.classList.remove('writing'))})
  const carried = previous ? transformFromCopy(glyphs(previous), targets, container) : null
  if (carried) tl.add(carried.tl, 0)
  tl.add(write(targets.filter(g => !carried?.moved.has(g))), carried?.moved.size ? .18 : 0)
  for (const line of lines.filter(l => l.classList.contains('gold')))
    tl.add(circumscribe(line, container, getComputedStyle(line).color), '-=.15')
  return tl
}
