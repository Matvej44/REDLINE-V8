export interface Drive {
  scene:number; spread:number; angle:number; drag:number; tilt:number; mouse:number
  rpm:number; throttle:number; running:boolean; reduced:boolean; playing:boolean
  material:number; sceneProgress:number; ready:boolean
}
export function initialDrive():Drive{return {scene:1,spread:0,angle:0,drag:0,tilt:0,mouse:0,rpm:0,throttle:0,running:false,reduced:false,playing:true,material:0,sceneProgress:0,ready:false}}
export class MotorAudio {
  ctx?:AudioContext
  private gain?:GainNode
  private oscillator?:OscillatorNode
  private filter?:BiquadFilterNode
  async engage(){
    if(!this.ctx){
      this.ctx=new AudioContext()
      const ctx=this.ctx,o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain()
      const real=new Float32Array(40),imag=new Float32Array(40)
      for(let k=1;k<40;k++)imag[k]=(k%4===0?1.3:.38)/Math.pow(k,.72)
      o.setPeriodicWave(ctx.createPeriodicWave(real,imag));f.type='lowpass';f.Q.value=.65
      g.gain.value=0;o.connect(f).connect(g).connect(ctx.destination);o.start()
      this.oscillator=o;this.filter=f;this.gain=g
    }
    if(this.ctx.state==='suspended')await this.ctx.resume()
  }
  update(rpm:number,on:boolean,throttle:number){
    if(!this.ctx||!this.gain||!this.oscillator||!this.filter)return
    const t=this.ctx.currentTime
    this.oscillator.frequency.setTargetAtTime(Math.max(12,rpm/60),t,.025)
    this.filter.frequency.setTargetAtTime(210+rpm*.18+throttle*540,t,.08)
    this.gain.gain.setTargetAtTime(on && rpm>200 ? .12+.044*throttle : 0,t,.035)
  }
  dispose(){void this.ctx?.close()}
}
