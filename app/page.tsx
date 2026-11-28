'use client'
import dynamic from 'next/dynamic'
import {useCallback,useEffect,useRef,useState} from 'react'
import gsap from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {initialDrive,MotorAudio} from '../src/runtime'
import {motion,tau} from '../src/mechanics'
import Performance from '../src/Performance'
import {CycleDiagram} from '../src/CycleDiagram'
const Stage=dynamic(()=>import('../src/EngineStage'),{ssr:false})
const chapters=['Ignition','Overview','Engine anatomy','Internal combustion','Take control','Performance','Engineering','Finale']
const ids=['ignition','overview','anatomy','combustion','control','performance','engineering','finale']
const phases=['Power','Exhaust','Intake','Compression']
const techniques=[
 ['Cast aluminium','A deep-skirt block ties both cylinder banks to the crankcase. Fine ribs stiffen the casting around each bore.'],
 ['Forged steel','Four offset crank throws convert the motion of eight connecting rods into rotation about a single axis.'],
 ['Twin turbochargers','Each bank feeds a dedicated turbine. The paired compressors return charge air to a shared intake plenum.']]
function Mark(){return <span className="wordmark"><i aria-hidden="true"><b/><b/><b/></i> REDLINE<span>®</span></span>}
function Volume({on}:{on:boolean}){return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M3 9h4l5-4v14l-5-4H3z"/>{on?<path d="M15 8q4 4 0 8m3-11q6 7 0 14"/>:<path d="m16 9 5 6m0-6-5 6"/>}</svg>}
function Kicker({n,children}:{n:string;children:React.ReactNode}){return <div className="kicker"><i/>{n}<span>/</span>{children}</div>}
export default function Page(){
 const drive=useRef(initialDrive()),audio=useRef<MotorAudio|null>(null),section=useRef(1)
 const [intro,setIntro]=useState(true),[chapter,change]=useState(1),[menu,setMenu]=useState(false),[loaded,setLoaded]=useState(false),[fallback,setFallback]=useState(false),[muted,setMuted]=useState(true),[running,setRunning]=useState(false),[rpm,setRpm]=useState(0),[throttle,setThrottle]=useState(0),[playing,play]=useState(true),[cycle,setCycle]=useState(0),[material,select]=useState(0),[spread,setSpread]=useState(0)
 const sound=useRef(false),dragStart=useRef<{x:number,y:number,yaw:number,tilt:number}|null>(null),pedal=useRef(false)
 const indexButton=useRef<HTMLButtonElement>(null),indexPanel=useRef<HTMLElement>(null),introTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)
 const ready=useCallback(()=>setLoaded(true),[]),fail=useCallback(()=>{setFallback(true);setLoaded(false)},[])
 const jump=(n:number)=>{setMenu(false);if(n===0){replay();return}document.getElementById(ids[n])?.scrollIntoView({behavior:drive.current.reduced?'instant':'smooth'})}
 const replay=()=>{const d=drive.current;d.drag=0;d.tilt=0;d.throttle=0;d.rpm=0;d.running=false;d.angle=0;d.material=0;d.playing=!d.reduced;pedal.current=false;setRunning(false);setThrottle(0);setRpm(0);select(0);play(d.playing);window.scrollTo({top:0,behavior:'instant'});setIntro(true);clearTimeout(introTimer.current);introTimer.current=setTimeout(()=>setIntro(false),d.reduced?100:1250)}
 useEffect(()=>{
  const d=drive.current,media=matchMedia('(prefers-reduced-motion: reduce)')
  const pref=()=>{d.reduced=media.matches;d.playing=!media.matches;play(d.playing)}
  pref();media.addEventListener('change',pref);introTimer.current=setTimeout(()=>setIntro(false),d.reduced?100:1250)
  gsap.registerPlugin(ScrollTrigger)
  const sections=Array.from(document.querySelectorAll<HTMLElement>('main > section'))
  function location(){
   const heroHeight=sections[0].offsetHeight
   const travel=Math.min(1,Math.max(0,window.scrollY/heroHeight))
   document.documentElement.style.setProperty('--stage-travel',String(travel*travel*(3-2*travel)))
   const readingTop=matchMedia('(max-width:480px)').matches ? parseFloat(getComputedStyle(sections[0].parentElement!).paddingTop) : 0
   const center=readingTop+(innerHeight-readingTop)*.37;let active=1
   for(const el of sections){if(el.getBoundingClientRect().top<=(readingTop?center:innerHeight*.48))active=Number(el.dataset.index)}
   const el=sections[active-1],rect=el.getBoundingClientRect(),progress=Math.max(0,Math.min(1,(readingTop-rect.top)/Math.max(1,rect.height-innerHeight*.4)))
   d.sceneProgress=progress
   if(section.current!==active){
    if(active!==4){d.running=false;pedal.current=false;d.rpm=0;d.throttle=0;setRunning(false);setThrottle(0);setRpm(0)}
    section.current=active;d.scene=active;d.drag=0;d.tilt=0;change(active)
   }
   if(active===2){d.spread=Math.min(1,.26+progress*1.5);setSpread(Math.round(d.spread*100))}
  }
  const timeline=ScrollTrigger.create({start:0,end:'max',onUpdate:location,onRefresh:location})
  const animations=media.matches?[]:sections.slice(1).map(el=>gsap.fromTo(el.querySelector('h2'),{y:22,opacity:.45},{y:0,opacity:1,scrollTrigger:{trigger:el,start:'top 94%',end:'top 49%',scrub:true}}))
  location()
  let id=0,last=performance.now(),stamp=0
  function tick(t:number){const elapsed=Math.max(0,(t-last)/1000),dt=Math.min(elapsed,.1);last=t
   if(!document.hidden){
    const gas=pedal.current?1:d.throttle
    const limit=gas>.985&&d.rpm>8250
    const target=d.running?800+7700*gas-(limit&&Math.floor(t/90)%2?180:0):0
    d.rpm+=(target-d.rpm)*(1-Math.exp(-elapsed*(d.running?3:7)))
    if(d.scene===4)d.angle=(d.angle+d.rpm/60*tau*dt)%(2*tau)
    else if(d.scene===3?d.playing:!d.reduced)d.angle=(d.angle+dt*(d.scene===3?2.4:1.65))%(2*tau)
    audio.current?.update(d.scene===4?d.rpm:800,sound.current&&(d.scene!==4||d.running)&&!(limit&&Math.floor(t/54)%3===0),gas)
    if(t-stamp>83){stamp=t;if(d.scene===4)setRpm(Math.round(d.rpm/10)*10);if(d.scene===3)setCycle(motion(d.angle,-1,0).cycle)}
   }
   id=requestAnimationFrame(tick)
  }
  const silence=()=>{if(document.hidden){audio.current?.update(0,false,0);pedal.current=false}}
  const release=()=>{pedal.current=false}
  document.addEventListener('visibilitychange',silence);window.addEventListener('blur',release)
  id=requestAnimationFrame(tick)
  return()=>{cancelAnimationFrame(id);clearTimeout(introTimer.current);timeline.kill();animations.forEach(a=>{a.scrollTrigger?.kill();a.kill()});media.removeEventListener('change',pref);document.removeEventListener('visibilitychange',silence);window.removeEventListener('blur',release);audio.current?.dispose();audio.current=null}
 },[])
 useEffect(()=>{if(!menu)return;const old=document.body.style.overflow;document.body.style.overflow='hidden'
  indexPanel.current?.querySelector('button')?.focus()
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){setMenu(false);indexButton.current?.focus()}if(e.key==='Tab'){const buttons=indexPanel.current?.querySelectorAll('button');if(!buttons?.length)return;const first=buttons[0],last=buttons[buttons.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}}
  window.addEventListener('keydown',key);return()=>{document.body.style.overflow=old;window.removeEventListener('keydown',key)}
 },[menu])
 async function toggleSound(){if(!sound.current){try{audio.current??=new MotorAudio();await audio.current.engage()}catch{return}}sound.current=!sound.current;setMuted(!sound.current)}
 function toggleRun(){const d=drive.current;d.running=!d.running;setRunning(d.running);if(!d.running){pedal.current=false;d.throttle=0;setThrottle(0)}}
 function scrub(deg:number){const d=drive.current;d.playing=false;play(false);d.angle=deg*Math.PI/180-Math.PI/4;setCycle(deg*Math.PI/180)}
 function spreadTo(v:number){drive.current.spread=v;setSpread(Math.round(v*100))}
 const stageImage=chapter===3?'cycle':chapter===2?'anatomy':'hero'
 return <><header><button className="brand" aria-label="Redline overview" onClick={()=>jump(1)}><Mark/></button><span className="header-caption">POWERTRAIN DIVISION</span><div className="header-end"><button onClick={toggleSound} aria-pressed={!muted} aria-label={muted?'Enable sound':'Mute sound'}><Volume on={!muted}/><span>SOUND {muted?'OFF':'ON'}</span></button><button ref={indexButton} aria-expanded={menu} onClick={()=>setMenu(!menu)}>INDEX <i className="gridicon"/></button></div></header>
 <div className={'studio s'+chapter} aria-hidden><div className="glow"/><div className="dust"/><div className="giant">V8</div></div>
 <div className={'stage stage-'+chapter} aria-label="Engine model" onPointerMove={e=>{const d=drive.current;d.mouse=e.clientX/window.innerWidth-.5;if(dragStart.current){const p=dragStart.current;d.drag=p.yaw+(e.clientX-p.x)*.012;d.tilt=Math.max(-.45,Math.min(.45,p.tilt+(e.clientY-p.y)*.003))}}} onPointerDown={e=>{if(fallback)return;dragStart.current={x:e.clientX,y:e.clientY,yaw:drive.current.drag,tilt:drive.current.tilt};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerUp={()=>dragStart.current=null} onPointerCancel={()=>dragStart.current=null}>
 <img className={'poster '+(loaded || fallback && chapter===3?'invisible':'')} style={fallback&&chapter===2?{opacity:spread/100}:undefined} src={'/'+stageImage+'.webp'} alt={'Studio rendering of the '+(chapter===3?'V8 crank train':chapter===2?'exploded V8':'assembled V8 engine')}/>
 {fallback&&chapter===2&&<img className="poster" style={{opacity:1-spread/100}} src="/hero.webp" alt="Assembled reference"/>}
 {fallback&&chapter===3&&<CycleDiagram angle={drive.current.angle}/>}
 {!fallback&&<div className={'live '+(loaded?'show':'')}><Stage drive={drive} ready={ready} fail={fail}/></div>}
 </div>
 <main>
 <section id="overview" data-index="1" className="hero">
 <div className="hero-copy"><Kicker n="01">POWERTRAIN SERIES</Kicker><h1>REDLINE <em>V8</em></h1><p className="slogan">ENGINEERED BEYOND LIMITS.</p><p className="lede">An interactive study of the 4.0-litre twin-turbo V8. Explore the architecture behind the power.</p><button className="primary" onClick={()=>jump(2)}>Explore the engine <span className="cross">＋</span></button></div>
 <div className="technical"><i/> RL–V8 / ASSEMBLY<br/><span>FRONT THREE-QUARTER</span></div><div className="orbit-hint">{fallback?'STUDIO RENDER':'DRAG TO ROTATE'}</div>
 <div className="specstrip">{[['4.0','L','DISPLACEMENT'],['720','HP','PEAK POWER'],['850','Nm','PEAK TORQUE'],['8,500','RPM','REDLINE']].map(([v,u,label])=><div key={label}><small>{label}</small><strong>{v}<b>{u}</b></strong></div>)}</div>
 </section>
 <section id="anatomy" data-index="2" className="chapter anatomy"><div className="copy"><Kicker n="03">EXPLODED VIEW</Kicker><h2>ENGINE <br/><em>ANATOMY.</em></h2><p>The intake lifts clear of the valley. Cylinder heads separate along the bank axes while the timing drive slides forward off the crankshaft.</p><label className="range-label" htmlFor="spread">ASSEMBLY SEPARATION <b>{spread}%</b></label><input id="spread" type="range" value={spread} min="0" max="100" onChange={e=>spreadTo(+e.target.value/100)}/><div className="legend">01 Intake plenum<br/>02 Cylinder heads<br/>03 Timing drive</div></div><div className="part-labels" aria-hidden><span>01 / PLENUM</span><span>02 / HEAD</span><span>03 / DRIVE</span></div></section>
 <section id="combustion" data-index="3" className="chapter"><div className="copy"><Kicker n="04">720° CYCLE</Kicker><h2>INTERNAL <br/><em>COMBUSTION.</em></h2><p>Follow the reference cylinder through two crank revolutions. The cams turn at half crank speed, opening four valves per cylinder.</p><div className="phase-list">{phases.map((p,i)=><button key={p} aria-pressed={Math.floor(cycle/Math.PI)%4===i} onClick={()=>scrub(i*180+50)}>{p}</button>)}</div><label htmlFor="crank" className="range-label">REFERENCE CYLINDER <b>{Math.min(719,Math.round(cycle*180/Math.PI))}°</b></label><input id="crank" type="range" min="0" max="719" value={Math.min(719,Math.round(cycle*180/Math.PI))} onChange={e=>scrub(+e.target.value)}/><button className="outline" onClick={()=>{drive.current.playing=!playing;play(!playing)}}>{playing?'Pause cycle':'Play cycle'}</button></div></section>
 <section id="control" data-index="4" className="chapter"><div className="copy"><Kicker n="05">ENGINE SIMULATOR</Kicker><h2>TAKE <em>CONTROL.</em></h2><div className="tach"><strong>{rpm.toLocaleString('en-US')}</strong> RPM <span>{running?(rpm>8250?'LIMITER':'RUNNING'):'STOPPED'}</span><div className="meter"><i style={{width:rpm/85+'%'}}/></div></div><label className="range-label" htmlFor="gas">THROTTLE <b>{Math.round(throttle*100)}%</b></label><input id="gas" type="range" disabled={!running} min="0" max="100" value={Math.round(throttle*100)} onChange={e=>{drive.current.throttle=+e.target.value/100;setThrottle(drive.current.throttle)}}/><div className="buttons"><button className="primary" onClick={toggleRun}>{running?'Stop engine':'Start engine'}</button><button className="outline pedal" disabled={!running} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pedal.current=true}} onPointerUp={()=>pedal.current=false} onPointerCancel={()=>pedal.current=false} onLostPointerCapture={()=>pedal.current=false} onKeyDown={e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();pedal.current=true}}} onKeyUp={()=>pedal.current=false} onBlur={()=>pedal.current=false}>Hold to rev</button></div></div></section>
 <section id="performance" data-index="5" className="chapter"><div className="copy"><Kicker n="06">OUTPUT MAP</Kicker><h2>PERFORMANCE<em>.</em></h2><p>4.0L twin-turbo V8 · 32 valves</p><Performance/></div></section>
 <section id="engineering" data-index="6" className="chapter"><div className="copy"><Kicker n="07">MATERIAL STUDIES</Kicker><h2>ENGINEERING<em>.</em></h2><div className="tabs">{techniques.map(([name],i)=><button key={name} onClick={()=>{select(i);drive.current.material=i}} aria-pressed={material===i}>{'0'+(i+1)} / {name}</button>)}</div><p>{techniques[material][1]}</p></div></section>
 <section id="finale" data-index="7" className="chapter finale"><div className="copy"><Kicker n="08">FINALE</Kicker><h2>REDLINE <em>V8</em></h2><p className="slogan">ENGINEERED BEYOND LIMITS.</p><button className="primary" onClick={replay}>Replay ignition <span>↻</span></button></div></section>
 </main>
 <footer><span className="location"><b>{String(chapter+1).padStart(2,'0')}</b> / 08 <i/> {chapters[chapter]}</span><div className="ticks">{chapters.slice(1).map((name,i)=><button key={name} aria-label={'Go to '+name} aria-current={chapter===i+1?'step':undefined} onClick={()=>jump(i+1)}><i/></button>)}</div><span className="scroll-hint">SCROLL TO EXPLORE <b>↓</b></span></footer>
 {menu&&<nav className="index-panel" ref={indexPanel} aria-label="Chapter index" role="dialog" aria-modal="true"><div><div className="index-top">CHAPTER INDEX<button onClick={()=>{setMenu(false);indexButton.current?.focus()}}>Close ×</button></div>{chapters.map((c,i)=><button className="chapter-link" onClick={()=>jump(i)} key={c}><small>0{i+1}</small>{c}<span>↗</span></button>)}</div></nav>}
 {intro&&<div className="ignition"><Mark/><span>01 / IGNITION</span><i/><button onClick={()=>setIntro(false)}>Skip ignition</button></div>}
 </>
}
