import type { Accessory, Values } from '../controls'
import { fmt, plot, root, sides, tex, type Curve, type Formula, type Interval } from './curves'
import { eyeGeometry } from './features'
import { domain, multiple, num, relation } from './notation'

const fullTurn = tex`0\le t\le 2\pi`

export function accessories(a: number, b: number, values: Values, item: Accessory): Curve[] {
  switch (item) {
    case 'Glasses': {
      const { d, y } = eyeGeometry(b, values)
      const R = 1.23
      const S = 0.78
      const gap = d - R
      const range: Interval = [-gap, gap]
      const peak = y + 0.4 * gap
      const coefficient = -0.4 / gap
      const lenses: Formula = {
        name: 'Glasses · lenses', family: 'Ellipses',
        depends: ['spacing', 'faceHeight'],
        lines: [tex`x=\pm ${d}+${fmt(R)}\cos t`,
          tex`y${relation(S)}${fmt(y)}+${num(S)}\sin t`, fullTurn],
      }
      const bridge: Formula = {
        name: 'Glasses · bridge', family: 'Quadratic',
        depends: ['spacing', 'faceHeight'],
        lines: [multiple(coefficient, 'x^2', peak), domain(range)],
      }
      return [...sides.map((j): Curve => ({
        group: 'Accessories', id: `lens${j}`, formula: lenses, range: [0, 2 * Math.PI],
        at: t => [j * d + R * Math.cos(t), y + S * Math.sin(t)],
      })), plot('Accessories', 'bridge', bridge, range, x => coefficient * x ** 2 + peak)]
    }
    case 'Hat': {
      const inner = 0.5 * a
      const outer = 0.66 * a
      const top = b + 1
      const base = 0.78 * b
      const slope = (base - top) / (outer - inner)
      const intercept = top - slope * inner
      const band = outer + 0.36 / slope
      const hat: Formula = {
        name: 'Hat · top, sides and band', family: 'Straight lines', depends: ['faceWidth', 'faceHeight'],
        lines: [`y=${fmt(top)}`, domain([-inner, inner]),
          multiple(slope, '|x|', intercept), domain([inner, outer], '|x|'),
          `y=${fmt(base + 0.36)}`,
          relation(band) === '=' ? tex`|x|\le ${num(band)}` : tex`|x|\le r,\quad r\approx ${num(band)}`],
      }
      const brim: Formula = {
        name: 'Hat · brim', family: 'Ellipse', depends: ['faceWidth', 'faceHeight'],
        lines: [tex`x=${fmt(0.94 * a)}\cos t`, tex`y=${fmt(base)}+0.16\sin t`, fullTurn],
      }
      return [
        ...sides.map(j => plot('Accessories', `hatSide${j}`, hat,
          j === -1 ? [-outer, -inner] : [inner, outer],
          x => slope * Math.abs(x) + intercept, 1)),
        plot('Accessories', 'hatTop', hat, [-inner, inner], () => top, 1),
        plot('Accessories', 'hatBand', hat, [-band, band], () => base + 0.36, 1),
        { group: 'Accessories', id: 'brim', formula: brim, range: [0, Math.PI * 2],
          at: t => [0.94 * a * Math.cos(t), base + 0.16 * Math.sin(t)] },
      ]
    }
    case 'Mustache': {
      const y = -0.35 * b
      const range: Interval = [-1.35, 1.35]
      const eq: Formula = {
        name: 'Mustache · upper and lower', family: 'Sine', depends: ['faceHeight'],
        lines: [tex`u=\frac{\pi |x|}{1.35}`, tex`y=${fmt(y)}+0.12\sin(2u)\pm0.21\sin u`, domain(range)],
      }
      return sides.map(j => plot('Accessories', `mustache${j}`, eq, range, x => {
        const u = Math.PI * Math.abs(x) / 1.35
        return y + 0.12 * Math.sin(2 * u) + j * 0.21 * Math.sin(u)
      }))
    }
    case 'Beard': {
      const edge = 0.9 * a
      const range: Interval = [-edge, edge]
      const eq: Formula = {
        name: 'Beard · inner and outer', family: 'Radical and quadratic', depends: ['faceWidth', 'faceHeight'],
        lines: [tex`B(x)=-${b}\sqrt{1-(x/${a})^2}`,
          tex`y${relation(1.32 / edge ** 2)}B(x)+1.32-${num(1.32 / edge ** 2)}x^2`,
          tex`y${relation(0.52 / edge ** 2)}B(x)-0.52+${num(0.52 / edge ** 2)}x^2`, domain(range)],
      }
      return [1.32, -0.52].map(lift => plot('Accessories', `beard${lift}`, eq, range,
        x => -b * root(1 - (x / a) ** 2) + lift - lift / edge ** 2 * x ** 2))
    }
  }
}
