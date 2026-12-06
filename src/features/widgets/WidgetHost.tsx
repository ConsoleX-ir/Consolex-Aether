import { useRef, useState, useCallback, type PointerEvent } from "react";
import { motion } from "motion/react";
import { GripVertical, EyeOff } from "lucide-react";
import { useSettings } from "@/state/settings";
import { GlassSurface } from "@/components/Glass";
import { WidgetBody, WIDGET_LABELS } from "@/features/widgets/registry";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { clamp } from "@/lib/utils";
import { GENTLE } from "@/lib/springs";
import type { WidgetInstance } from "@/contracts/types";
function WidgetFrame({w,container}:{w:WidgetInstance;container:React.RefObject<HTMLDivElement|null>}){
  const update=useSettings(s=>s.updateWidget);const remove=useSettings(s=>s.removeWidget);const snap=useSettings(s=>s.widgets.snap);
  const[local,setLocal]=useState<{x:number;y:number;w:number;h:number}|null>(null);
  const drag=useRef<{mode:"move"|"resize";sx:number;sy:number;ox:number;oy:number;ow:number;oh:number}|null>(null);
  const snapV=(v:number)=>snap?Math.round(v/2)*2:v;
  const onDown=(e:PointerEvent,mode:"move"|"resize")=>{e.preventDefault();e.stopPropagation();(e.target as HTMLElement).setPointerCapture(e.pointerId);const cur=local??{x:w.x,y:w.y,w:w.w,h:w.h};drag.current={mode,sx:e.clientX,sy:e.clientY,ox:cur.x,oy:cur.y,ow:cur.w,oh:cur.h};update(w.id,{z:Math.max(...useSettings.getState().widgets.layouts.find(l=>l.id===useSettings.getState().widgets.activeLayoutId)!.widgets.map(x=>x.z))+1})};
  const onMove=(e:PointerEvent)=>{const d=drag.current;const el=container.current;if(!d||!el)return;const r=el.getBoundingClientRect();const dx=(e.clientX-d.sx)/r.width*100;const dy=(e.clientY-d.sy)/r.height*100;
    if(d.mode==="move")setLocal({x:clamp(snapV(d.ox+dx),0,100-d.ow),y:clamp(snapV(d.oy+dy),0,100-d.oh),w:d.ow,h:d.oh});
    else setLocal({x:d.ox,y:d.oy,w:clamp(snapV(d.ow+dx),10,100-d.ox),h:clamp(snapV(d.oh+dy),10,100-d.oy)})};
  const onUp=()=>{if(local){update(w.id,local);setLocal(null)}drag.current=null};
  const pos=local??{x:w.x,y:w.y,w:w.w,h:w.h};
  return <motion.div className="absolute" style={{left:`${pos.x}%`,top:`${pos.y}%`,width:`${pos.w}%`,height:`${pos.h}%`,zIndex:w.z}} layout={!drag.current} transition={GENTLE}>
    <GlassSurface className="h-full flex flex-col overflow-hidden" elevation={1} interactive>
      <div className="ae-widget-grip flex items-center justify-between px-3 pt-2 pb-1 shrink-0" onPointerDown={e=>onDown(e,"move")} onPointerMove={onMove} onPointerUp={onUp}>
        <span className="text-[10px] uppercase tracking-widest text-titanium flex items-center gap-1.5"><GripVertical size={11}/>{WIDGET_LABELS[w.kind]}</span>
        <button className="text-titanium hover:text-danger opacity-0 hover:opacity-100 transition-opacity" onPointerDown={e=>e.stopPropagation()} onClick={()=>remove(w.id)} title="Hide widget" aria-label={`Hide ${WIDGET_LABELS[w.kind]}`}><EyeOff size={12}/></button>
      </div>
      <div className="flex-1 min-h-0 px-2 pb-2"><ErrorBoundary label={WIDGET_LABELS[w.kind]}><WidgetBody kind={w.kind}/></ErrorBoundary></div>
      <div className="ae-resize-handle" onPointerDown={e=>onDown(e,"resize")} onPointerMove={onMove} onPointerUp={onUp} aria-hidden>
        <svg width="16" height="16" viewBox="0 0 16 16"><path d="M14 6 L6 14 M14 10 L10 14" stroke="var(--ae-titanium)" strokeWidth="1.4" strokeLinecap="round"/></svg></div>
    </GlassSurface></motion.div>}
export function WidgetHost(){const widgets=useSettings(s=>s.widgets);const ref=useRef<HTMLDivElement>(null);
  const layout=widgets.layouts.find(l=>l.id===widgets.activeLayoutId)??widgets.layouts[0];
  const visible=layout.widgets.filter(w=>w.visible);
  const[stacked,setStacked]=useState(false);
  const measure=useCallback((el:HTMLDivElement|null)=>{ref.current=el;if(el)setStacked(el.clientWidth<900)},[]);
  if(stacked)return <div ref={measure} className="ae-scroll h-full flex flex-col gap-3 p-3">{visible.map(w=><div key={w.id} style={{minHeight:w.kind==="clock"?200:320}}><GlassSurface className="p-2 h-full" elevation={1}><ErrorBoundary label={WIDGET_LABELS[w.kind]}><WidgetBody kind={w.kind}/></ErrorBoundary></GlassSurface></div>)}</div>;
  return <div ref={measure} className="relative h-full w-full">{visible.map(w=><WidgetFrame key={`${layout.id}-${w.id}`} w={w} container={ref}/>)}</div>}