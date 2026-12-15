import { fmt, tex, type Interval } from './curves'

// Keep the original numbers in the evaluators. Only the typeset copy is rounded.
export const num = (value: number) => String(Number(value.toFixed(4)))
export const relation = (...values: number[]) =>
  values.some(value => Math.abs(value - Number(num(value))) > 1e-10) ? tex`\approx ` : '='

export function signed(n: number) {
  if (Number(num(n)) === 0) return ''
  return n > 0 ? '+' + num(n) : num(n)
}

export function domain([lo, hi]: Interval, variable = 'x') {
  return tex`${fmt(lo)}\le ${variable}\le ${fmt(hi)}`
}

// Prefer a short decimal, then an exact small fraction, then a marked approximation.
export function multiple(value: number, variable: string, intercept: number) {
  if (value === 0) return `y=${fmt(intercept)}`
  const sign = value < 0 ? '-' : ''
  const magnitude = Math.abs(value)
  let factor = magnitude === 1 ? '' : num(magnitude)
  let equals = relation(value, intercept)
  if (relation(value) !== '=') {
    for (let d = 2; d <= 300; d++) {
      const n = Math.round(magnitude * d)
      if (Math.abs(n / d - magnitude) < 1e-12) {
        factor = tex`\frac{${n}}{${d}}`
        equals = relation(intercept)
        break
      }
    }
  }
  return `y${equals}${sign}${factor}${variable}${signed(intercept)}`
}
