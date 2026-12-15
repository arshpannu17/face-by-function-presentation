import { defaults } from '../editor/controls'
import { buildCurves } from '../editor/math/models'
import { pathData } from '../editor/math/curves'
import { hero, type Design } from './config'

export const colors = {ink:'#eef5ff', blue:'#0066d9', gold:'#ffb35b', dim:'#7494bc'}
export function portrait(design:Design=hero){
  return buildCurves({...defaults, ...design.settings},design.hair,design.items)
}
export const original = portrait()
export const paths = original.map(c=>({...c,d:pathData(c)}))
export function color(id:string,group:string) {
  if (group==='Mouth') return colors.blue
  if (group==='Accessories') return colors.gold
  if (group==='Hair') return colors.blue
  return id.startsWith('pupil') ? colors.blue : colors.ink
}
export function features(size=1, width=3, smile=.45) {
  const curves = buildCurves({...defaults, size, mouthWidth:width, smile})
  const fn = (id:string) => {
    const curve=curves.find(c=>c.id===id)!
    return (x:number)=>curve.at(x)[1]
  }
  return {upper:fn('lid1:1'),lower:fn('lid1:-1'),mouth:fn('mouth')}
}
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const still = () => reduced() || new URLSearchParams(location.search).has('still')

