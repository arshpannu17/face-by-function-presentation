import * as T from 'three'
import {gsap} from 'gsap'
import {projection} from './projection'
import {probes} from './tracing'
import {backdrop} from './studio'
import {studioReflections} from './hardware'
import {lens} from './lens'
import {collection, finale, instrument, origin, references, strips, type Pose} from './actors'
import {referenceDesign,type Frame} from '../config'

const focal=1480
const field=2*Math.atan(450/focal)*180/Math.PI
const math=(frame:Frame)=>frame.section===3||frame.section===4
const mouth=(frame:Frame)=>frame.scene==='mouth'||frame.scene==='target'

// Anchor the projected centerline to the SVG at the end of a camera flight.
function analysis(isMouth:boolean):Pose{
  return {...origin,drift:0,focus:1,graph:1,copy:1,
    x:isMouth?0:1.55,y:isMouth?-2.5:1.2,smile:+isMouth,eye:+!isMouth,
    distance:focal/((isMouth?178:285)*870/800),pan:335,tilt:24.5}
}
function shot(f:Frame):Pose {
  const {scene,step}=f
  const base={...origin,copy:1}
  switch(scene){
    case 'title':case 'motivation':case 'website':return {...base,hide:1,drift:0}
    case 'layers':return {...base,distance:29.6,yaw:-.18,pitch:.095,tilt:-45}
    case 'photo':case 'compare':{
      const pair=+(scene==='compare')
      return {...base,x:-32,ref:1,hide:1,distance:pair?29:25,
        pitch:.018,tilt:-18,yaw:pair?0:.19,pair,scan:pair,drift:.38}
    }
    case 'findings':return {...base,pan:335,distance:26,yaw:step?-.24:.23,pitch:.115,adjust:1,enlarge:step}
    case 'significance':return {...base,pan:358,distance:35,yaw:.72,pitch:.20,open:.77,adjust:1,enlarge:1}
    case 'limitations':return {...base,hide:1,distance:68,fan:1,tilt:-152,pitch:.09}
    case 'exit':return {...base,hide:1,open:1,grin:1,exit:1,seal:1,y:-.2,distance:19.5,yaw:-.34,pitch:.07,pan:330,tilt:-20}
    default:return analysis(mouth(f))
  }
}

export function direct(canvas:HTMLCanvasElement, stage:HTMLElement, fallback:()=>void){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
  const renderer=gl?new T.WebGLRenderer({canvas,context:gl,antialias:true}):projection(canvas)
  stage.dataset.renderer=gl?'webgl':'projection'
  const camera=new T.PerspectiveCamera(field,16/9,.05,230)
  const scene=new T.Scene()
  if(renderer instanceof T.WebGLRenderer)studioReflections(renderer)
  const post=renderer instanceof T.WebGLRenderer?lens(renderer,scene,camera):null
  const {moving,sky,ground}=backdrop(scene)
  const hero=instrument(scene), model=instrument(scene,referenceDesign), reference=references(scene,fallback)
  const gallery=collection(scene), integral=strips(scene), probe=probes(scene), closing=finale(scene)
  const s={...origin}
  let resolution=1
  // ?full keeps every effect on whatever the frame rate (recording, review).
  const pinned=new URLSearchParams(location.search).has('full')
  function size(){
    const w=Math.min(2200,stage.getBoundingClientRect().width*devicePixelRatio)
    const width=Math.max(640,w*resolution),height=Math.max(360,w*.5625*resolution)
    renderer.setSize(width,height,false)
    post?.setSize(width,height)
  }
  size()
  window.addEventListener('resize',size)
  canvas.addEventListener('webglcontextlost',fallback)
  let tl=gsap.timeline(),last:Frame|undefined,disposed=false
  let hz=0,span=0,slow=0
  function render(t:number,ms:number){
    if(disposed)return
    hz++
    span+=Math.min(ms,300)
    if(span>=1300&&!pinned){
      // Under 36 fps, drop lens effects first, then resolution.
      if(hz<36 && !post?.lower() && resolution>.6){resolution-=.18;size()}
      slow=hz<12?slow+1:0
      hz=span=0
      if(slow>=3){fallback();return}
    }
    const yaw=s.yaw+.035*s.drift*Math.sin(t*.43)
    const pitch=s.pitch+.014*s.drift*Math.cos(t*.57)
    camera.position.setFromSphericalCoords(s.distance,Math.PI/2-pitch,yaw)
    camera.position.x+=s.x;camera.position.y+=s.y
    camera.lookAt(s.x,s.y,0)
    camera.rotateZ(s.roll)
    camera.setViewOffset(1600,900,-s.pan,-s.tilt,1600,900)
    sky.position.copy(camera.position)
    moving.position.set(s.x+5*Math.sin(t*.87),s.y+4,3)
    ground.origin.value=s.x
    ground.lit.value=(1-s.focus)*(.95-.42*s.hide)
    const revealing=last?.scene==='layers'||last?.scene==='compare'||last?.scene==='photo'
    const inactive={...s,hide:1}
    hero.update(revealing?inactive:s,t)
    model.update(revealing?s:inactive,t)
    reference(s)
    gallery(s,t)
    integral(s,t)
    closing(s,t)
    probe(s)
    stage.style.setProperty('--words',String(s.copy))
    stage.style.setProperty('--plot',String(s.graph))
    // Graph moves (src/graph.css) start when the plot has fully appeared.
    const plot=s.graph>.98?'on':'off'
    if(stage.dataset.plot!==plot)stage.dataset.plot=plot
    const lettering=last?.scene==='title'||last?.scene==='motivation'||last?.scene==='website'
    canvas.style.opacity=String(lettering?0:1-s.graph)
    canvas.style.visibility=lettering||s.graph===1?'hidden':'visible'
    if(s.graph<1&&!lettering){
      if(post)post.render()
      else renderer.render(scene,camera)
    }
    else if(tl.progress()===1)gsap.ticker.remove(render)
  }
  // Every cue is interruptible. Start from the current pose, schedule only
  // this cue's actions and finish at a deterministic pose in either direction.
  function go(f:Frame,restart=false){
    const prior=last
    last=f
    stage.dataset.settled="false"
    tl.kill()
    tl=gsap.timeline({defaults:{ease:'power2.inOut'}})
    const end=shot(f)
    const fly=(pose:Partial<Pose>,duration:number,at:number,ease='power2.inOut')=>{
      tl.to(s,{...pose,duration,ease},at)
    }
    // Keep exposure and the overlay on independent tracks from the lens.
    const {copy,graph,strip,scan,trace,...cameraPose}=end
    const close=prior&&math(prior)&&math(f)&&mouth(prior)===mouth(f)
    const same=prior?.scene===f.scene&&!restart
    if(!same){s.copy=0;s.trace=0}
    if(!close&&prior&&math(prior))s.graph=0
    if(f.scene==='title'||f.scene==='motivation'||f.scene==='website'){
      Object.assign(s,end,{copy:0})
      fly({copy:1},.95,0,'power2.out')
    }else if(f.scene==='layers'){
      // Leave the photograph, pull the planes apart, then dock them in order.
      fly({...origin,yaw:-1.04,pitch:.25,distance:20,open:.42,draw:0,hide:1},1,0)
      fly({hide:0},.6,1)
      fly({draw:1},3.4,1,'power1.out')
      fly({distance:34,open:1,yaw:-.88,tilt:-38,pitch:.20},2.1,1,'power2.out')
      fly({copy:1},.8,2.76)
      fly(cameraPose,2.35,3.65)
    }else if(same&&math(f)){
      fly(end,.58,0)
    }else if(f.scene==='compare'||f.scene==='photo'){
      fly({...end,distance:34,ref:0,scan:0,copy:0},.98,0)
      fly({ref:1,distance:end.distance},1.45,.98,'power2.out')
      fly({scan:end.scan,copy:1},1.14,1.39)
    }else if(close&&!f.step&&(f.scene==='target'||f.scene==='bounds')){
      // Follow the tangent or two one-sided paths, then square up for analysis.
      Object.assign(s,end,{copy:0})
      const smile=f.scene==='target'
      fly({graph:0},.36,0)
      fly({trace:1},3.23,0,'none')
      fly({x:smile?1.32:.88,y:smile?-2.2:1.2,distance:smile?3.2:1.85,
        pitch:.19,yaw:smile?.54:-.48,pan:70,tilt:0},1.81,0)
      fly(cameraPose,1.63,1.95)
      fly({copy:1},.9,2.68)
      fly({graph:1},.39,3.49)
    }else if(close&&f.scene==='gap'&&!f.step){
      Object.assign(s,end,{copy:0})
      // Lift a sequence of midpoint strips while the camera arcs over the eye.
      fly({graph:0,yaw:-.49,pitch:.43,pan:232,distance:4.1},1,0)
      fly({strip:1},2.32,.27,'power1.inOut')
      fly({copy:1},.72,.37)
      fly(cameraPose,1.39,1.42)
      fly({graph:1,strip:0},.36,2.81)
    }else if(close){
      fly(end,.65,0)
    }else if(math(f)){
      const over=prior?.scene==='website'
      const span=over?1.63:1.31
      fly({...origin,yaw:mouth(f)?.63:-.54,pitch:.16,open:.52,distance:24,pan:80},span,0)
      fly(cameraPose,1.83,span)
      fly({copy:1},.83,span+.91)
      fly({graph:1},.39,span+1.77)
    }else if(f.scene==='exit'){
      // The portrait returns and smiles, comes apart into its layers, and the
      // proof's last mark drops onto a rising plinth.
      fly({leave:1},1.05,0,'power2.in')
      fly({fan:0,leave:0},.01,1.1)
      const {fan:_fan,leave:_leave,...home}=origin
      fly({...home,hide:0,distance:31,yaw:.3,pitch:.08,tilt:-40},1.6,.2)
      fly({grin:1},1.1,1.55)
      fly({open:1,yaw:-.95,pitch:.24,distance:46},1.8,2.75)
      fly({hide:1},.8,3.75)
      fly({exit:1},1.3,3.55,'power3.out')
      fly({seal:1},1.55,4.35,'none')
      const {hide:_h,open:_o,grin:_g,exit:_e,seal:_s,fan:_f,leave:_l,...camera}=cameraPose
      fly(camera,2.8,4.05)
      fly({copy:1},.9,5.9)
    }else if(f.scene==='limitations'){
      fly({...origin,hide:1,yaw:-.19,distance:46},1.26,0)
      fly(cameraPose,2.35,1.26)
      fly({copy:1},.98,2.74)
    }else{
      fly({...cameraPose,graph,strip,scan,trace},same?1.67:1.96,.03)
      fly({copy},.86,same?0:.97)
    }
    tl.call(()=>{Object.assign(s,end);stage.dataset.settled="true"})
    gsap.ticker.add(render)
    render(performance.now()/1000,16)
  }
  function dispose(){
    disposed=true;tl.kill()
    gsap.ticker.remove(render)
    window.removeEventListener('resize',size)
    canvas.removeEventListener('webglcontextlost',fallback)
    hero.dispose();model.dispose()
    scene.traverse(o=>{
      if(!(o instanceof T.Mesh||o instanceof T.Line))return
      o.geometry.dispose()
      const m=o.material
      m.uniforms?.photo?.value.dispose()
      m.dispose()
    })
    post?.dispose()
    renderer.dispose()
  }
  return {go,dispose}
}
