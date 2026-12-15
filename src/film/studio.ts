import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {sample, type Curve} from '../../editor/math/curves'
import {color} from '../model'
import {mount} from './hardware'

export const azure = '#0066d9'
export const amber = '#ffb35b'
export const white = '#f1faf9'
const vec = (x:number,y:number,z:number)=>new T.Vector3(x,y,z)

// The face lies on x,y. Each ink stroke has a thin round cross-section so
// lights rake across it on the way past. The centerline is the editor sample.
export function filament(curve:Curve, radius=.045){
  const points=sample(curve.steps && curve.steps<10?{...curve,steps:80}:curve).map(([x,y])=>vec(x,y,0))
  const geometry=new T.BufferGeometry()
  const pos:number[]=[], norms:number[]=[], index:number[]=[]
  const n=8
  points.forEach((p,i)=>{
    const tangent=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize()
    for(let j=0;j<n;j++){
      const a=j/n*2*Math.PI
      const normal=vec(-tangent.y*Math.cos(a),tangent.x*Math.cos(a),Math.sin(a))
      pos.push(...p.clone().addScaledVector(normal,radius).toArray())
      norms.push(...normal.toArray())
      const k=i*n+j,l=i*n+(j+1)%n
      if(i) index.push(k-n,l-n,k,k,l-n,l)
    }
  })
  geometry.userData={points,radius}
  geometry.setIndex(index)
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(norms,3))
  const ink = new T.Color(color(curve.id,curve.group))
  const mat = new T.MeshStandardMaterial({
    color:ink,metalness:.42,roughness:.24,emissive:ink,emissiveIntensity:.43,
    side:T.DoubleSide,transparent:true,depthWrite:false
  })
  const weight={value:1}
  mat.userData.weight=weight
  mat.onBeforeCompile=shader=>{
    shader.uniforms.weight=weight
    shader.vertexShader='uniform float weight;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      'vec3 transformed=position+normal*(weight-1.)*0.05;')
  }
  const tube = new T.Mesh(geometry,mat)
  tube.name=curve.id
  tube.renderOrder=5
  return tube
}

// Dark optical glass. Two broad studio softboxes travel across each surface
// as the angle of incidence changes, with a narrow rim at grazing angles.
function glass(){
  const mat=new T.ShaderMaterial({
    uniforms:{strength:{value:1}},
    transparent:true,depthWrite:false,side:T.FrontSide,
    vertexShader:`
      varying vec3 vNormal; varying vec3 vEye; varying vec2 vLocal;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        vNormal=normalMatrix*normal; vEye=-mv.xyz; vLocal=position.xy;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform float strength; varying vec3 vNormal; varying vec3 vEye; varying vec2 vLocal;
      void main(){
        vec3 n=normalize(vNormal), view=normalize(vEye);
        vec3 r=reflect(-view,n);
        float fres=pow(1.-abs(dot(n,view)),2.3);
        float u=r.x*.86+r.y*.51;
        float lamp=smoothstep(.15,.16,u)*(1.-smoothstep(.16,.48,u));
        float glow=pow(max(0.,dot(r,normalize(vec3(-.8,.1,.7)))),12.);
        float light=.45*lamp+.55*glow;
        vec3 c=mix(vec3(.011,.012,.014),vec3(.45,.68,1.),light);
        c=mix(c,vec3(.46,.69,1.),fres);
        gl_FragColor=vec4(c,strength*(.17+.13*light+.49*fres));
        // Colors here are authored as display values. Decode, then let three
        // encode for the target, so direct and post-processed renders match.
        gl_FragColor.rgb=sRGBTransferEOTF(vec4(gl_FragColor.rgb,1.)).rgb;
        #include <colorspace_fragment>
      }`
  })
  return mat
}
export function plate(w:number,h:number, ticks=false){
  const group=new T.Group()
  const surface=new T.Mesh(new RoundedBoxGeometry(w,h,.12,3,.06),glass())
  surface.renderOrder=1
  group.add(surface)
  const lines:T.Vector3[]=[],marks:T.Vector3[]=[]
  const x=w/2-.026, y=h/2-.026
  for(const s of [-1,1]){
    lines.push(vec(-x,s*y,0),vec(x,s*y,0),vec(s*x,-y,0),vec(s*x,y,0))
    if(ticks){
      for(let j=-24;j<=24;j++){
        const l=j%4===0?.15:.06
        marks.push(vec(s*(x-.11),j/4,.066),vec(s*(x-.11-l),j/4,.066))
      }
      for(let i=-5;i<=5;i++){
        marks.push(vec(i,s*(y-.09),.066),vec(i,s*(y-.2),.066))
      }
    }
  }
  const strokes=(points:T.Vector3[],c:string,alpha:number)=>{
    const stroke=new T.LineSegments(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({
      color:c,opacity:alpha,transparent:true,depthWrite:false
    }))
    stroke.renderOrder=2
    group.add(stroke)
    return stroke
  }
  const edge=strokes(lines,'#a1c5ff',.7)
  const ruler=strokes(marks,'#cddeff',.54)
  const set=(amount:number)=>{
    group.visible=amount>.002
    surface.material.uniforms.strength.value=amount
    edge.material.opacity=.6*amount
    ruler.material.opacity=.74*amount
  }
  return {group,set}
}

export function backdrop(scene:T.Scene){
  const sky=new T.Mesh(new T.SphereGeometry(105,48,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray;
      void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;
      void main(){
        vec3 v=normalize(ray);
        float h=exp(-abs(v.y+.16)*6.);
        float c=exp(-pow(abs(v.x-.13)*2.8,2.));
        gl_FragColor=vec4(vec3(.017,.018,.02)*(h*.6+c*.74)+vec3(.019,.02,.022)*h*c,1.);
        // Colors here are authored as display values. Decode, then let three
        // encode for the target, so direct and post-processed renders match.
        gl_FragColor.rgb=sRGBTransferEOTF(vec4(gl_FragColor.rgb,1.)).rgb;
        #include <colorspace_fragment>
      }`
  }))
  scene.add(sky)
  const floor=new T.Mesh(new T.PlaneGeometry(170,130),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{lit:{value:1},origin:{value:0}},
    vertexShader:`varying vec3 wp;
      void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 wp;uniform float lit; uniform float origin;
      float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        vec2 p=wp.xz-vec2(origin,0.);
        float light=exp(-length(p*vec2(.106,.14)));
        float beam=exp(-abs(p.x)*.53-abs(p.y-5.)*.10);
        vec2 uv=wp.xz*.5;
        vec2 d=abs(fract(uv-.5)-.5)/max(fwidth(uv),vec2(.0001));
        float grid=1.-min(min(d.x,d.y),1.);
        float grit=hash(floor(wp.xz*61.));
        vec3 a=vec3(.048,.05,.054)*light+vec3(.043,.045,.049)*beam;
        a+=light*(.63+.37*grit)*vec3(.076,.079,.086)*grid;
        a+=light*(grit-.5)*.025;
        gl_FragColor=vec4(a*lit,1.-smoothstep(8.,38.,length(p)));
        // Colors here are authored as display values. Decode, then let three
        // encode for the target, so direct and post-processed renders match.
        gl_FragColor.rgb=sRGBTransferEOTF(vec4(gl_FragColor.rgb,1.)).rgb;
        #include <colorspace_fragment>
      }`
  }))
  floor.rotation.x=-Math.PI/2
  floor.position.y=-7.1
  scene.add(floor)
  const key=new T.DirectionalLight('#fff9ed',1.68)
  key.position.set(-4,9,7)
  const rim=new T.DirectionalLight('#588eff',2)
  rim.position.set(7,3,-4)
  const moving=new T.PointLight('#428aff',50,18,2)
  scene.add(key,rim,moving,new T.HemisphereLight('#c1dcff','#2b2d32',.64))
  return {sky,moving,ground:floor.material.uniforms}
}

// Anodized instrument base with two chamfers, a thin light guide and feet.
export function rail(w:number){
  const rig=new T.Group()
  for(const [y,h,d,c] of [[-.12,.22,2.1,'#0c1422'],[0,.07,2.08,'#0066d9'],[.15,.24,2.15,'#29374d'],[.29,.05,1.34,'#161b28']] as const){
    const bar=new T.Mesh(new RoundedBoxGeometry(w,h,d,3,.07),
      new T.MeshStandardMaterial({color:c,metalness:.63,roughness:.27,emissive:c,emissiveIntensity:y===0?.95:.04}))
    bar.position.y=y
    rig.add(bar)
  }
  const slot=new T.Mesh(new T.BoxGeometry(w-.85,.028,.04),new T.MeshBasicMaterial({color:azure}))
  slot.position.set(0,.13,1.08)
  rig.add(slot)
  mount(rig,'Base',[...rig.children],m=>m.scale.x=w/11.85)
  return rig
}
