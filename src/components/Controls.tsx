import type { ReactNode } from "react";
import * as Slider from "@radix-ui/react-slider";
import * as Switch from "@radix-ui/react-switch";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { GENTLE } from "@/lib/springs";
export function GlassSlider({value,onChange,min=0,max=1,step=.01,label,format}:{value:number;onChange:(v:number)=>void;min?:number;max?:number;step?:number;label?:string;format?:(v:number)=>string}){
  return <div className="flex items-center gap-3 w-full">{label&&<span className="ae-label w-28 shrink-0">{label}</span>}
    <Slider.Root className="relative flex items-center select-none touch-none w-full h-5" value={[value]} min={min} max={max} step={step} onValueChange={v=>onChange(v[0])}>
      <Slider.Track className="ae-slider-track"><Slider.Range className="ae-slider-range"/></Slider.Track>
      <Slider.Thumb className="ae-slider-thumb" aria-label={label}/>
    </Slider.Root>{format&&<span className="ae-label w-12 text-right ae-tabular shrink-0">{format(value)}</span>}</div>}
export function GlassToggle({checked,onChange,label,id}:{checked:boolean;onChange:(v:boolean)=>void;label?:string;id?:string}){
  return <label className="flex items-center justify-between gap-3 cursor-pointer w-full">{label&&<span className="ae-label">{label}</span>}
    <Switch.Root id={id} className="ae-switch" checked={checked} onCheckedChange={onChange}><Switch.Thumb className="ae-switch-thumb"/></Switch.Root></label>}
export function GlassField({label,children}:{label:string;children:ReactNode}){return <div className="flex flex-col gap-1.5"><span className="ae-label">{label}</span>{children}</div>}
export function GlassSelect<T extends string>({value,onChange,options,label}:{value:T;onChange:(v:T)=>void;options:Array<{value:T;label:string}>;label?:string}){
  return <GlassField label={label??""}><select className="ae-select" value={value} onChange={e=>onChange(e.target.value as T)}>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></GlassField>}
export function Segmented<T extends string>({value,onChange,options}:{value:T;onChange:(v:T)=>void;options:Array<{value:T;label:string}>}){
  return <div className="ae-seg" role="tablist">{options.map(o=>{const active=o.value===value;return <button key={o.value} role="tab" aria-selected={active} data-active={active} className="ae-seg-item" onClick={()=>onChange(o.value)}>{active&&<motion.span layoutId="seg-pill" className="ae-seg-pill" transition={GENTLE}/>}<span className="relative z-10">{o.label}</span></button>})}</div>}
export function Row({label,children}:{label:string;children:ReactNode}){return <div className="flex items-center justify-between gap-3 py-1.5"><span className="ae-label">{label}</span><div className="flex items-center gap-2">{children}</div></div>}
export function Section({title,children}:{title:string;children:ReactNode}){return <div className="flex flex-col gap-2"><div className="ae-section-title">{title}</div>{children}</div>}
export function cn2(...p:Array<string|false|null|undefined>):string{return cn(...p)}