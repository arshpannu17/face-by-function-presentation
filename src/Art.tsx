import {useId, useMemo} from 'react'
import {pathData} from '../editor/math/curves'
import {hero, type Design} from './config'
import {portrait, color, colors} from './model'

export function Grid({size=14}:{size?:number}){
  const uid='mask'+useId().replaceAll(':','')
  const ticks=Array.from({length:2*size+1},(_,i)=>i-size)
  return <g className="plane">
    <defs><radialGradient id={uid}><stop stopColor="#fff" offset="0.25"/><stop stopColor="#fff" offset="1" stopOpacity="0"/></radialGradient>
      <mask id={uid+'m'}><circle r={size} fill={`url(#${uid})`}/></mask></defs>
    <g mask={`url(#${uid}m)`}>
      {ticks.map(i=><path key={i} d={`M${i},-${size}V${size} M-${size},${i}H${size}`} stroke={i===0?'#4b4e56':'#1f2024'} strokeWidth={i===0?.023:.013}/>)}
      {ticks.map(i=><path key={i} d={`M${i},-.07v.14M-.07,${i}h.14`} stroke="#80838b" strokeWidth=".025"/>)}
    </g>
  </g>
}

export function Face({design=hero, grid=true, highlight, draw=false}:{design?:Design,grid?:boolean,highlight?:string,draw?:boolean}){
  const curves=useMemo(()=>portrait(design).map(c=>({...c,d:pathData(c)})),[design])
  return <svg viewBox="-8 -8 16 16" className="face" aria-label="Portrait plotted from the editor’s functions" role="img">
    <g transform="scale(1,-1)">
      {grid && <Grid size={8}/>}
      {curves.map((c,i)=>{
        const active=!highlight || highlight===c.group || highlight===c.id || (highlight==='lens' && c.id.startsWith('lens'))
        return <path key={c.id} d={c.d} fill="none" strokeLinecap="round" strokeLinejoin="round"
          className={draw?'trace':''} style={{animationDelay:draw?i*.035+'s':undefined,opacity:active?1:.25}}
          pathLength={1} stroke={highlight&&active?colors.blue:color(c.id,c.group)}
          strokeWidth={highlight&&active?.09:.063}/>
      })}
    </g>
  </svg>
}

