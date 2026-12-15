import {useLayoutEffect, useRef} from 'react'
import type {gsap} from 'gsap'
import {tex} from '../editor/math/curves'
import type {Scene} from './config'
import {Graph} from './Graph'
import {Eq} from './Math'
import {still} from './model'
import {playStage} from './manim/animate'
import {useTexReady} from './manim/tex'

type Work = [expression:string, tone?:string]
type Investigation = {
  title:string, setup:string, stages:Work[][], captions:string[]
}
const upper:Work=['U(x)=1.52-0.5(x-1.55)^2','blue']
const lower:Work=['L(x)=0.88+0.5(x-1.55)^2','ice']
const lessons = {
  mouth:{
    title:'The slope of a smile',
    setup:'Height 10   ·   Width 3   ·   Smile 0.45   ·   Vertical position 0',
    stages:[
      [['M(x)=0.2x^2-2.6','blue'],[tex`-1.5\le x\le 1.5`,'small']],
      [[tex`M'(x)=0.2(2x)=0.4x`],[tex`M''(x)=0.4(1)=0.4>0`]],
      [[tex`M'(-1.5)=-0.6,\quad M'(1.5)=0.6`,'gold small']],
    ],
    captions:[
      'Both corners sit 0.45 units above the center. The tangent measures their steepness.',
      'The mouth falls on (−1.5, 0) and rises on (0, 1.5). Its minimum is (0, −2.6).',
      'A positive second derivative gives a smile. A negative one gives a frown. At zero, this mouth is flat.',
    ],
  },
  target:{
    title:'Same slope, wider smile',
    setup:'w is half the mouth width. The Smile setting is a.',
    stages:[
      [[tex`M(x)=\frac{a}{w^2}x^2-2.6,\quad |x|\le w`,'blue small'],[tex`M'(w)=\frac{2aw}{w^2}=\frac{2a}{w}`]],
      [[tex`w=1.7:\quad \frac{2(0.45)}{1.7}\approx0.529`,'small']],
      [[tex`a=\frac{0.6(1.7)}{2}=0.51`,'gold']],
    ],
    captions:[
      'The target is a right corner slope of 0.6, even as the mouth gets wider.',
      'At width 3.4, the same Smile setting gives a flatter corner. The dashed curve shows the original smile.',
      'Set Width to 3.40 and Smile to 0.51. The two corner slopes return to −0.6 and +0.6.',
    ],
  },
  lid:{
    title:'The top of the arch',
    setup:'Right eye   ·   Face height 10   ·   Size 1   ·   Spacing 1.55',
    stages:[
      [upper,[tex`0.75\le x\le2.35`,'small']],
      [[tex`U'(x)=-0.5\cdot 2(x-1.55)\cdot 1`,'small'],[tex`=1.55-x`],[tex`U'(1.55)=0,\quad U''(x)=-1`,'small']],
      [[tex`U'(0.75)=0.8,\quad U'(2.35)=-0.8`,'gold small']],
    ],
    captions:[
      'Spacing shifts this downward parabola horizontally while preserving the arch.',
      'At x = 1.55 the slope changes from positive to negative. The maximum height is 1.52.',
      'The lid rises on (0.75, 1.55) and falls on (1.55, 2.35). The corner slopes are opposites.',
    ],
  },
  bounds:{
    title:'Where the lids meet',
    setup:'On [0.75, 2.35], both curves are continuous polynomials.',
    stages:[
      [upper,lower],
      [[tex`\lim_{x\to0.75^+}U(x)=\lim_{x\to0.75^+}L(x)=1.2`,'gold small']],
      [[tex`\lim_{x\to2.35^-}U(x)=\lim_{x\to2.35^-}L(x)=1.2`,'gold small']],
    ],
    captions:[
      'Approach each corner from inside the domain. A gap would leave the eye open.',
      'At the left corner, 0.5(−0.8)² = 0.32. Subtracting it from 1.52 or adding it to 0.88 gives 1.2.',
      'At the right, 0.5(0.8)² also gives 0.32. Both ends close at y = 1.2. Opposite slopes make sharp corners.',
    ],
  },
  gap:{
    title:'Subtract the two lids',
    setup:'The height of a vertical strip is the upper value minus the lower value.',
    stages:[
      [upper,lower],
      [[tex`U(x)-L(x)`,'small'],
       [tex`=1.52-0.5(x-1.55)^2`,'small'],
       [tex`\quad-\big[0.88+0.5(x-1.55)^2\big]`,'small']],
      [[tex`=(1.52-0.88)-(0.5+0.5)(x-1.55)^2`,'compact'],
       [tex`=0.64-(x-1.55)^2`,'gold']],
    ],
    captions:[
      'At the center, x = 1.55. The upper lid is at 1.52 and the lower lid is at 0.88.',
      'Subtract the entire lower equation. Its positive quadratic term becomes negative.',
      'The constants give 0.64. The two negative halves combine to give one negative square.',
    ],
  },
  area:{
    title:'Area inside the eye',
    setup:'Sum the areas of the thin strips from x = 0.75 to x = 2.35.',
    stages:[
      [[tex`A_0=\int_{0.75}^{2.35}\![U(x)-L(x)]\,dx`,'small'],
       [tex`=\int_{0.75}^{2.35}\!\big[0.64-(x-1.55)^2\big]\,dx`,'blue small']],
      [[tex`=\left[0.64(x-1.55)-\frac{(x-1.55)^3}{3}\right]_{0.75}^{2.35}`,'compact']],
      [[tex`=2\left(0.64\cdot0.8-\frac{0.8^3}{3}\right)`,'small'],
       [tex`=\frac{256}{375}\approx0.6827`,'gold']],
    ],
    captions:[
      'The shaded region includes the pupil. At each x, the strip height is the difference we just found.',
      'The power rule changes the square to a cube divided by 3. The endpoints are 0.8 units to either side of the center.',
      'At the bounds, x − 1.55 equals −0.8 and 0.8. The two halves have equal area. Together they cover about 0.6827 square units.',
    ],
  },
  scale:{
    title:'How eye area scales',
    setup:'Size s multiplies both the width and the height of each strip.',
    stages:[
      [[tex`\text{Width:}\quad 1.60\times1.25=2.00`,'small'],
       [tex`\text{Height:}\quad 0.64\times1.25=0.80`,'small']],
      [[tex`\text{Area factor}=1.25\times1.25=1.5625`,'blue small'],
       [tex`A(s)=s\times s\times A_0=s^2 A_0`,'small']],
      [[tex`(1.5625-1)\times100\%=56.25\%`,'gold small'],
       [tex`A(1.25)=1.5625\cdot\frac{256}{375}=\frac{16}{15}`,'small']],
    ],
    captions:[
      'The graph shows the original eye. To predict its dimensions at Size 1.25, multiply each length by 1.25.',
      'Every strip gets 1.25 times as wide and 1.25 times as tall. Multiply those factors to find how much its area grows.',
      'The eye gains 56.25% in area. Rise and run both grow by 25%, so their ratio stays the same. The corner slope is still −0.8.',
    ],
  },
} satisfies Partial<Record<Scene,Investigation>>
export type Lesson = keyof typeof lessons
export function Calculus({scene,step,print}:{scene:Lesson,step:number,print:boolean}){
  const {title,setup,stages,captions}:Investigation=lessons[scene]
  const kind=['mouth','target','lid'].includes(scene)?'Derivatives':scene==='bounds'?'One-sided limits':'Definite integrals'
  const words=useRef<HTMLDivElement>(null)
  const shown=useRef({scene:'',step:-1})
  const running=useRef<gsap.core.Timeline|null>(null)
  const texReady=useTexReady()
  // Each new step writes in, Manim style. Stepping back, reprinting or a late
  // engine load shows the finished equations without replaying them.
  useLayoutEffect(()=>{
    const before=shown.current
    shown.current={scene,step}
    if(!texReady||print||still()||!words.current)return
    if(before.scene===scene&&step<=before.step)return
    running.current?.progress(1).kill()
    const stages=Array.from(words.current.querySelectorAll<HTMLElement>('.build'))
    const from=before.scene===scene?before.step+1:0
    let tl:gsap.core.Timeline|null=null
    for(let i=from;i<=step;i++){
      const next=playStage(stages[i],i>0?stages[i-1]:null,words.current)
      if(tl)tl.add(next,'-=.2')
      else tl=next
    }
    running.current=tl
  },[scene,step,texReady,print])
  useLayoutEffect(()=>()=>{running.current?.progress(1).kill()},[])
  return <div className={'calculus '+scene}>
    <div className="words calculation" key={scene} ref={words}>
      <div className="eyebrow">{kind}</div>
      <h2>{title}</h2>
      <div className="setup">{setup}</div>
      <div className="work">
        {stages.map((lines,i)=><div key={i} className={'build '+(i<=step?'on':'')} aria-hidden={i>step}>
          {lines.map(([expr,tone])=><Eq key={expr} expr={expr} tone={tone}/>)}
        </div>)}
      </div>
      <p className="take" key={step}>{captions[step]}</p>
    </div>
    <div className="plot"><Graph key={scene==='mouth'||scene==='target'?'mouth':'eye'} scene={scene} step={step} print={print}/></div>
  </div>
}
