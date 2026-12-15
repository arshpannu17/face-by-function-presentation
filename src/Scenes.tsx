import {Motivation} from './Motivation'
import {Face} from './Art'
import {project,hero,gallery,referenceDesign,type Frame} from './config'
import {Calculus} from './Calculus'
import {portrait,still} from './model'
import {useLayoutEffect,useState} from 'react'
import {gsap} from 'gsap'

// Manim's ValueTracker: a result counts up from zero instead of appearing.
function Count({to,digits,prefix='',suffix=''}:{to:number,digits:number,prefix?:string,suffix?:string}){
  const fixed=still()||document.documentElement.classList.contains('printing')
  const [value,setValue]=useState(fixed?to:0)
  useLayoutEffect(()=>{
    if(fixed)return
    const state={x:0}
    const tween=gsap.to(state,{x:to,duration:1.7,delay:.3,ease:'power3.out',onUpdate:()=>setValue(state.x)})
    return ()=>{tween.kill()}
  },[to,fixed])
  return <>{prefix}{value.toFixed(digits)}{suffix}</>
}

// A family of sine curves draws across the foot of the opening title.
const waves=Array.from({length:19},(_,i)=>Array.from({length:241},(_,j)=>{
  const x=j/240
  const y=130+(.54+.46*Math.cos(Math.PI*2*x))*(92-i*1.3)*Math.sin(x*8+.084*i-.62)
  return (j?'L':'M')+(x*1600).toFixed(1)+' '+y.toFixed(1)
}).join(' '))

function Title({link=false}:{link?:boolean}){
  return <div className={link?'titleCard website':'titleCard opening'}>
    {!link&&<svg className="waves" viewBox="0 0 1600 260" fill="none" aria-hidden="true">
      {waves.map((d,i)=><path key={i} d={d} pathLength={1} stroke="currentColor"
        strokeWidth={i===0?3:1.45} opacity={1-i*.048} style={{animationDelay:i*.042+'s'}}/>)}
    </svg>}
    <div className="titleText">
      {!link&&<div className="eyebrow">{project.course}</div>}
      <h1>Face by <em>Function</em></h1>
      {link?<a href={project.url} target="_blank" rel="noopener noreferrer">{new URL(project.url).hostname}</a>:<>
        <p>Calculus Art — Create a Mathematical Masterpiece</p>
        <div className="authors">{project.members.join('   &   ')}</div>
      </>}
    </div>
  </div>
}

function Flat({frame}:{frame:Frame}){
  const {scene,step}=frame
  if(scene==='title'||scene==='website')return null
  if(scene==='photo'||scene==='compare')return <div className="pair">
    <img src={project.photo} alt="Reference photograph"/>
    {scene==='compare'&&<div className="crop"><img src={project.screenshot} alt="Manually plotted portrait"/></div>}
  </div>
  if(scene==='limitations')return <div className="lineup">{gallery.map((design,i)=>
    <Face key={i} design={design} grid={false}/>)}</div>
  if(scene==='layers')return <div className="separate">
    {['Face','Hair','Eyes','Mouth','Accessories'].map(group=><Face key={group} design={referenceDesign} grid={false} highlight={group}/>)}
  </div>
  const design={...hero,settings:{mouthWidth:3.4,smile:.51,size:step||scene==='significance'?1.25:1}}
  return <div className="stillFace"><Face design={design} draw/></div>
}

function Words({frame}:{frame:Frame}){
  const {scene,step}=frame
  switch(scene){
    case 'title':case 'website':return <Title link={scene==='website'}/>
    case 'photo':return <div className="labels"><div>Reference photograph</div></div>
    case 'layers':return <div className="legend">{portrait(referenceDesign).length} curves <span>·</span> One portrait</div>
    case 'compare':return <div className="labels both">
      <div>Reference photograph</div>
      <div>Manually plotted portrait</div>
    </div>
    case 'findings':return <div key={step} className="result">
      <div className="eyebrow">Findings</div>
      <strong className={step?'blue':'gold'}>{step?<Count to={56.25} digits={2} prefix="+" suffix="%"/>:<Count to={.6} digits={2}/>}</strong>
      <h2>{step?'More eye area':'Same corner slope'}</h2>
      <p>{step?'Limits confirm that the lids meet. Integration shows how much extra area a 25% increase in both dimensions creates.':'The derivative gave us a precise setting. Raising Smile from 0.45 to 0.51 kept the corner slope fixed as we widened the mouth from 3.00 to 3.40.'}</p>
    </div>
    case 'significance':return <div className="result meaning">
      <div className="eyebrow">Significance</div>
      <h2>Designing from<br/>a target</h2>
      <p>A character designer can choose a corner angle or eye area first, then use calculus to find the slider setting.</p>
      <p>Reusing the same curves lets us change one feature while keeping the rest of the portrait intact.</p>
    </div>
    case 'limitations':return <div className="closing">
      <div className="eyebrow">Limitations</div>
      <h2>Many portraits, one simplified model</h2>
      <p>We fit each portrait by hand. A small set of mostly symmetric curves misses subtle differences between the two sides of a real face.</p>
    </div>
  }
}

export function Scene({frame,flat=false,print=false}:{frame:Frame,flat?:boolean,print?:boolean}){
  const {scene,step}=frame
  switch(scene){
    case 'motivation':return <div className="words"><Motivation flat={flat}/></div>
    case 'title':case 'photo':case 'layers':case 'compare':case 'website':
    case 'findings':case 'significance':case 'limitations':
      return <>
        {flat&&<Flat frame={frame}/>}
        <div className="words" key={scene}><Words frame={frame}/></div>
      </>
    default:return <Calculus {...{scene,step,print}}/>
  }
}
