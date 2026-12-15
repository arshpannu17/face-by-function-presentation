import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Maximize,Minimize,ChevronLeft,ChevronRight,Menu,X,RotateCcw} from 'lucide-react'
import '@fontsource-variable/manrope/index.css'
import 'katex/dist/katex.min.css'
import {frames,sections,script} from './config'
import {still} from './model'
import {Scene} from './Scenes'
import {direct} from './film/director'
import './styles.css'

const printing=new URLSearchParams(location.search).has('print')
if(printing||still())document.documentElement.classList.add('still')
if(printing)document.documentElement.classList.add('printing')
const first=(section:number)=>frames.findIndex(f=>f.section===section)
const number=(n:number)=>String(n).padStart(2,'0')
const duration=(index:number)=>script.reduce((t,[,i,,sec])=>t+(i===index?sec:0),0)
function Backup(){
  return <>{frames.map((frame,i)=>
    <article className="page flat" key={i}><Scene frame={frame} flat print/></article>)}</>
}

const forward=['arrowright','arrowdown','pagedown','enter',' ','n']
const reverse=['arrowleft','arrowup','pageup','backspace','p']
function Deck(){
  const stage=useRef<HTMLElement>(null)
  const surface=useRef<HTMLCanvasElement>(null)
  const film=useRef<ReturnType<typeof direct>|null>(null)
  const [index,setIndex]=useState(0)
  const [menu,setMenu]=useState(false)
  const [full,setFull]=useState(false)
  const [dots,setDots]=useState(false)
  const [blank,setBlank]=useState(false)
  const [flat,setFlat]=useState(still)
  const [take,setTake]=useState(0)
  const [notice,setNotice]=useState('')
  const frame=frames[index]
  const last=frames.length-1
  function go(i:number){
    setMenu(false)
    setBlank(false)
    setIndex(Math.max(0,Math.min(last,i)))
    stage.current?.focus({preventScroll:true})
  }
  function restart(){go(0);setTake(n=>n+1)}
  async function fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen({navigationUI:'hide'})
    }catch{
      setNotice('Use your browser’s fullscreen command.')
      setTimeout(()=>setNotice(''),3000)
    }
  }
  useLayoutEffect(()=>{
    function size(){document.documentElement.style.setProperty('--zoom',String(Math.min(innerWidth/1600,innerHeight/900)))}
    function update(){setFull(!!document.fullscreenElement)}
    size()
    window.addEventListener('resize',size)
    document.addEventListener('fullscreenchange',update)
    return ()=>{
      window.removeEventListener('resize',size)
      document.removeEventListener('fullscreenchange',update)
    }
  },[])
  useLayoutEffect(()=>{
    if(flat)return
    try{film.current=direct(surface.current!,stage.current!,()=>setFlat(true))}
    catch{setFlat(true)}
    return ()=>{film.current?.dispose();film.current=null}
  },[flat])
  const previous=useRef(take)
  useLayoutEffect(()=>{
    film.current?.go(frame,previous.current!==take)
    previous.current=take
  },[frame,take])
  useEffect(()=>{
    const el=stage.current!
    let timer=0
    function pointer(e:PointerEvent){
      const rect=el.getBoundingClientRect()
      el.classList.toggle('controls',e.clientY>rect.bottom-rect.height*.1)
      el.classList.add('awake')
      clearTimeout(timer)
      timer=window.setTimeout(()=>el.classList.remove('controls','awake'),2100)
    }
    el.addEventListener('pointermove',pointer)
    return ()=>{el.removeEventListener('pointermove',pointer);clearTimeout(timer)}
  },[])
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return
      const k=e.key.toLowerCase()
      if((k===' '||k==='enter')&&(e.target as Element)?.closest?.('button,a'))return
      if(e.repeat){if(forward.includes(k)||reverse.includes(k))e.preventDefault();return}
      if(k==='escape'){setBlank(false);setMenu(false)}
      else if(k==='b'||k==='.'||k===',')setBlank(!blank)
      else if(k==='f'||k==='f5')void fullscreen()
      else if(k==='d')setDots(!dots)
      else if(k==='m'){setMenu(!menu);setBlank(false)}
      else if(k==='home'||k==='r')restart()
      else if(k==='end')go(last)
      else if(/^[1-9]$/.test(k)&&+k<=sections.length)go(first(+k-1))
      else if(menu)return
      else if(forward.includes(k))go(index+(blank?0:1))
      else if(reverse.includes(k))go(index-(blank?0:1))
      else return
      e.preventDefault()
      stage.current?.classList.remove('controls','awake')
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })
  return <main ref={stage} tabIndex={-1} data-scene={frame.scene} data-step={frame.step}
    className={`stage ${flat?'flat':''} ${menu?'choosing':''} ${blank?'dark':''}`}
    onContextMenu={e=>{e.preventDefault();go(index-(blank||menu?0:1))}}
    onClick={e=>{
      if((e.target as Element).closest('button,a,nav,aside')){
        if(e.detail)stage.current?.focus()
      }else go(index+(blank||menu?0:1))
    }}>
    {!flat&&<canvas ref={surface} className="film" aria-label="Animated layers of the mathematical portrait"/>}
    <section className="act" aria-live="polite"><Scene key={take} frame={frame} flat={flat}/></section>
    {dots&&<div className="dots">{frames.map((_,i)=><i key={i} className={i===index?'lit':''}/>)}</div>}
    {menu&&<aside>
      <div className="eyebrow">Face by Function</div>
      {sections.map((label,i)=><button key={i} onClick={()=>go(first(i))} aria-current={i===frame.section?'step':undefined}>
        <span>{number(i+1)}</span>{label}<small>{duration(i)} s</small></button>)}
      <p>Click to advance　 ·　 Right-click to go back　 ·　 F fullscreen</p>
      <p>B blackout　 ·　 D progress　 ·　 R restart　 ·　 M close</p>
    </aside>}
    <nav aria-label="Presentation">
      <button aria-label="Sections" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}{sections[frame.section]}</button>
      <div className="track"><span style={{width:(index+1)*100/frames.length+'%'}}/></div>
      <output>{number(index+1)} / {frames.length}</output>
      <button aria-label="Previous" disabled={menu||!index} onClick={()=>go(index-1)}><ChevronLeft/></button>
      <button aria-label={index===last?'Restart':'Next'} disabled={menu} onClick={()=>index===last?restart():go(index+1)}>{index===last?<RotateCcw/>:<ChevronRight/>}</button>
      <button aria-label="Fullscreen" aria-pressed={full} onClick={fullscreen}>{full?<Minimize/>:<Maximize/>}</button>
    </nav>
    {notice&&<div role="status">{notice}</div>}
    <div className="blackout"/>
  </main>
}
createRoot(document.getElementById('root')!).render(printing?<Backup/>:<Deck/>)
