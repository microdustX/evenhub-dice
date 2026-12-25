// Even Hub exposes an opaque three-float IMU sample, not documented rad/s.
// Calibrate in the observed units instead of assuming RayNeo gyro scaling.
export type Vec=readonly [number,number,number]
type Profile={base:Vec,right:Vec,down:Vec,noise:number}
const sub=(a:Vec,b:Vec):Vec=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const dot=(a:Vec,b:Vec)=>a.reduce((n,v,i)=>n+v*b[i],0)
const norm=(v:Vec)=>Math.hypot(...v)
const scale=(a:Vec,s:number):Vec=>[a[0]*s,a[1]*s,a[2]*s]
const average=(s:Vec[]):Vec=>[0,1,2].map(i=>s.reduce((n,v)=>n+v[i],0)/s.length) as unknown as Vec
export class Motion {
  profile?:Profile
  phase:0|1|2|3=0
  private samples:Vec[]=[]
  private base:Vec=[0,0,0]
  private right:Vec=[0,0,0]
  private noise=0
  private ready=false
  private quietSince=0
  private lastNudge=0
  private lastAt=-Infinity
  begin(){this.phase=1;this.samples=[];this.ready=false}
  cancel(){this.phase=0;this.samples=[];this.ready=false}
  get sampleCount(){return this.samples.length}
  /** User confirms neutral, right movement, then down movement. */
  confirm():boolean {
    if(this.samples.length<4 || !this.phase)return false
    if(this.phase===1){this.base=average(this.samples);this.noise=Math.max(...this.samples.map(v=>norm(sub(v,this.base))),1e-6);this.phase=2;this.samples=[];return true}
    const values=this.samples.map(v=>sub(v,this.base)).sort((a,b)=>norm(b)-norm(a))
    if(this.phase===2){if(norm(values[0])<this.noise*4)return false;this.right=values[0];this.phase=3;this.samples=[];return true}
    const r=scale(this.right,1/norm(this.right))
    const projected=values.map(v=>sub(v,scale(r,dot(v,r)))).sort((a,b)=>norm(b)-norm(a))
    const d=projected[0]
    if(norm(d)<this.noise*4)return false
    this.profile={base:this.base,right:this.right,down:d,noise:this.noise};this.cancel();return true
  }
  reset(){this.ready=false;this.quietSince=0;this.lastNudge=0;this.lastAt=-Infinity}
  feed(v:Vec,t:number,rolling:boolean,sensitivity:number,reverseX:boolean,reverseY:boolean):{x:number,y:number,nudge:boolean}|undefined {
    if(!v.every(Number.isFinite)||!Number.isFinite(t)||t<=this.lastAt)return
    if(t-this.lastAt>1000)this.reset()
    this.lastAt=t
    if(this.phase){this.samples.push(v);if(this.samples.length>160)this.samples.shift();return}
    const p=this.profile;if(!p)return
    const delta=sub(v,p.base)
    const x=dot(delta,p.right)/dot(p.right,p.right)*(reverseX?-1:1)
    const y=dot(delta,p.down)/dot(p.down,p.down)*(reverseY?-1:1)
    const strength=Math.hypot(x,y);const gate=[0.48,0.75,1.05][sensitivity]??0.48
    if(strength<0.18){if(!this.quietSince)this.quietSince=t;if(t-this.quietSince>300)this.ready=true;return}
    this.quietSince=0
    if(rolling){if(strength>=gate&&t-this.lastNudge>160){this.lastNudge=t;return{x,y,nudge:true}};return}
    if(!this.ready||strength<gate)return
    this.ready=false;return{x:x/strength,y:y/strength,nudge:false}
  }
}
