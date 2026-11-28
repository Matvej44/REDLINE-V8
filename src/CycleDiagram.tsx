import {motion,valveLift} from './mechanics'
/** Orthographic end view for devices without a WebGL context. */
export function CycleDiagram({angle}:{angle:number}){
 return <svg viewBox="-150 -168 300 230" className="cycle-diagram" role="img" aria-label="Animated V8 end view with a crank pin, two connecting rods and valve lift">
 <circle r="27" fill="#22242a" stroke="#9aa0a6"/>{[-1,1].map(bank=>{
 const m=motion(angle,bank,0), h=m.height*79, x=m.lateral*79, y=-m.axial*79
 return <g key={bank} transform={'rotate('+bank*45+')'}><path d="M-26 -121v77m52-77v77" stroke="#80858a" strokeWidth="5" fill="none"/>
 <path d={'M'+x+' '+y+' L0 '+(-h)} stroke="#c5c7c9" strokeWidth="8"/>
 <circle cx={x} cy={y} r="7" fill="#353940" stroke="#bbc0c4" strokeWidth="2"/>
 {m.cycle<1.6&&<rect x="-22" y="-125" width="44" height={Math.max(1,125-h-10)} fill="#ff5024" opacity=".8"/>}
 <rect x="-23" y={-h-10} width="46" height="20" rx="3" fill="#9da2a5"/>
 {[-6,-2].map(a=><line key={a} x1="-23" x2="23" y1={-h+a} y2={-h+a} stroke="#36393d"/>)}
 {[-1,1].map(v=><path key={v} transform={'translate('+v*11+' '+(valveLift(m.cycle,v<0)*79)+')'} d="M0 -144v18m-6 0H6" stroke="#ccd1d3" strokeWidth="3"/>)}</g>
 })}</svg>
}
