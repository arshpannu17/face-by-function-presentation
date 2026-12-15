import { eyes, brows, nose, ears } from './features'
import { hairstyle } from './hair'
import { accessories } from './accessories'
import type { Accessory, Hair, Values } from '../controls'
import { fmt, plot, root, sides, tex, type Curve, type Formula, type Interval } from './curves'
import { domain, multiple } from './notation'

function face(a: number, b: number) {
  const range: Interval = [-a, a]
  const outline: Formula = {
    name: 'Face', family: 'Ellipse', depends: ['faceWidth', 'faceHeight'],
    lines: [tex`\frac{x^2}{${fmt(a ** 2)}}+\frac{y^2}{${fmt(b ** 2)}}=1`, domain(range)],
  }
  return sides.map(j => plot('Face', `face${j}`, outline, range,
    x => j * b * root(1 - (x / a) ** 2), 240))
}

function mouth(b: number, { mouthWidth, smile, vertical }: Values) {
  const w = mouthWidth / 2
  const range: Interval = [-w, w]
  const coefficient = smile / w ** 2
  const center = -0.52 * b + vertical
  return plot('Mouth', 'mouth', {
    name: 'Mouth', family: smile === 0 ? 'Constant' : 'Quadratic',
    depends: ['mouthWidth', 'smile', 'vertical', 'faceHeight'],
    lines: [multiple(coefficient, 'x^2', center), domain(range)],
  }, range, x => coefficient * x ** 2 + center)
}

export function buildCurves(values: Values, hair: Hair | null = null, items: Accessory[] = []): Curve[] {
  const a = values.faceWidth / 2
  const b = values.faceHeight / 2
  return [...face(a, b), ...eyes(b, values), ...brows(b, values),
    ...nose(b, values), mouth(b, values), ...ears(a, b, values),
    ...(hair ? hairstyle(a, b, hair) : []),
    ...items.flatMap(item => accessories(a, b, values, item))]
}
