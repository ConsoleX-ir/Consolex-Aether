import { useRef, type ReactNode, type CSSProperties, type PointerEvent } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { jellySpring, squish } from "@/lib/springs";
import { useSettings } from "@/state/settings";
import type { GlassMaterial } from "@/contracts/types";
interface GlassProps{children?:ReactNode;className?:string;material?:GlassMaterial;radius?:number;elevation?:1|2|3;interactive?:boolean;style?:CSSProperties;as?:string}
export function GlassSurface({children,className,material,radius,elevation=2,interactive=false,style}:GlassProps){
  const ref=useRef<HTMLDivElement>(null);const mat=useSettings(s=>material??s.appearance.material);
  const onMove=(e:PointerEvent)=>{if(!interactive||!ref.current)return;const r=ref.current.getBoundingClientRect();ref.current.style.setProperty("--lx",`${((e.clientX-r.left)/r.width)*100}%`);ref.current.style.setProperty("--ly",`${((e.clientY-r.top)/r.height)*100}%`)};
  return <div ref={ref} onPointerMove={onMove} className={cn("ae-glass",`m-${mat}`,`ae-elev-${elevation}`,className)} style={{...style,"--r":radius?`${radius}px`:undefined} as CSSProperties}>
    <div className="ae-glass-backdrop" aria-hidden/><div className="ae-glass-tint" aria-hidden/><div className="ae-glass-edge" aria-hidden/><div className="ae-glass-specular" aria-hidden/>
    <div className="ae-glass-content">{children}</div></div>}
export function LiquidPanel({children,className,style}:{children?:ReactNode;className?:string;style?:CSSProperties}){return <GlassSurface className={cn("p-4",className)} elevation={2} style={style}>{children}</GlassSurface>}
export function MotionSurface({children,className,style}:{children?:ReactNode;className?:string;style?:CSSProperties}){const jelly=useSettings(s=>s.appearance.jelly);return <motion.div initial={{opacity:0,y:14,scale:.98}} animate={{opacity:1,y:0,scale:1}} transition={jellySpring(jelly)} className={className} style={style}>{children}</motion.div>}
interface JellyButtonProps{children?:ReactNode;onClick?:()=>void;className?:string;variant?:"default"|"accent"|"ghost"|"danger";size?:"md"|"sm"|"icon";disabled?:boolean;title?:string;type?:"button"|"submit";ariaLabel?:string}
export function JellyButton({children,onClick,className,variant="default",size="md",disabled,title,type="button",ariaLabel}:JellyButtonProps){
  const jelly=useSettings(s=>s.appearance.jelly);
  const v=variant==="accent"?"ae-btn-accent":variant==="ghost"?"ae-btn-ghost":variant==="danger"?"ae-btn-danger":"";
  const sz=size==="sm"?"ae-btn-sm":size==="icon"?"ae-btn-icon":"";
  return <motion.button type={type} title={title} aria-label={ariaLabel} disabled={disabled} onClick={onClick} className={cn("ae-btn",v,sz,className)} whileTap={disabled?undefined:squish(jelly)} whileHover={disabled?undefined:{scale:1+.02*jelly}} transition={jellySpring(jelly)}>{children}</motion.button>}