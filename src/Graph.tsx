import {useId, useLayoutEffect, useRef, useState} from 'react'
import {gsap} from 'gsap'
import {features, still} from './model'
import type {Scene} from './config'
import './graph.css'

const azure = '#62adff'
const ice = '#e6f2fc'
const amber = '#ffb35b'
const base = features()
const fmt = (n:number) => String(+n.toFixed(3)).replace('-', '−')
const rounded = (n:number) => Math.abs(n - +n.toFixed(3)) > 1e-8
const coords = (x:number, y:number) => '(' + fmt(x) + ', ' + fmt(y) + ')'

// Follow the current value when a click interrupts an earlier cue.
export function useTween(target:number, duration=1.32, freeze=false, restart?:string) {
  const [value, setValue] = useState(target)
  const current = useRef({x:target})
  useLayoutEffect(() => {
    const state = current.current
    if (freeze) {
      state.x = target
      setValue(target)
      return
    }
    if (restart) {
      state.x = 0
      setValue(0)
    }
    if (state.x === target) return
    const tween = gsap.to(state, {
      x:target, duration, ease:'power2.inOut',
      onUpdate:() => setValue(state.x),
      onComplete:() => setValue(target),
    })
    return () => {tween.kill()}
  }, [target,duration,freeze,restart])
  return freeze ? target : value
}

type Fn = (x:number) => number
type GraphProps = {scene:Scene, step:number, print?:boolean}
export function Graph({scene, step, print=false}:GraphProps) {
  const id = 'plot'+useId().replace(/\W/g,'')
  const url = (name:string) => 'url(#'+id+name+')'
  const freeze = print || still()
  const aim = scene==='target', mouth = scene==='mouth'||aim, lid = scene==='lid'
  const bounds = scene==='bounds', gap=scene==='gap', area = scene==='area', scale = scene==='scale'
  const movingLimit = bounds && step>0
  const tangent = mouth || lid || (scale&&step===2)
  const arc = (lid || scene==='mouth') && step===1
  const size = useTween(scale && step>0 ? 1.25 : 1, 1.65, freeze)
  const width = useTween(aim && step>0 ? 3.4 : 3, 1.38, freeze)
  const rise = useTween(aim && step===2 ? .51 : .45, 1.24, freeze)
  const trace = useTween(lid || scene==='mouth' ? step-1 : 1, 1.58, freeze)
  const sweep = useTween(1, 1.8, freeze, movingLimit || area ? scene+step : undefined)
  const lowerOpacity = useTween(lid ? .22 : 1, .8, freeze)
  const {upper,lower,mouth:smile} = features(size,width,rise)
  const top = mouth ? smile : upper
  const unit = mouth ? 178 : 285
  const cx = mouth ? 0 : 1.55, cy = mouth ? -2.5 : 1.2
  const X = (x:number) => 400+(x-cx)*unit
  const Y = (y:number) => 280-(y-cy)*unit
  const point = (x:number,y:number) => X(x)+' '+Y(y)
  const w = mouth ? width/2 : .8*size
  const a = cx-w, b = cx+w

  // These are all parabolas. Solving the quadratic Bézier midpoint equation
  // gives the exact editor curve at every point, including the area boundary.
  const arcTo = (f:Fn, l:number, r:number) =>
    ' Q'+point((l+r)/2,2*f((l+r)/2)-(f(l)+f(r))/2)+' '+point(r,f(r))
  const path = (f:Fn, l=a, r=b) => 'M'+point(l,f(l))+arcTo(f,l,r)
  const eye = path(upper)+arcTo(lower,b,a)+'Z'

  const tx = cx+trace*w
  const slope = mouth ? 2*rise*tx/(w*w) : -(tx-cx)/size
  const span = Math.min(125,390-Math.abs(X(tx)-400))
  const angle = -Math.atan(slope)*180/Math.PI
  const left = X(a), right = X(b)
  const frontier = a+2*w*sweep
  const limitX = cx+(step===1 ? -1 : 1)*w*sweep
  const baseline = Y(top(cx))
  const ticks = mouth ? 17.8 : 14.25
  const heading = bounds
    ? ['U(x) = L(x)?', 'x → 0.75⁺', 'x → 2.35⁻'][step]
    : scale ? 'Size '+size.toFixed(2) : gap ? 'U(x) − L(x)' : ['0.75 ≤ x ≤ 2.35', 'Two equal halves', 'A ≈ 0.6827 units²'][step]
  return <svg className="graph measure" viewBox="0 0 800 560" role="img"
    aria-label={mouth?'Mouth parabola with tangent and corner heights':'Right eye with upper and lower eyelids and shared endpoints'}
    data-fixed={freeze}>
    <defs>
      <linearGradient id={id+'axis'}>
        <stop stopColor="#99b6db" stopOpacity="0"/>
        <stop offset=".19" stopColor="#99b6db" stopOpacity=".5"/>
        <stop offset=".5" stopColor="#c9daef" stopOpacity=".75"/>
        <stop offset=".81" stopColor="#99b6db" stopOpacity=".5"/>
        <stop offset="1" stopColor="#99b6db" stopOpacity="0"/>
      </linearGradient>
      <linearGradient id={id+'fill'} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#0066d9" stopOpacity=".72"/>
        <stop offset=".56" stopColor="#0066d9" stopOpacity=".18"/>
        <stop offset="1" stopColor="#0066d9" stopOpacity=".67"/>
      </linearGradient>
      <linearGradient id={id+'gold'}>
        <stop stopColor={amber} stopOpacity=".05"/>
        <stop offset=".22" stopColor={amber}/>
        <stop offset=".78" stopColor={amber}/>
        <stop offset="1" stopColor={amber} stopOpacity=".05"/>
      </linearGradient>
      <clipPath id={id+'scan'}>
        <rect width={area && step===0 ? X(frontier) : 800} height="560"/>
      </clipPath>
    </defs>

    {/* Each range is explicitly offset from y=0. These are measurement marks,
        not axes through an artificial origin. */}
    <path className="axis" pathLength={1} d="M6 280H794 M6 474H794" stroke={url('axis')} strokeWidth="1.55"/>
    <path d={'M400 93V474 M'+left+' '+Y(top(a))+'V474 M'+right+' '+Y(top(b))+'V474'}
      className="registration" fill="none"/>
    <path d={Array.from({length:51},(_,i)=>{
      const x=400+(i-25)*ticks
      return x<35||x>765?'':'M'+x+' 474v-'+(i%5===0?15:6)
    }).join(' ')} stroke={url('axis')} strokeWidth="1.65"/>
    <text x="60" y="266" className="axis-value">y = {fmt(cy)}</text>
    <text x="764" y="509" className="axis-value">x</text>
    {[a,cx,b].map((x,i)=><g key={i}>
      <path d={'M'+X(x)+' 462v21'} stroke={ice} strokeWidth="2"/>
      <text x={X(x)} y="513" fill={ice}>{fmt(x)}</text>
    </g>)}

    {(area||scale||gap)&&<g clipPath={url('scan')}>
      <path className="fill" d={eye} fill={url('fill')}/>
      {((area && step!==2)||scale) && <path className="ordinate" fill="none" stroke={azure}
        d={Array.from({length:31},(_,i)=>{
          const x = a+2*w*(i+1)/32
          return 'M'+point(x,upper(x))+'V'+Y(lower(x))
        }).join(' ')}/>}
      {area && step<2 && <line x1={X(frontier)} x2={X(frontier)}
        y1={Y(upper(frontier))} y2={Y(lower(frontier))} stroke={ice} strokeWidth="3"/>}
    </g>}

    {scale && size>1 && <path d={path(base.upper,.75,2.35)+path(base.lower,.75,2.35)} className="original"/>}
    {aim && width>3 && <path d={path(base.mouth,-1.5,1.5)} className="original"/>}
    <g fill="none" strokeLinecap="round">
      {!mouth && <g opacity={lowerOpacity} stroke={ice}>
        <path className="create" pathLength={1} d={path(lower)} strokeWidth="11" opacity=".08"/>
        <path className="create" pathLength={1} d={path(lower)} strokeWidth="4.4"/>
      </g>}
      <path className="create" pathLength={1} d={path(top)} stroke={azure} strokeWidth="14" opacity=".085"/>
      <path className="create" pathLength={1} d={path(top)} stroke="#0066d9" strokeWidth="6"/>
      <path className="create" pathLength={1} d={path(top)} stroke="#b7dbff" strokeWidth="1.35" opacity=".8"/>
    </g>
    {[a,cx,b].map((x,i)=><circle key={i} cx={X(x)} cy={Y(top(x))} r="6.4" fill={azure} className="pin"/>)}
    <text x="400" y={baseline+(mouth?50:-34)} fill={azure}>{coords(cx,top(cx))}</text>
    {!mouth && !lid && <>
      <circle cx="400" cy={Y(lower(cx))} r="6.4" fill={ice} className="pin"/>
      {!scale && <text x="400" y={Y(lower(cx))+48} fill={ice}>{coords(cx,lower(cx))}</text>}
    </>}
    {mouth && [a,b].map((x,i)=><text key={i} x={X(x)} y={Y(top(x))-78} fill={azure}>
      {coords(x,top(x))}
    </text>)}

    {arc && <g className="callout" fill={ice}>
      <text x={(left+400)/2} y="433">{mouth?'Decreasing':'Increasing'}</text>
      <text x={(right+400)/2} y="433">{mouth?'Increasing':'Decreasing'}</text>
    </g>}
    {aim && <g className="callout">
      <path d={'M'+left+' 433h'+(right-left)+' M'+left+' 425v16 M'+right+' 425v16'}
        stroke={azure} opacity=".65" strokeWidth="1.7"/>
      <text x="400" y="421" fill={azure}>Width {width.toFixed(2)}</text>
    </g>}

    {tangent ? <>
      <g transform={'translate('+point(tx,top(tx))+') rotate('+angle+')'}>
        <rect x={-span} y="-1.9" height="3.8" width={2*span} fill={url('gold')}/>
        <circle r="15" stroke={amber} strokeWidth="1.6" fill={amber} fillOpacity=".12"/>
        <circle className="pin" r="7.4" fill={amber}/>
      </g>
      <text className="slope" x="400" y="61" fill={amber}>
        m {rounded(slope)?'≈':'='} {fmt(slope)}
      </text>
    </> : <text key={heading} x="400" y="61" className="readout callout"
      fill={bounds?amber:azure}>{heading}</text>}

    {bounds && [a,b].map((x,i)=>step>i&&<g key={i}
      opacity={i===step-1?Math.max(0,(sweep-.65)/.35):1}>
      <circle cx={X(x)} cy="280" r="18" stroke={amber} strokeWidth="2" fill="none"/>
      <text x={X(x)} y="202" fill={amber}>{coords(x,cy)}</text>
    </g>)}
    {movingLimit && [upper,lower].map((f,i)=>
      <circle key={i} className="pin" r="7" fill={amber} cx={X(limitX)} cy={Y(f(limitX))}/>)}
    {(gap||area) && <g opacity={area&&step===0?Math.min(1,Math.max(0,(sweep-.5)*4)):1}>
      <path d={'M400 '+baseline+'V'+Y(lower(cx))+' M391 '+baseline+'h18 M391 '+Y(lower(cx))+'h18'}
        stroke={amber} strokeWidth="3"/>
      <text x="450" y="288" fill={amber}>0.64</text>
    </g>}
    {scale&&step<2&&<g>
      <path d={'M400 '+Y(upper(cx))+'V'+Y(lower(cx))+' M'+left+' 438H'+right+' M'+left+' 431v14 M'+right+' 431v14'}
        stroke={amber} strokeWidth="2" fill="none"/>
      <text x="485" y="286" fill={amber}>Height {(size*.64).toFixed(2)}</text>
      <text x="400" y="430" fill={amber}>Width {(size*1.6).toFixed(2)}</text>
    </g>}
    {scale&&step===2 && <text key="gain" className="callout" x="400" y="443" fill={azure}>
      +56.25% area
    </text>}
  </svg>
}
