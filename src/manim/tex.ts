import {useSyncExternalStore} from 'react'

// The engine loads once, in the background, while the opening slides play.
type Render = (expr: string) => string
let renderer: Render | null = null
const listeners = new Set<() => void>()
const cache = new Map<string, string>()
export const ready = import('./engine').then(m => {
  renderer = m.render
  listeners.forEach(f => f())
}).catch(() => {})

export function useTexReady() {
  return useSyncExternalStore(f => (listeners.add(f), () => listeners.delete(f)), () => renderer !== null)
}
export function svgFor(expr: string): string | null {
  if (!renderer) return null
  let svg = cache.get(expr)
  if (svg === undefined) {
    try { svg = renderer(expr) } catch { svg = '' }
    cache.set(expr, svg)
  }
  return svg || null
}
