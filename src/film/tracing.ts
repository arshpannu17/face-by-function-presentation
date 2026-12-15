import * as T from 'three'
import {features} from '../model'
import type {Pose} from './actors'
import {amber} from './studio'

// A brass tangent and a pair of illuminated probes. In the mouth shot one
// follows the smile. At the eye, both approach the left corner from inside.
export function probes(scene:T.Scene){
  const model=features()
  const rig=new T.Group()
  scene.add(rig)
  const makeTip=()=>{
    const tip=new T.Mesh(new T.SphereGeometry(1,18,12),new T.MeshBasicMaterial({color:'#ffefad'}))
    const halo=new T.Mesh(new T.SphereGeometry(2.3,18,12),
      new T.MeshBasicMaterial({color:amber,transparent:true,depthWrite:false,opacity:.19}))
    tip.add(halo)
    rig.add(tip)
    return tip
  }
  const a=makeTip(),b=makeTip()
  const light=new T.PointLight(amber,.35,1.1)
  const tangent=new T.Mesh(new T.CylinderGeometry(.012,.012,1.3,12),
    new T.MeshStandardMaterial({color:amber,emissive:amber,emissiveIntensity:.73}))
  rig.add(tangent,light)
  return (s:Pose)=>{
    const t=s.trace
    rig.visible=t>0&&t<1
    if(!rig.visible)return
    const mix=Math.min(T.MathUtils.smoothstep(t,0,.13),1-T.MathUtils.smoothstep(t,.85,1))
    const smile=s.smile>.5
    const k=T.MathUtils.smoothstep(t,.03,.68)
    const x=smile?1.5*k:1.55-.8*k
    const y=smile?model.mouth(x):model.upper(x)
    a.position.set(x,y,0)
    light.position.set(x,y,.12)
    a.scale.setScalar(mix*(smile?.036:.019))
    light.intensity=mix*(smile?.32:.1)
    b.visible=!smile
    b.position.set(x,model.lower(x),0)
    b.scale.copy(a.scale)
    tangent.visible=smile
    tangent.position.set(x,y,0)
    tangent.rotation.z=Math.atan(.4*x)-Math.PI/2
    tangent.scale.setScalar(mix)
  }
}
