import {useEffect,useRef,useState} from 'react'
import gsap from 'gsap'
import {curve,dyno} from './mechanics'
export default function Performance(){
 const [rpm,set]=useState(5200)
 const readings=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const node=readings.current
  if(!node||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const animations:gsap.core.Tween[]=[]
  const observer=new IntersectionObserver(entries=>{
   if(!entries.some(entry=>entry.isIntersecting))return
   for(const el of node.querySelectorAll<HTMLElement>('[data-peak]')){
    const state={value:0}
    animations.push(gsap.to(state,{value:Number(el.dataset.peak),duration:1.05,ease:'power2.out',onUpdate:()=>{el.textContent=Math.round(state.value).toLocaleString('en-US')}}))
   }
   observer.disconnect()
  })
  observer.observe(node)
  return ()=>{observer.disconnect();animations.forEach(a=>a.kill())}
 },[])
 const x=(n:number)=>26+(n-800)/7700*448, y=(n:number)=>143-n/900*123
 const points=Array.from({length:78},(_,i)=>800+i*100)
 const line=(key:'hp'|'torque')=>points.map((n,i)=>(i?'L':'M')+x(n).toFixed(2)+' '+y(dyno(n)[key]).toFixed(2)).join(' ')
 const values=dyno(rpm)
 return <div className="chart"><div className="peaks" ref={readings}>{[[720,'HP'],[850,'Nm'],[8500,'RPM']].map(([n,unit])=><span key={unit}><b data-peak={n}>{Number(n).toLocaleString('en-US')}</b> {unit}</span>)}</div><div className="chart-read"><b>{rpm.toLocaleString('en-US')} RPM</b><span className="power">{values.hp} HP</span><span>{values.torque} Nm</span></div>
 <svg viewBox="0 0 500 168" role="img" aria-label="Illustrative power in horsepower and torque in newton-metres versus RPM">{[0,300,600,900].map(n=><g key={n}><line x1="26" x2="474" y1={y(n)} y2={y(n)} stroke="#333"/><text x="0" y={y(n)+3}>{n}</text></g>)}<path d={line('hp')} fill="none" stroke="#ff3434" strokeWidth="3"/><path d={line('torque')} fill="none" stroke="#bec4c8" strokeWidth="2"/><line x1={x(rpm)} x2={x(rpm)} y1="12" y2="144" stroke="#777" strokeDasharray="3 3"/>{(['hp','torque'] as const).map(k=><circle key={k} cx={x(rpm)} cy={y(values[k])} r="4" fill={k==='hp'?'#ff3434':'#bec4c8'}/>)}{[800,3000,5200,8500].map(n=><text key={n} x={x(n)} y="162" textAnchor="middle">{n}</text>)}</svg>
 <input aria-label="Inspect performance at RPM" type="range" min="800" max="8500" step="100" value={rpm} onChange={e=>set(+e.target.value)}/><small>Concept curves and specifications. Illustrative values, without dynamometer testing.</small></div>
}
