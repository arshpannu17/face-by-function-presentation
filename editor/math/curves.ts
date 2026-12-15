import type { Group, Key } from '../controls'

export type Point = readonly [number, number]
export type Interval = readonly [number, number]

export interface Formula {
  name: string
  family: string
  depends: Key[]
  lines: string[]
}

export interface Curve {
  id: string
  group: Group
  range: Interval
  at: (t: number) => Point
  formula: Formula
  steps?: number
}

export const tex = String.raw
export const fmt = (x: number) => String(Number(x.toFixed(9)))
export const root = (x: number) => Math.sqrt(Math.max(0, x))
export const sides = [-1, 1] as const

export function plot(group: Group, id: string, formula: Formula, range: Interval,
  y: (x: number) => number, steps?: number): Curve {
  return { group, id, formula, range, at: x => [x, y(x)], steps }
}

export function sample(curve: Curve): Point[] {
  const { range: [lo, hi], steps = 160 } = curve
  return Array.from({ length: steps + 1 }, (_, i) =>
    curve.at(i === steps ? hi : lo + (hi - lo) * i / steps))
}

// Paths use Cartesian units. The parent SVG transforms them uniformly.
export function pathData(curve: Curve): string {
  let move = true
  let path = ''
  for (const [x, y] of sample(curve)) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      move = true
      continue
    }
    path += `${move ? 'M' : 'L'}${x.toFixed(5)} ${y.toFixed(5)}`
    move = false
  }
  return path
}
