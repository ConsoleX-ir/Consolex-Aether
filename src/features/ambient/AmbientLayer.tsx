import { useEffect, useRef, useMemo } from "react";
import { useSettings } from "@/state/settings";
import { effectiveReducedMotion } from "@/state/settings";
import { GRADIENTS, CANVAS_EFFECTS } from "@/state/defaults";
import { findMedia, mediaUrl } from "@/lib/media";
import { ParticleEngine } from "@/features/ambient/particleEngine";
import type { EffectId } from "@/contracts/types";
const SCENES:Record<string,string>={aurora:"radial-gradient(80% 60% at 30% 20%, rgba(60,140,160,.25), transparent 60%), radial-gradient(70% 50% at 70% 60%, rgba(80,120,180,.18), transparent 60%), #070b0e",ember:"radial-gradient(80% 60% at 60% 80%, rgba(200,110,60,.22), transparent 60%), radial-gradient(60% 40% at 30% 30%, rgba(160,80,50,.15), transparent 60%), #0b0806",tide:"radial-gradient(90% 70% at 50% 100%, rgba(40,110,130,.25), transparent 60%), #06090c",nebula:"radial-gradient(70% 55% at 40% 35%, rgba(120,90,160,.2), transparent 60%), radial-gradient(60% 45% at 70% 65%, rgba(70,110,150,.16), transparent 60%), #08070c"};
export function AmbientLayer({systemReduced}:{systemReduced:boolean}){
  const bg=useSettings(s=>s.background);const media=useSettings(s=>s.media);const reduced=useSettings(s=>effectiveReducedMotion(s,systemReduced));
  const canvasRef=useRef<HTMLCanvasElement>(null);const engineRef=useRef<ParticleEngine|null>(null);const videoRef=useRef<HTMLVideoElement>(null);
  const canvasEffects=useMemo(()=>{const o:Partial<Record<EffectId,{enabled:boolean;intensity:number}>>={};for(const id of CANVAS_EFFECTS)o[id]=bg.effects[id];return o},[bg.effects]);
  useEffect(()=>{const eng=new ParticleEngine();engineRef.current=eng;if(canvasRef.current)eng.attach(canvasRef.current);const onResize=()=>eng.resize();window.addEventListener("resize",onResize);const onVis=()=>{document.documentElement.dataset.hidden=document.hidden?"1":"0";if(document.hidden)eng.stop();else eng.setConfig(canvasEffects,bg.motion)};document.addEventListener("visibilitychange",onVis);return()=>{window.removeEventListener("resize",onResize);document.removeEventListener("visibilitychange",onVis);eng.destroy()}},[]);
  useEffect(()=>{engineRef.current?.setConfig(reduced?{}:canvasEffects,reduced?0:bg.motion)},[canvasEffects,bg.motion,reduced]);
  useEffect(()=>{const v=videoRef.current;if(!v)return;v.playbackRate=bg.speed;v.volume=bg.volume;v.muted=bg.volume===0;if(document.hidden||reduced)v.pause();else v.play().catch(()=>{})},[bg.speed,bg.volume,bg.kind,bg.source,reduced]);
  const item=bg.kind==="image"||bg.kind==="video"?findMedia(media,bg.source):undefined;
  const filter=`brightness(${bg.brightness}) saturate(${bg.saturation}) contrast(${bg.contrast}) blur(${bg.blur}px)`;
  const cssBg=bg.kind==="gradient"?(GRADIENTS[bg.source]?.css??GRADIENTS["obsidian-night"].css):bg.kind==="procedural"?(SCENES[bg.scene]??SCENES.aurora):undefined;
  const fx=(id:EffectId)=>bg.effects[id]?.enabled&&!reduced;
  return <div className="fixed inset-0 -z-10 overflow-hidden" aria-hidden>
    <div className="absolute inset-0" style={{filter,background:cssBg}}>
      {bg.kind==="image"&&item&&<img src={mediaUrl(item)} alt="" className="w-full h-full object-cover"/>}
      {bg.kind==="video"&&item&&<video ref={videoRef} src={mediaUrl(item)} className="w-full h-full object-cover" loop muted playsInline autoPlay/>}
      {bg.kind==="procedural"&&<div className="absolute inset-0 ae-anim" style={{animation:"ae-drift 40s ease-in-out infinite alternate",background:SCENES[bg.scene]}}/>}
    </div>
    <canvas ref={canvasRef} className="absolute inset-0 w-full h-full ae-anim"/>
    {fx("fog")&&<div className="ae-fx"><div className="ae-fog-layer ae-anim" style={{opacity:bg.effects.fog.intensity}}/></div>}
    {fx("clouds")&&<div className="ae-fx"><div className="ae-clouds-layer ae-anim" style={{opacity:bg.effects.clouds.intensity}}/></div>}
    {fx("rays")&&<div className="ae-fx"><div className="ae-rays-layer ae-anim" style={{opacity:bg.effects.rays.intensity}}/></div>}
    {fx("condensation")&&<div className="ae-fx"><div className="ae-condensation-layer" style={{opacity:bg.effects.condensation.intensity*.6}}/></div>}
    {fx("reflections")&&<div className="ae-fx"><div className="ae-reflections-layer ae-anim" style={{opacity:bg.effects.reflections.intensity}}/></div>}
    <div className="absolute inset-0" style={{background:`rgba(4,6,9,${bg.overlay})`}}/>
  </div>}