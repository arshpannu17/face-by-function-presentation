import { longHair } from './longHair'
import type { Hair } from '../controls'
import { fmt, plot, root, sides, tex, type Curve, type Formula, type Interval } from './curves'
import { domain, num, relation, signed } from './notation'

export function hairstyle(a: number, b: number, style: Hair): Curve[] {
  if (style === 'Long Straight' || style === 'Long Waves') return longHair(a, b, style)
  const edge = 0.9 * a
  const range: Interval = [-edge, edge]
  const cap = (x: number) => b * root(1 - (x / a) ** 2)
  const ellipse = tex`E(x)=${b}\sqrt{1-(x/${a})^2}`
  function formula(name: string, family: string, ...lines: string[]): Formula {
    return { name: `${style} · ${name}`, family, depends: ['faceWidth', 'faceHeight'], lines }
  }

  // A quadratic offset vanishes at either end of the top contour.
  function contour(id: string, lift: number) {
    const k = -lift / edge ** 2
    const eq = formula(id, 'Radical and quadratic', ellipse,
      tex`y${relation(k)}E(x)${signed(lift)}${signed(k)}x^2`, domain(range))
    return plot('Hair', id, eq, range, x => cap(x) + lift + k * x ** 2)
  }

  if (style === 'Straight') {
    // Each strand is a shifted logarithm. Its argument is 1 at the part.
    function strand(name: string, start: number, height: number, slope: number) {
      const part = 0.24 * a
      const span: Interval = start < 0 ? [start * a, part] : [part, start * a]
      const base = 0.92 * b
      const gain = height * b
      const intercept = 1 - 0.24 * slope
      const rate = slope / a
      const eq = formula(name, 'Logarithmic',
        tex`y${relation(rate)}${gain === 1 ? '' : fmt(gain)}\ln(${fmt(intercept)}${signed(rate)}x)+${fmt(base)}`, domain(span))
      return plot('Hair', `strand${start}`, eq, span,
        x => gain * Math.log(intercept + rate * x) + base)
    }
    return [
      contour('crown', 0.48),
      strand('left strand', -0.89, 0.41, 0.6),
      strand('inner strand', -0.7, 0.2, 0.68),
      strand('right strand', 0.89, 0.63, -0.8),
    ]
  }

  if (style === 'Curly') {
    const frequency = 10 / a
    const wave = (x: number) => 0.56 + 0.22 * Math.cos(frequency * Math.PI * x)
    const eq = formula('waves', 'Cosine and radical', ellipse,
      tex`W(x)${relation(frequency)}0.56+0.22\cos(${num(frequency)}\pi x)`,
      tex`y=E(x)\pm W(x)\sqrt{1-(x/${fmt(edge)})^2}`, domain(range))
    return sides.map(j => plot('Hair', `wave${j}`, eq, range,
      x => cap(x) + j * root(1 - (x / edge) ** 2) * wave(x), 240))
  }

  // Nine straight segments on the right are reflected to form the left half.
  const step = a / 10
  const nodes = Array.from({ length: 10 }, (_, i) => cap(i * step) + (i % 2 === 0 ? 0.82 : 0))
  const segments = nodes.slice(0, -1).map((y, i) => {
    const slope = (nodes[i + 1] - y) / step
    const intercept = y - slope * i * step
    const line = tex`y${relation(slope, intercept)}${num(slope)}|x|${signed(intercept)}`
    return { slope, intercept, line: tex`{${line}}\allowbreak\quad {${domain([i * step, (i + 1) * step], '|x|')}}` }
  })
  const spikes = formula('peaks', 'Straight segments', ...segments.map(s => s.line))
  return [plot('Hair', 'peaks', spikes, range, x => {
    const { slope, intercept } = segments[Math.min(8, Math.floor(Math.abs(x) / step))]
    return slope * Math.abs(x) + intercept
  }, 18), contour('fringe', -0.65)]
}
