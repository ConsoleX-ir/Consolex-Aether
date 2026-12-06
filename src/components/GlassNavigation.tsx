import { motion } from "motion/react";
import { Sparkles, Timer, CheckSquare, StickyNote, AudioWaveform, BarChart3, SlidersHorizontal } from "lucide-react";
import type { Route } from "@/contracts/types";
import { useUi } from "@/state/ui";
import { GENTLE } from "@/lib/springs";
import { cn } from "@/lib/utils";
const ITEMS:Array<{route:Route;label:string;icon:typeof Timer}>=[
  {route:"sanctuary",label:"Sanctuary",icon:Sparkles},{route:"focus",label:"Focus",icon:Timer},
  {route:"tasks",label:"Tasks",icon:CheckSquare},{route:"notes",label:"Notes",icon:StickyNote},
  {route:"soundscape",label:"Soundscape",icon:AudioWaveform},{route:"stats",label:"Statistics",icon:BarChart3},
  {route:"studio",label:"Studio",icon:SlidersHorizontal}];
export function GlassNavigation(){const route=useUi(s=>s.route);const setRoute=useUi(s=>s.setRoute);
  return <nav className="flex flex-col items-center gap-1 py-3 px-2 h-full" aria-label="Primary">
    <div className="text-accent font-display font-semibold text-lg mb-3 select-none" aria-hidden>æ</div>
    {ITEMS.map(({route:r,label,icon:Icon})=>{const active=route===r;return <button key={r} onClick={()=>setRoute(r)} title={label} aria-label={label} aria-current={active?"page":undefined} className={cn("relative w-11 h-11 rounded-xl flex items-center justify-center transition-colors",active?"text-soft":"text-titanium hover:text-silver")}>
      {active&&<motion.span layoutId="nav-pill" className="absolute inset-0 rounded-xl bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,.12)]" transition={GENTLE}/>}
      <Icon size={19} className="relative z-10"/></button>})}
  </nav>}