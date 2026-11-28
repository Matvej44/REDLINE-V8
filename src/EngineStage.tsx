'use client'
import {Canvas,useFrame,useThree} from '@react-three/fiber'
import {AdaptiveDpr} from '@react-three/drei'
import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {useEffect,useMemo,useRef,useState,Component, type ReactNode,type RefObject} from 'react'
import {buildEngine} from './model'
import type {Drive} from './runtime'

function Model({drive,ready}:{drive:RefObject<Drive>,ready:()=>void}){
  const {gl,scene,camera,viewport,performance}=useThree()
  const small=useMemo(()=>matchMedia('(max-width:700px)').matches,[])
  const engine=useMemo(()=>buildEngine(small),[small])
  const rim=useRef<T.DirectionalLight>(null)
  const spread=useRef(0),cut=useRef(0),pitch=useRef(0)
  const slowFrames=useRef(0),counter=useRef(0), elapsed=useRef(0), yaw=useRef(0), scale=useRef(1)
  useEffect(()=>{
    const room=new RoomEnvironment()
    const generator=new T.PMREMGenerator(gl);const env=generator.fromScene(room,.035)
    scene.environment=env.texture;scene.environmentIntensity=1.05
    camera.position.set(6.1,4.45,6.9);camera.lookAt(0,.73,0);camera.updateProjectionMatrix()
    room.dispose();generator.dispose()
    return ()=>{scene.environment=null;env.dispose();engine.dispose()}
  },[engine,gl,scene,camera])
  useFrame((_,dt)=>{
    const d=drive.current;if(document.hidden)return
    elapsed.current+=Math.min(dt,.08)
    const ease=d.reduced?1:1-Math.exp(-Math.min(dt,.1)*4.5)
    const orbit=d.reduced?0:Math.sin(elapsed.current*.17)*.11+d.mouse*.065+d.sceneProgress*.14
    const poses=[0,0,.10,-.56,.2,.15,[.63,-.84,.05][d.material],-.24]
    yaw.current+=((poses[d.scene]||0)+d.drag+orbit-yaw.current)*ease
    spread.current+=((d.scene===2?d.spread:0)-spread.current)*ease
    const exposed=d.scene===3||(d.scene===6&&d.material===1)
    cut.current+=(Number(exposed)-cut.current)*ease
    pitch.current+=(d.tilt-pitch.current)*ease
    const framing=(d.scene===6?1.17:1)-.29*spread.current
    scale.current+=(framing-scale.current)*ease
    const s=Math.min(viewport.width/5.52,viewport.height/4.42)*scale.current
    engine.root.scale.setScalar(s)
    engine.root.rotation.set(pitch.current,yaw.current,0)
    if(rim.current)rim.current.intensity+=( (d.scene===7?11:4.5)+Math.min(elapsed.current,1.3)-rim.current.intensity)*ease
    engine.root.position.y=.73-s*.69+(d.reduced?0:Math.sin(elapsed.current*1.04)*.035)
    engine.root.position.x=d.scene===4&&d.running&&!d.reduced?Math.sin(d.angle)*.016*(d.rpm/8500):0
    engine.update(d.angle,spread.current,cut.current)
    if(++counter.current===2)ready()
    slowFrames.current=dt>.055?slowFrames.current+1:0
    if(slowFrames.current>=3){performance.regress();slowFrames.current=0}
  })
  return <><hemisphereLight intensity={1.4} color="#f2f5ff" groundColor="#3d1012"/><directionalLight position={[1,6,4]} intensity={3}/><directionalLight position={[-5,2,2]} color="#dee8ff" intensity={2.4}/><directionalLight ref={rim} position={[0,2,-4]} color="#ff2020" intensity={6}/><primitive object={engine.root}/><AdaptiveDpr/></>
}
class Boundary extends Component<{children:ReactNode;fail:()=>void},{broken:boolean}>{
 state={broken:false};static getDerivedStateFromError(){return {broken:true}}
 componentDidCatch(){this.props.fail()}
 render(){return this.state.broken?null:this.props.children}
}
export default function EngineStage({drive,ready,fail}:{drive:RefObject<Drive>;ready:()=>void;fail:()=>void}){
 const [visible,setVisible]=useState(true),[supported,setSupported]=useState(false)
 useEffect(()=>{
   try{
     const canvas=document.createElement('canvas')
     const context=canvas.getContext('webgl2')
     if(!context){fail();return}
     context.getExtension('WEBGL_lose_context')?.loseContext()
     setSupported(true)
   }catch{fail()}
 },[fail])
 useEffect(()=>{const update=()=>setVisible(!document.hidden);document.addEventListener('visibilitychange',update);return()=>document.removeEventListener('visibilitychange',update)},[])
 if(!supported)return null
 return <Boundary fail={fail}><Canvas orthographic camera={{position:[6.1,4.45,6.9],zoom:100,near:.01,far:80}} dpr={[1,Math.min(window.devicePixelRatio,1.6)]} performance={{min:.55}} frameloop={visible?'always':'never'} gl={{alpha:true,antialias:true,powerPreference:'high-performance'}} onCreated={({gl})=>{gl.setClearColor(0,0);gl.domElement.addEventListener('webglcontextlost',fail,{once:true})}}>
 <Model drive={drive} ready={ready}/></Canvas></Boundary>
}
