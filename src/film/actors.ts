import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {gallery,hero,project,type Design} from '../config'
import {portrait} from '../model'
import {filament,plate,rail,azure,amber} from './studio'
import {mount} from './hardware'
import {simulate,type Body,type Sim} from './physics'

const ease=T.MathUtils.smoothstep
const mix=T.MathUtils.lerp
const levels={Face:0,Ears:0,Hair:1,Eyebrows:2,Nose:2,Mouth:3,Eyes:3,Accessories:4}
type Stroke=ReturnType<typeof filament>
export function instrument(world:T.Scene,design:Design=hero){
  const group=new T.Group()
  world.add(group)
  const planes=Array.from({length:5},(_,i)=>{
    const sheet=plate(11.3,12.65,i===0)
    group.add(sheet.group)
    return sheet
  })
  const strokes=portrait(design).map(c=>{
    const level=levels[c.group]
    const tube=filament(c,c.group==='Eyebrows'?.031:.05)
    group.add(tube)
    return {tube,level,id:c.id,total:tube.geometry.index!.count}
  })
  const floor=rail(11.85)
  floor.position.y=-6.82
  group.add(floor)
  const pins=new T.Group()
  const pinMat=new T.MeshStandardMaterial({color:0xb0c2be,roughness:.25,metalness:.59})
  for(const x of [-5.31,5.31])for(const y of [-5.99,5.99]){
    const bolt=new T.Mesh(new T.CylinderGeometry(.104,.104,.96,24),pinMat)
    bolt.rotation.x=Math.PI/2
    bolt.position.set(x,y,0)
    pins.add(bolt)
    const cap=new T.Mesh(new T.TorusGeometry(.086,.012,6,24),new T.MeshBasicMaterial({color:azure}))
    cap.position.set(x,y,.49)
    pins.add(cap)
    mount(pins,'Standoff',[bolt,cap],m=>m.position.set(x,y,0))
  }
  group.add(pins)
  // A change of geometry is a new equation sample, never a stretch of an image.
  const replacements=new Map<string,T.BufferGeometry>()
  function replace(tube:Stroke,design:Design){
    const key=tube.name+JSON.stringify(design.settings)
    if(!replacements.has(key)){
      const curve=portrait(design).find(c=>c.id===tube.name)!
      const path=filament(curve,.05)
      replacements.set(key,path.geometry)
      path.material.dispose()
    }
    tube.geometry=replacements.get(key)!
  }
  function update(s:Pose,t:number){
    const alpha=1-s.hide
    group.visible=alpha>.002
    if(!group.visible)return
    group.position.y=.06*Math.sin(.83*t)*s.drift
    const gap=(i:number)=>.175*(i-2)+((i-2)*2.58)*s.open
    planes.forEach((p,i)=>{
      p.group.position.z=gap(i)
      p.set(alpha*(1-s.focus)*(.48+.46*s.open+(i===0?.22:0)))
    })
    pins.scale.z=Math.max(.02,1-4*s.open)
    pins.visible=s.open<.245&&s.focus<.035&&alpha>.88
    floor.position.y=-6.82-5*s.focus-6*s.hide-.23*s.open
    floor.scale.x=1-.9*s.focus
    floor.visible=s.focus<.13&&s.hide<.11
    for(const {tube,level,id,total} of strokes){
      const primary=id==='mouth'?s.smile:id.startsWith('lid1:')?s.eye:0
      const ink=alpha*(1-s.focus+primary)
      tube.visible=ink>.002
      if(!tube.visible)continue
      if(design===hero && (id==='mouth'||id.startsWith('lid')||id.startsWith('pupil'))){
        const settings=s.adjust>.5?{mouthWidth:3.4,smile:.51,size:1+.01*Math.round(25*s.enlarge)}:hero.settings
        replace(tube,{...hero,settings})
      }
      const z=gap(level)+.095
      tube.position.z=mix(z,primary>0?0:-3.8,s.focus)
      tube.position.x=(level-2)*.17*s.open
      const width=mix(1,id==='mouth'?.28:.18,primary)
      // Keep the centerline fixed and taper the ink to its graph weight.
      tube.material.userData.weight.value=width
      tube.material.opacity=Math.min(1,ink)
      const a=s.draw-level*.09
      tube.geometry.setDrawRange(0,48*Math.ceil(total/48*ease(a,0,.63)))
      tube.material.emissiveIntensity=.46+.23*primary+.48*Math.exp(-((a-.48)**2)/.015)
      if(id==='lid1:1')tube.material.emissive.set(primary>.1?azure:'#ecf5ff')
    }
  }
  return {update,dispose:()=>replacements.forEach(g=>g.dispose())}
}

// Mounted transparencies for the supplied materials. Frame the same 1140 px
// square as the print layout, preserving the screenshot's pixel aspect.
export function references(world:T.Scene,onFail:()=>void){
  const loader=new T.TextureLoader()
  const wall=new T.Group()
  world.add(wall)
  const frames=[project.photo,project.screenshot].map((file,i)=>{
    const block=new T.Group()
    const tex=loader.load(file,undefined,undefined,onFail)
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=4
    const outer=new T.Mesh(new RoundedBoxGeometry(10.72,10.72,.32,4,.15),
      new T.MeshStandardMaterial({color:'#455675',roughness:.26,metalness:.68}))
    block.add(outer)
    mount(block,'Frame',[outer])
    const trim=plate(10.38,10.38)
    trim.group.position.z=.23
    trim.set(.68)
    block.add(trim.group)
    const mat=new T.ShaderMaterial({
      uniforms:{photo:{value:tex},isGraph:{value:i},reveal:{value:1}},
      vertexShader:`varying vec2 vUv;
        void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`
        uniform sampler2D photo; uniform float isGraph,reveal; varying vec2 vUv;
        void main(){
          vec2 uv=vUv;
          if(isGraph>.5) uv=(vec2(1308.,91.)+vUv*1140.)/vec2(2922.,1470.);
          vec3 src=texture2D(photo,uv).rgb;
          vec3 c=src;
          if(isGraph>.5){
            float ink=1.-pow(max(.00001,src.g),.455);
            c=vec3(.001,.004,.006)+vec3(.48,.67,1.)*pow(ink,1.48);
          }
          float scan=1.09*reveal-.04;
          c*=1.-smoothstep(scan-.025,scan,vUv.x);
          c+=vec3(.01,.28,1.)*exp(-abs(vUv.x-scan)*99.);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`
    })
    const art=new T.Mesh(new T.PlaneGeometry(10.08,10.08),mat)
    art.position.z=.175
    block.add(art)
    wall.add(block)
    return {block,mat}
  })
  return (s:Pose)=>{
    wall.visible=s.ref>.001
    if(!wall.visible)return
    wall.position.set(-32,0,-.3)
    frames.forEach(({block,mat},i)=>{
      const a=i?s.pair:s.ref
      block.position.x=i?6.4+(1-a)*5:-6.4*s.pair
      block.position.y=-15*(1-a)
      block.position.z=-5*(1-a)
      block.rotation.y=i?-.095-1.1*(1-a):.095*s.pair+.8*(1-a)
      block.visible=a>.02
      mat.uniforms.reveal.value=i?s.scan:1
    })
  }
}

export function collection(world:T.Scene){
  const copies=gallery.map((design,i)=>{
    const stand=plate(11.8,13.2)
    stand.set(.65)
    const head=stand.group
    for(const c of portrait(design)){
      const stroke=filament(c,.064)
      stroke.position.z=.16
      head.add(stroke)
    }
    world.add(head)
    return {head,i}
  })
  // Physics: the plates drop onto the stage, land on their bottom edge and
  // rock to rest. Each falls in its own lane; the fan still sets x, z and yaw.
  let sim:Sim|null=null,bodies:Body[]=[],before=0,last=0,clock=0
  const ground=-5.8
  function start(){
    sim=simulate(30)
    if(!sim)return
    clock=0
    const {R,world:w}=sim
    w.createCollider(R.ColliderDesc.cuboid(120,.5,20).setTranslation(0,ground-.5,0).setFriction(.9))
    bodies=copies.map(({i})=>{
      const n=i-2
      const body=w.createRigidBody(R.RigidBodyDesc.dynamic()
        .setTranslation(n*24,.8+15+Math.abs(n)*4,0)
        .enabledTranslations(false,true,false).enabledRotations(false,false,true)
        .setAngvel({x:0,y:0,z:(n%2?.22:-.22)+.06*n}).setAngularDamping(.9))
      w.createCollider(R.ColliderDesc.cuboid(5.9,6.6,.06).setRestitution(.2).setFriction(.9).setDensity(2),body)
      return body
    })
  }
  const spin=new T.Quaternion(),turn=new T.Euler()
  return (s:Pose,t:number)=>{
    const dt=Math.min(.1,Math.max(0,t-last))
    last=t
    if(before===0&&s.fan>0)start()
    if(s.fan===0&&sim){sim.dispose();sim=null}
    before=s.fan
    if(sim){sim.step(dt);clock+=dt}
    for(const {head,i} of copies){
      const n=i-2
      const a=ease(s.fan,.12*Math.abs(n),.75+.12*Math.abs(n))
      head.visible=sim?s.fan>0:a>.001
      if(!head.visible)continue
      if(sim){
        const b=bodies[i],q=b.rotation()
        turn.setFromQuaternion(spin.set(q.x,q.y,q.z,q.w))
        head.position.set(n*12.98*Math.max(a,.35),b.translation().y,-Math.abs(n)*1.52)
        // Once the rocking dies down, ease each plate level so the slide ends clean.
        head.rotation.set(0,-n*.119+(1-a)*1.05,turn.z*(1-ease(clock,2.2,3.4)))
        continue
      }
      head.position.set(n*12.98*a,.8-(1-a)*19+.16*Math.cos(.84*t+n),-Math.abs(n)*1.52)
      head.rotation.y=-n*.119+(1-a)*1.05
    }
  }
}

// An exploded integral. With physics, the midpoint strips drop into the eye,
// bounce and settle between the lids: amber while moving, azure at rest.
// Without it, they lift from the plane and return.
export function strips(world:T.Scene){
  const pieces=Array.from({length:36},(_,i)=>{
    const u=.8*((i+.5)/18-1), h=.64-u*u
    const material=new T.MeshStandardMaterial({color:azure,emissive:azure,emissiveIntensity:.49,transparent:true,depthWrite:false})
    const strip=new T.Mesh(new T.BoxGeometry(1.6/36*.91,h,.011),material)
    strip.position.set(1.55+u,1.2,0)
    world.add(strip)
    return {strip,u,h}
  })
  let sim:Sim|null=null,bodies:Body[]=[],before=0,last=0,clock=0
  function start(){
    sim=simulate(24)
    if(!sim)return
    const {R,world:w}=sim
    clock=0
    bodies=pieces.map(({u,h},i)=>{
      const x=1.55+u
      // Each strip lands on its own ledge at the lower lid, L(x) = 1.2 - h/2.
      w.createCollider(R.ColliderDesc.cuboid(.8/36,.05,.05).setTranslation(x,1.2-h/2-.05,0))
      const body=w.createRigidBody(R.RigidBodyDesc.dynamic()
        .setTranslation(x,1.2+2.3+.045*i,0)
        .enabledTranslations(false,true,false).enabledRotations(false,false,false).setCcdEnabled(true))
      w.createCollider(R.ColliderDesc.cuboid(.8/36*.91,h/2,.0055).setRestitution(.38).setFriction(.2),body)
      return body
    })
  }
  return (s:Pose,t:number)=>{
    const dt=Math.min(.1,Math.max(0,t-last))
    last=t
    if(before===0&&s.strip>0)start()
    if(s.strip===0&&sim){sim.dispose();sim=null}
    before=s.strip
    if(sim){sim.step(dt);clock+=dt}
    pieces.forEach(({strip:part},i)=>{
      if(sim){
        const y=bodies[i].translation().y,v=bodies[i].linvel().y
        part.visible=s.strip>0
        part.position.set(part.position.x,y,0)
        part.material.opacity=.82*ease(clock,0,.3)
        part.material.color.set(Math.abs(v)>.3||y>1.24?amber:azure)
        part.material.emissive.copy(part.material.color)
        return
      }
      const a=ease(s.strip-i*.012,0,.44)
      part.visible=s.strip>0&&a>.001
      part.position.set(part.position.x,1.2,.26*Math.sin(a*Math.PI))
      part.material.opacity=.82*a*ease(1-s.strip,0,.16)
      part.material.color.set(a<.55?amber:azure)
      part.material.emissive.copy(part.material.color)
    })
  }
}

export const origin={
  x:0,y:0,pan:0,tilt:0,distance:25,yaw:0,pitch:0,roll:0,open:0,
  focus:0,smile:0,eye:0,draw:1,hide:0,ref:0,pair:0,scan:0,
  drift:1,trace:0,fan:0,strip:0,adjust:0,enlarge:0,graph:0,copy:0,
}
export type Pose=typeof origin
