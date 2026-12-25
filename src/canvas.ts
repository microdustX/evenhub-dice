type Paint = { color: number; style?: 'fill'|'stroke'; strokeWidth?: number; strokeCap?: CanvasLineCap }
export class Canvas {
  constructor(private ctx: CanvasRenderingContext2D, private mono=false) {}
  private apply(p:Paint) {
    const rgb=p.color; const c=this.mono?Math.round(0.2126*(rgb>>16)+0.7152*((rgb>>8)&255)+0.0722*(rgb&255)):0
    const color=this.mono?'rgb('+c+','+c+','+c+')':'#'+(rgb&0xffffff).toString(16).padStart(6,'0')
    this.ctx.fillStyle=this.ctx.strokeStyle=color; this.ctx.lineWidth=p.strokeWidth??1; this.ctx.lineCap=p.strokeCap??'butt'
  }
  save(){this.ctx.save()}
  restore(){this.ctx.restore()}
  translate(x:number,y:number){this.ctx.translate(x,y)}
  scale(x:number,y:number){this.ctx.scale(x,y)}
  rotate(r:number){this.ctx.rotate(r)}
  drawLine(p:Paint,x:number,y:number,x2:number,y2:number){this.apply(p);this.ctx.beginPath();this.ctx.moveTo(x,y);this.ctx.lineTo(x2,y2);this.ctx.stroke()}
  drawCircle(p:Paint,x:number,y:number,r:number){this.apply(p);this.ctx.beginPath();this.ctx.arc(x,y,r,0,Math.PI*2);if(p.style==='stroke')this.ctx.stroke();else this.ctx.fill()}
  drawRect(p:Paint,x:number,y:number,w:number,h:number,r=0){this.apply(p);this.ctx.beginPath();this.ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));if(p.style==='stroke')this.ctx.stroke();else this.ctx.fill()}
}
export type DrawHandler=(args:{canvas:Canvas,rect?:{x:number,y:number,width:number,height:number}})=>void
