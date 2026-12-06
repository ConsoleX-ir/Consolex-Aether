import type { EffectId, EffectSetting } from "@/contracts/types";
interface P{x:number;y:number;vx:number;vy:number;r:number;a:number;tw:number}
export class ParticleEngine{
  private canvas:HTMLCanvasElement|null=null;private ctx:CanvasRenderingContext2D|null=null;private raf=0;private parts:P[]=[];private effects:Partial<Record<EffectId,EffectSetting>>={};private intensity=.7;private running=false;private w=0;private h=0;private dpr=1;
  attach(canvas:HTMLCanvasElement){this.canvas=canvas;this.ctx=canvas.getContext("2d");this.resize()}
  resize(){if(!this.canvas)return;this.dpr=Math.min(1.5,window.devicePixelRatio||1);const r=this.canvas.getBoundingClientRect();this.w=r.width;this.h=r.height;this.canvas.width=this.w*this.dpr;this.canvas.height=this.h*this.dpr;if(this.ctx)this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0)}
  setConfig(effects:Partial<Record<EffectId,EffectSetting>>,intensity:number){this.effects=effects;this.intensity=intensity;this.rebuild();if(this.anyActive()&&!this.running)this.start();else if(!this.anyActive())this.stop()}
  private anyActive():boolean{return(["rain","snow","particles","stars","dust"] as EffectId[]).some(id=>this.effects[id]?.enabled)}
  private rebuild(){this.parts=[];const add=(id:EffectId,count:number,make:()=>P)=>{const e=this.effects[id];if(!e?.enabled)return;const n=Math.round(count*e.intensity*this.intensity);for(let i=0;i<n;i++)this.parts.push(make())};
    const W=this.w||800,H=this.h||600;
    add("rain",140,()=>({x:Math.random()*W,y:Math.random()*H,vx:-1.2,vy:9+Math.random()*7,r:1,a:.25+Math.random()*.3,tw:0}));
    add("snow",90,()=>({x:Math.random()*W,y:Math.random()*H,vx:.3,vy:.6+Math.random()*1.2,r:1+Math.random()*2.2,a:.4+Math.random()*.5,tw:Math.random()*6.28}));
    add("dust",50,()=>({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.3,vy:(Math.random()-.5)*.2,r:.6+Math.random()*1.4,a:.12+Math.random()*.25,tw:Math.random()*6.28}));
    add("particles",40,()=>({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.4,vy:-.2-Math.random()*.4,r:1+Math.random()*2,a:.2+Math.random()*.3,tw:Math.random()*6.28}));
    add("stars",120,()=>({x:Math.random()*W,y:Math.random()*H*.7,vx:0,vy:0,r:.4+Math.random()*1.1,a:.3+Math.random()*.6,tw:Math.random()*6.28}))}
  start(){if(this.running||!this.ctx)return;this.running=true;const loop=()=>{if(!this.running)return;this.step();this.raf=requestAnimationFrame(loop)};this.raf=requestAnimationFrame(loop)}
  stop(){this.running=false;cancelAnimationFrame(this.raf);if(this.ctx)this.ctx.clearRect(0,0,this.w,this.h)}
  private step(){const c=this.ctx;if(!c)return;c.clearRect(0,0,this.w,this.h);const W=this.w,H=this.h;const rain=this.effects.rain?.enabled;
    for(const p of this.parts){p.tw+=.02;
      if(rain&&p.vy>5){p.x+=p.vx;p.y+=p.vy;if(p.y>H){p.y=-10;p.x=Math.random()*W}c.strokeStyle=`rgba(180,200,215,${p.a})`;c.lineWidth=p.r;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x+p.vx*1.6,p.y+p.vy*1.6);c.stroke();continue}
      p.x+=p.vx+Math.sin(p.tw)*.2;p.y+=p.vy;
      if(p.y>H+5)p.y=-5;if(p.y<-5)p.y=H+5;if(p.x>W+5)p.x=-5;if(p.x<-5)p.x=W+5;
      const flicker=p.vx===0&&p.vy===0?(.6+.4*Math.sin(p.tw*2)):1;
      c.fillStyle=`rgba(210,222,232,${p.a*flicker})`;c.beginPath();c.arc(p.x,p.y,p.r,0,6.283);c.fill()}}
  destroy(){this.stop();this.canvas=null;this.ctx=null}}