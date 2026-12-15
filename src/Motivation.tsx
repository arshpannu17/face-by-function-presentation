import {useLayoutEffect,useRef} from 'react'
import {gsap} from 'gsap'
import {features} from './model'

const halfWidth=1.5
const unit=180
const smile=features(1,2*halfWidth,.45).mouth
const rise=smile(halfWidth)-smile(0)

// The quadratic Bézier has its midpoint at the fixed center of the mouth.
function curve(height:number){
  const end=-unit*height
  const x=unit*halfWidth
  return `M${-x} ${end} Q0 ${-end} ${x} ${end}`
}

export function Motivation({flat}:{flat:boolean}){
  const mouth=useRef<SVGPathElement>(null)
  const corners=useRef<SVGGElement>(null)
  const value=useRef<SVGTextElement>(null)
  useLayoutEffect(()=>{
    const state={height:flat?rise:-rise}
    function paint(){
      const h=Math.round(state.height*100)/100
      mouth.current!.setAttribute('d',curve(h))
      corners.current!.setAttribute('transform',`translate(0 ${-unit*h})`)
      value.current!.textContent=`Smile = ${h<0?'−':''}${Math.abs(h).toFixed(2)}`
    }
    paint()
    if(flat)return
    const animation=gsap.timeline({onUpdate:paint,delay:1.5})
      .to(state,{height:0,duration:3,ease:'power1.inOut'})
      .to(state,{height:rise,duration:3,ease:'power1.inOut'},'+=1')
    return ()=>{animation.kill()}
  },[flat])

  return <div className="motivation">
    <div className="eyebrow">Problem and motivation</div>
    <h2>How can mathematical functions and calculus be used to generate customizable facial artwork and <em>precisely control</em> its geometric properties?</h2>
    <div className="example">
      <p>In <strong>parametric digital art</strong>, changing a number in an equation changes the shape it draws.</p>
      <p>We can turn a frown into a smile while keeping the mouth the same width.</p>
    </div>
    <svg viewBox="-320 -130 640 330" role="img" aria-label="As the Smile setting rises from negative 0.45 to positive 0.45, both corners rise while the width and center stay fixed.">
      <path d="M-270 -110V110 M270 -110V110 M-290 0H290" stroke="#375678" strokeDasharray="5 8" strokeWidth="2"/>
      {[-1,-.75,-.5,-.25,0,.25,.5,.75,1].map(t=>
        <path key={t} d={curve(t*rise)} fill="none" stroke="var(--brand)" strokeWidth="2" opacity=".47"/>)}
      <path ref={mouth} fill="none" stroke="var(--azure)" strokeWidth="8" strokeLinecap="round"/>
      <circle r="8" fill="white"/>
      <g ref={corners} fill="var(--amber)"><circle cx="-270" r="10"/><circle cx="270" r="10"/></g>
      <text ref={value} y="174" textAnchor="middle" fill="var(--paper)"/>
    </svg>
  </div>
}
