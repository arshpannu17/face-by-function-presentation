import type { Values } from '../controls'
import { fmt, plot, root, sides, tex, type Curve, type Formula, type Interval } from './curves'
import { domain, multiple, num, relation, signed } from './notation'

export function eyeGeometry(b: number, v: Values) {
  const { size: s, spacing: d } = v
  return { d, y: 0.24 * b, w: 0.8 * s, h: 0.32 * s, coefficient: 0.5 / s, radius: 0.14 * s }
}

export function eyes(b: number, values: Values): Curve[] {
  const { d, y, w, h, coefficient, radius } = eyeGeometry(b, values)
  const pupils: Formula = {
    name: 'Pupils', family: 'Circles', depends: ['size', 'spacing', 'faceHeight'],
    lines: [tex`(|x|-${d})^2+(y-${fmt(y)})^2=${fmt(radius)}^2`,
      domain([d - radius, d + radius], '|x|')],
  }

  return [1, -1].flatMap(j => {
    const c = j * d
    const range: Interval = [c - w, c + w]
    const square = `(x${signed(-c)})^2`
    const lids: Formula = {
      name: `${j === 1 ? 'Right' : 'Left'} eye · upper and lower`, family: 'Quadratic',
      depends: ['size', 'spacing', 'faceHeight'],
      lines: [multiple(-coefficient, square, y + h), multiple(coefficient, square, y - h), domain(range)],
    }
    const pupil: Curve = {
      id: `pupil${j}`, group: 'Eyes', formula: pupils, range: [0, 2 * Math.PI],
      at: t => [c + radius * Math.cos(t), y + radius * Math.sin(t)],
    }
    return [...[1, -1].map(sign => plot('Eyes', `lid${j}:${sign}`, lids, range, x => {
      const u = x - c
      return y + sign * (h - coefficient * u ** 2)
    })), pupil]
  })
}

export function brows(b: number, { browSpacing: d, thickness: n }: Values) {
  const halfWidth = 0.82
  const heights = Array.from({ length: n }, (_, i) => 0.24 * b + 0.8 + 0.05 * (i - (n - 1) / 2))
  const formula: Formula = {
    name: 'Eyebrow arches', family: 'Exponential',
    depends: ['thickness', 'browSpacing', 'faceHeight'],
    lines: [
      tex`y=0.25e^{-(|x|-${d})^2}+${n === 1 ? fmt(heights[0]) : 'k'}`,
      ...(n === 1 ? [] : [tex`k\in\{${heights.map(fmt).join(tex`,\allowbreak `)}\}`]),
      domain([d - halfWidth, d + halfWidth], '|x|'),
    ],
  }
  return sides.flatMap(j => heights.map((height, i) => {
    const c = j * d
    return plot('Eyebrows', `brow${j}:${i}`, formula, [c - halfWidth, c + halfWidth],
      x => 0.25 * Math.exp(-((x - c) ** 2)) + height)
  }))
}

export function nose(b: number, { noseWidth, noseHeight }: Values) {
  const w = noseWidth / 2
  const range: Interval = [-w, w]
  const y = -0.23 * b
  const peak = y + noseHeight
  const slope = -noseHeight / w
  const edge: Formula = {
    name: 'Nose sides', family: 'Absolute value', depends: ['noseWidth', 'noseHeight', 'faceHeight'],
    lines: [multiple(slope, '|x|', peak), domain(range)],
  }
  const base: Formula = {
    name: 'Nose base', family: 'Constant', depends: ['noseWidth', 'faceHeight'],
    lines: [tex`y=${fmt(y)}`, domain(range)],
  }
  return [plot('Nose', 'sides', edge, range, x => slope * Math.abs(x) + peak, 2),
    plot('Nose', 'base', base, range, () => y, 1)]
}

export function ears(a: number, b: number, { earSize: r, earPosition: p }: Values): Curve[] {
  const offset = a * root(1 - (p / b) ** 2) - 0.12
  const range: Interval = [p - r, p + r]
  const square = p === 0 ? 'y^2' : `(y${signed(-p)})^2`
  const formula: Formula = {
    name: 'Ears', family: 'Semicircles',
    depends: ['earSize', 'earPosition', 'faceWidth'],
    lines: [tex`|x|${relation(offset)}${num(offset)}+\sqrt{${fmt(r ** 2)}-${square}}`,
      domain(range, 'y')],
  }
  if (p !== 0) formula.depends.push('faceHeight')
  return sides.map(j => ({
    group: 'Ears', id: `ear${j}`, formula, range,
    at: y => [j * (offset + root(r * r - (y - p) ** 2)), y],
  }))
}
