import {test} from 'node:test'
import assert from 'node:assert/strict'
import {frames,script,sections,gallery,referenceDesign} from '../src/config.ts'
import {features,original,portrait} from '../src/model.ts'
import {sample} from '../editor/math/curves.ts'
import {sliders} from '../editor/controls.ts'

const close=(x:number,y:number,tol=1e-10)=>assert.ok(Math.abs(x-y)<tol,`${x} vs ${y}`)
const curve=(id:string)=>original.find(c=>c.id===id)!
const h=1e-5
const slope=(f:(x:number)=>number,x:number,d=1)=>
  (-3*f(x)+4*f(x+d*h)-f(x+2*d*h))/(2*d*h)
test('The presentation leaves 90 seconds for the separate website demo',()=>{
  assert.deepEqual(sections,['Opening','Problem and motivation','Reference','Derivatives','Area and limits','Findings'])
  const order=['title','motivation','photo','layers','compare','website','mouth','target','lid',
    'bounds','gap','area','scale','findings','significance','limitations','exit']
  assert.deepEqual(script.map(([scene])=>scene),order)
  const seconds=script.reduce((total,[,,,duration])=>total+duration,0)
  assert.equal(seconds,320)
  assert.equal(frames.length,32)
  assert.deepEqual(sections.map((_,i)=>script.filter(s=>s[1]===i).reduce((t,s)=>t+s[3],0)),
    [10,45,30,90,90,55])
  for(const scene of ['mouth','target','lid','bounds','gap','area','scale']){
    assert.deepEqual(frames.filter(f=>f.scene===scene).map(f=>f.step),[0,1,2])
  }
})
test('Portrait settings respect the original slider limits and produce finite curves',()=>{
  for(const design of [referenceDesign,...gallery]){
    for(const [key,value] of Object.entries(design.settings)){
      const {min,max,step}=sliders[key as keyof typeof sliders]
      assert.ok(value>=min&&value<=max)
      close((value-min)/step,Math.round((value-min)/step))
    }
    for(const c of portrait(design))assert.ok(sample(c).flat().every(Number.isFinite))
  }
})
test('Portrait curves match the final application',()=>{
  for(const [id,lo,hi,fn] of [
    ['face1',-4,4,(x:number)=>5*Math.sqrt(1-x*x/16)],
    ['brow1:1',.73,2.37,(x:number)=>2+.25*Math.exp(-((x-1.55)**2))],
    ['strand-0.7',-2.8,.96,(x:number)=>4.6+Math.log(.8368+.17*x)],
    ['mouth',-1.5,1.5,(x:number)=>.2*x*x-2.6],
    ['lid1:1',.75,2.35,(x:number)=>1.52-.5*(x-1.55)**2],
    ['lid1:-1',.75,2.35,(x:number)=>.88+.5*(x-1.55)**2],
  ] as const){
    const c=curve(id)
    close(c.range[0],lo);close(c.range[1],hi)
    for(const [x,y] of sample(c))close(y,fn(x))
  }
  for(const j of [-1,1]){
    const lens=curve('lens'+j)
    for(const t of [0,1,Math.PI,2*Math.PI]){
      const [x,y]=lens.at(t)
      close(x,1.55*j+1.23*Math.cos(t));close(y,1.2+.78*Math.sin(t))
    }
  }
})
test('Mouth extrema, concavity and inverse design',()=>{
  for(const [width,a,m] of [[3,.45,.6],[3,0,0],[3,-.45,-.6],[3.4,.45,9/17],[3.4,.51,.6]]){
    const f=features(1,width,a).mouth,w=width/2
    close(f(0),-2.6);close(f(w),-2.6+a)
    close(slope(f,0),0,1e-8)
    close(slope(f,w,-1),m,1e-8);close(slope(f,-w),-m,1e-8)
    close((f(.1)-2*f(0)+f(-.1))/.01,2*a/(w*w))
    for(let i=-9;i<=9;i++)close(slope(f,w*i/10),m*i/10,1e-8)
  }
})
test('Endpoint limits, tangent invariance and area at every eye size',()=>{
  for(let i=75;i<=125;i++){
    const s=i/100,c=1.55,a=c-.8*s,b=c+.8*s,{upper,lower}=features(s)
    close(upper(c),1.2+.32*s);close(lower(c),1.2-.32*s)
    for(const [x,d] of [[a,1],[b,-1]]){
      for(const f of [upper,lower]){
        close(f(x),1.2)
        close(f(x+d*1e-7),1.2,1e-7)
      }
      close(slope(upper,x,d),.8*d,1e-8)
      close(slope(lower,x,d),-.8*d,1e-8)
    }
    for(let j=-7;j<=7;j++)close(slope(upper,c+s*j/10),-j/10,1e-8)
    // Composite Simpson quadrature, independent of the symbolic antiderivative.
    const n=100, dx=(b-a)/n
    let sum=0
    for(let j=0;j<=n;j++){
      const x=a+dx*j
      sum+=(j===0||j===n?1:j%2?4:2)*(upper(x)-lower(x))
    }
    const area=sum*dx/3
    close(area,256/375*s*s)
    if(i===125){close(area,16/15);close(100*(area/(256/375)-1),56.25)}
  }
})

test('Displayed subtraction, antiderivative and scaling of the eye strips',()=>{
  const {upper,lower}=features()
  const big=features(1.25)
  const F=(x:number)=>.64*(x-1.55)-(x-1.55)**3/3
  for(let i=0;i<=100;i++){
    const offset=-.8+1.6*i/100
    const x=1.55+offset
    const gap=upper(x)-lower(x)
    close(gap,.64-(x-1.55)**2)
    close((F(x+h)-F(x-h))/(2*h),gap,1e-8)
    const x2=1.55+1.25*offset
    close(big.upper(x2)-big.lower(x2),1.25*gap)
  }
  close(F(2.35)-F(.75),2*(.64*.8-.8**3/3))
  close(F(2.35)-F(.75),256/375)
  close(1.6*1.25,2)
  close(.64*1.25,.8)
})
