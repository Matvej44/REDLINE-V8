import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {crankPhases, motion, radius, rodLength, valveLift} from './mechanics'

type P = [number,number,number]
const PI=Math.PI
export function buildEngine(compact=false){
  const root=new T.Group()
  const finish=(color:string,metalness:number,roughness:number)=>new T.MeshStandardMaterial({color,metalness,roughness})
  const cast=finish('#44484b',.78,.43), edge=finish('#aab2b5',.91,.24), dark=finish('#272b30',.79,.32), machined=finish('#d1d6d8',.96,.18), rubber=finish('#17181b',.15,.73), red=finish('#a00910',.62,.30), black=finish('#101215',.65,.29), brass=finish('#ad8a50',.82,.28)
  const heat=finish('#ff561a',.13,.49);heat.emissive.set('#ff4b0a');heat.emissiveIntensity=2
  const step=compact?16:26
  const sub=(parent:T.Group,p:P=[0,0,0])=>{const g=new T.Group();parent.add(g);g.position.set(...p);return g}
  const shape=(g:T.Group,geo:T.BufferGeometry,mat:T.Material,p:P,r:P=[0,0,0])=>{const m=new T.Mesh(geo,mat);m.position.set(...p);m.rotation.set(...r);g.add(m);return m}
  const box=(g:T.Group,p:P,d:P,mat:T.Material,bevel=.04)=>shape(g,new RoundedBoxGeometry(...d,1,bevel),mat,p)
  const cyl=(g:T.Group,p:P,rad:number,len:number,mat:T.Material,r:P=[0,0,0],n=step)=>shape(g,new T.CylinderGeometry(rad,rad,len,n),mat,p,r)
  const wheel=(g:T.Group,p:P,rad:number,len:number,mat:T.Material,n=step)=>cyl(g,p,rad,len,mat,[PI/2,0,0],n)
  const line=(g:T.Group,pts:P[],rad:number,mat:T.Material)=>shape(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),compact?14:24,rad,compact?7:10,false),mat,[0,0,0])
  const torus=(g:T.Group,p:P,rad:number,thick:number,mat:T.Material)=>shape(g,new T.TorusGeometry(rad,thick,10,step*2),mat,p)
  const bolt=(g:T.Group,p:P)=>{cyl(g,p,.065,.065,machined,[0,0,0],6);cyl(g,[p[0],p[1]+.035,p[2]],.028,.007,black,[0,0,0],6)}
  // Batch each rigid assembly by finish, retaining independent animation transforms.
  function batch(g:T.Group){
    const buckets=new Map<T.Material,T.BufferGeometry[]>()
    for(const obj of [...g.children]){if(!(obj instanceof T.Mesh))continue
      obj.updateMatrix();const geom=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry
      geom.applyMatrix4(obj.matrix);const list=buckets.get(obj.material)||[];list.push(geom);buckets.set(obj.material,list)
      obj.geometry.dispose();g.remove(obj)
    }
    buckets.forEach((geos,mat)=>{const mesh=new T.Mesh(mergeGeometries(geos,false),mat);g.add(mesh);geos.forEach(geo=>geo.dispose())})
  }
  const pieces:{part:T.Group,origin:T.Vector3,offset:T.Vector3,skin:boolean}[]=[]
  const assembly=(parent:T.Group,pos:P,offset:P,skin=true)=>{const part=sub(parent,pos);pieces.push({part,origin:part.position.clone(),offset:new T.Vector3(...offset),skin});return part}
  const sump=assembly(root,[0,-.62,0],[0,-.96,0])
  box(sump,[0,0,0],[1.4,.62,3.55],dark,.12)
  box(sump,[0,.28,0],[1.57,.13,3.72],edge)
  for(let z=-1.55;z<=1.56;z+=.28)box(sump,[0,-.12,z],[1.43,.42,.055],cast)
  batch(sump)
  const crank=sub(root)
  wheel(crank,[0,0,0],.18,3.65,machined)
  const stations=[-1.23,-.41,.41,1.23]
  stations.forEach((z,i)=>{const phase=crankPhases[i], x=radius*Math.sin(phase), y=radius*Math.cos(phase)
    wheel(crank,[x,y,z],.112,.46,machined)
    for(const dz of [-.245,.245]){const w=wheel(crank,[-x*.4,-y*.4,z+dz],.34,.14,dark);w.scale.x=.84}
  });batch(crank)
  const moving:{piston:T.Group,rod:T.Group,valves:T.Group[],flame:T.Mesh,bank:number,i:number}[]=[]
  const cams:T.Group[]=[]
  const liners:T.Group[]=[]
  for(const bank of [-1,1]){
    const side=sub(root);side.rotation.z=-bank*PI/4
    const body=assembly(side,[0,0,0],[0,0,0])
    const liner=sub(side);liners.push(liner)
    // A single machined deck with four open bores along each inclined bank.
    const deck=new T.Shape()
    const contour=[[-.36,-1.765],[.36,-1.765],[.435,-1.69],[.435,1.69],[.36,1.765],[-.36,1.765],[-.435,1.69],[-.435,-1.69]]
    contour.forEach(([x,y],j)=>j===0?deck.moveTo(x,y):deck.lineTo(x,y));deck.closePath()
    stations.forEach(z=>{
      const bore=new T.Path();bore.absarc(0,-z-bank*.095,.32,0,PI*2,true);deck.holes.push(bore)
    })
    const casting=new T.ExtrudeGeometry(deck,{depth:1.39,bevelEnabled:false,curveSegments:compact?8:14})
    casting.rotateX(-PI/2);shape(body,casting,cast,[0,.05,0])
    for(const x of [-.445,.445])for(let j=0;j<4;j++)box(body,[x,.4+j*.26,0],[.07,.07,3.49],dark)
    for(const z of stations){const lip=torus(body,[0,1.451,z+bank*.095],.329,.016,edge);lip.rotation.x=PI/2}
    const head=assembly(side,[0,1.57,0],[0,.69,0])
    box(head,[0,0,0],[1.04,.32,3.64],edge)
    box(head,[0,.09,0],[1.075,.06,3.68],dark)
    const cover=assembly(side,[0,1.82,0],[0,1.28,0])
    box(cover,[0,.01,0],[1.13,.16,3.76],black)
    box(cover,[0,.15,0],[1.06,.29,3.64],red,.12)
    box(cover,[0,.30,0],[.81,.09,3.37],dark,.035)
    for(let k=0;k<5;k++)box(cover,[(k-2)*.145,.355,0],[.041,.043,3.06],machined,.015)
    for(const x of [-.47,.47])for(let k=0;k<6;k++)bolt(cover,[x,.225,-1.57+k*.63])
    cyl(cover,[.15,.41,-1.16],.20,.11,black);cyl(cover,[.15,.477,-1.16],.145,.035,edge)
    batch(body);batch(head);batch(cover)
    const valveTrain=assembly(side,[0,0,0],[0,.89,0],false)
    for(const x of [-.21,.21]){const cam=sub(valveTrain,[x,1.83,0]);wheel(cam,[0,0,0],.073,3.45,machined)
      stations.forEach(z=>{for(const dz of [-.10,.10])wheel(cam,[0,.045,z+dz],.104,.095,dark)});batch(cam);cams.push(cam)}
    const external=assembly(root,[0,0,0],[bank*1.13,.16,0])
    const inlet=assembly(root,[0,0,0],[0,1.50,0])
    stations.forEach((z,i)=>{
      const zz=z+bank*.095
      shape(liner,new T.CylinderGeometry(.324,.324,.96,step,1,true,PI*.67,PI*.83),cast,[0,.96,zz])
      const piston=sub(side,[0,0,zz])
      cyl(piston,[0,0,0],.305,.29,edge)
      for(let j=0;j<3;j++)cyl(piston,[0,.13-j*.047,0],.312,.019,dark)
      const rod=sub(side,[0,0,zz])
      box(rod,[0,rodLength*.5,0],[.127,rodLength,.10],edge)
      box(rod,[0,rodLength*.5,.052],[.045,.69,.012],dark)
      for(const [h,r] of [[0,.155],[rodLength,.1]]){wheel(rod,[0,h,0],r,.14,edge);wheel(rod,[0,h,.073],r*.56,.013,dark)}
      batch(piston);batch(rod)
      const valves=[-1,1].map((v)=>{const g=sub(valveTrain,[v*.18,1.60,zz])
        for(const dz of [-.102,.102]){cyl(g,[0,0,dz],.08,.028,machined);cyl(g,[0,.125,dz],.023,.23,edge)
          for(let j=0;j<4;j++)cyl(g,[0,.16+j*.038,dz],.052,.019,dark)}
        batch(g);return g})
      const flame= cyl(side,[0,0,zz],.29,.14,heat)
      moving.push({piston,rod,valves,flame,bank,i})
      line(external,[[bank*1.36,1.08,z],[bank*1.72,.88,z],[bank*(1.85+i*.057),.35,z+.14],[bank*1.82,.17,.85+z*.27]],.124,machined)
      line(inlet,[[bank*.92,1.38,z],[bank*.79,1.82,z],[bank*.50,1.99,z],[bank*.19,1.89,z]],.174,dark)
      line(inlet,[[bank*.94,1.39,z+.09],[bank*.81,1.82,z+.09],[bank*.51,2.004,z+.09],[bank*.2,1.9,z+.09]],.017,edge)
    })
    // Compressor housing, intake bell, scroll outlet and charge pipe.
    const tx=bank*1.85
    wheel(external,[tx,.32,1.05],.38,.45,cast)
    torus(external,[tx,.32,1.29],.29,.098,edge)
    wheel(external,[tx,.32,1.31],.215,.055,black)
    for(let j=0;j<10;j++){const a=j*PI/5;const blade=box(external,[tx+Math.sin(a)*.113,.32+Math.cos(a)*.113,1.348],[.039,.188,.032],edge,.012);blade.rotation.z=-a+.48}
    wheel(external,[tx,.32,1.38],.06,.043,brass)
    line(external,[[tx,.62,1.04],[bank*2.05,1.10,1.02],[bank*1.8,1.43,.87],[bank*1.48,1.51,.85]],.148,edge)
    batch(external);batch(inlet);batch(liner)
  }
  const plenum=assembly(root,[0,1.99,0],[0,1.55,0])
  box(plenum,[0,0,0],[.73,.32,3.18],black,.14)
  for(const x of [-.18,0,.18])box(plenum,[x,.168,0],[.057,.036,2.83],cast,.018)
  wheel(plenum,[0,-.04,1.67],.245,.32,edge);wheel(plenum,[0,-.04,1.844],.181,.035,dark)
  batch(plenum)
  const timing=assembly(root,[0,0,1.86],[0,0,.92])
  const disks:T.Group[]=[]
  const centers=[[0,-.02,.39],[-1.16,1.12,.295],[1.16,1.12,.295],[.07,.94,.22]]
  centers.forEach(([x,y,r])=>{const w=sub(timing,[x,y,.02]);wheel(w,[0,0,0],r,.22,black)
    for(const dz of [-.12,.12])wheel(w,[0,0,dz],r,.04,edge)
    wheel(w,[0,0,.145],r*.83,.035,dark);wheel(w,[0,0,.184],r*.31,.061,machined,6)
    for(let k=0;k<6;k++){const a=k*PI/3;wheel(w,[r*.56*Math.sin(a),r*.56*Math.cos(a),.167],r*.135,.015,black)}
    batch(w);disks.push(w)})
  const path:P[]=[[-.28,-.29,0],[-1.37,.94,0],[-1.43,1.21,0],[-1.29,1.39,0],[-1.09,1.41,0],[.07,1.17,0],[1.10,1.41,0],[1.36,1.32,0],[1.45,1.10,0],[1.34,.91,0],[.28,-.29,0],[0,-.41,0],[-.28,-.29,0]]
  for(const dz of [-.06,0,.06])line(timing,path.map(([x,y])=>[x,y,dz]),.039,rubber)
  batch(timing)
  const shellFinishes=new Map<T.Material,T.Material>()
  for(const {part,skin} of pieces){if(skin)part.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return
    const source=obj.material
    if(!shellFinishes.has(source))shellFinishes.set(source,source.clone())
    obj.material=shellFinishes.get(source)
  })}
  function update(angle:number,explode:number,cut:number){
    for(const material of shellFinishes.values()){
      material.transparent=cut>.001&&cut<.999
      material.opacity=1-cut
      material.depthWrite=!material.transparent
    }
    for(const liner of liners)liner.visible=cut>.5
    for(const {part,origin,offset,skin} of pieces){part.position.copy(origin).addScaledVector(offset,explode);part.visible=!(skin&&cut>=.999)}
    const internalsVisible=cut>.001||explode>.015
    crank.visible=internalsVisible
    crank.rotation.z=-angle
    for(const c of cams){c.visible=internalsVisible;c.rotation.z=-angle*.5}
    for(const d of disks)d.rotation.z=-angle
    for(const {piston,rod,valves,flame,bank,i} of moving){
      piston.visible=rod.visible=internalsVisible
      valves.forEach(v=>v.visible=internalsVisible)
      if(!internalsVisible){flame.visible=false;continue}
      const m=motion(angle,bank,i);piston.position.y=m.height
      rod.position.x=m.lateral;rod.position.y=m.axial;rod.rotation.z=m.tilt
      valves.forEach((v,j)=>v.position.y=1.6-valveLift(m.cycle,j===0))
      flame.visible=cut>.5 && m.cycle<1.22
      if(flame.visible){const gap=Math.max(.015,1.57-m.height-.15);flame.position.y=1.57-gap/2;flame.scale.y=gap/.14}
    }
  }
  update(0,0,0)
  function dispose(){const mats=new Set<T.Material>();root.traverse(obj=>{if(obj instanceof T.Mesh){obj.geometry.dispose();mats.add(obj.material)}});mats.forEach(m=>m.dispose())}
  return {root,update,dispose}
}
