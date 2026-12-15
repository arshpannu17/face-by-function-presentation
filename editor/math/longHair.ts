import { fmt, plot, root, sides, tex, type Curve, type Formula } from './curves'
import { domain } from './notation'

export function longHair(a: number, b: number, style: 'Long Straight' | 'Long Waves'): Curve[] {
  const wavy = style === 'Long Waves'
  const width = a + 1.1
  const height = b + 0.6
  const inner = a - 1.5
  function equation(name: string, family: string, ...lines: string[]): Formula {
    return { name: `${style} · ${name}`, family, depends: ['faceWidth', 'faceHeight'], lines }
  }

  const crown = equation('crown', 'Half ellipse',
    tex`y=${fmt(height)}\sqrt{1-(x/${fmt(width)})^2}`, domain([-width, width]))
  const part = equation('center part', 'Natural log',
    tex`y=${fmt(0.9 * b)}+${fmt(0.2 * b)}\ln(1-|x|/${a})`, domain([-0.9 * a, 0.9 * a]))
  const curves: Curve[] = [
    plot('Hair', 'longCrown', crown, [-width, width], x => height * root(1 - (x / width) ** 2), 240),
    plot('Hair', 'part', part, [-0.9 * a, 0.9 * a], x => b * (0.9 + 0.2 * Math.log(1 - Math.abs(x) / a))),
  ]

  // t runs down the sides, then across each rounded tip.
  const edges = equation('sides', wavy ? 'Sine and quadratic' : 'Line and quadratic',
    tex`y=-${fmt(height)}t`,
    tex`|x|=${fmt(width)}${wavy ? tex`+0.25\sin(4\pi t)` : ''}`,
    tex`|x|=${a}-1.5t^2${wavy ? tex`+0.15\sin(4\pi t)` : ''}`,
    domain([0, 1], 't'))
  const tips = equation('ends', 'Quadratic',
    tex`|x|=${fmt(inner)}+2.6t`, tex`y=-${fmt(height)}-1.2t(1-t)`, domain([0, 1], 't'))
  for (const j of sides) {
    const wave = (t: number) => wavy ? Math.sin(4 * Math.PI * t) : 0
    curves.push(
      { id: `outer${j}`, group: 'Hair', formula: edges, range: [0, 1],
        at: t => [j * (width + 0.25 * wave(t)), -height * t] },
      { id: `inner${j}`, group: 'Hair', formula: edges, range: [0, 1],
        at: t => [j * (a - 1.5 * t ** 2 + 0.15 * wave(t)), -height * t] },
      { id: `tip${j}`, group: 'Hair', formula: tips, range: [0, 1],
        at: t => [j * (inner + 2.6 * t), -height - 1.2 * t * (1 - t)] },
    )
  }
  return curves
}
