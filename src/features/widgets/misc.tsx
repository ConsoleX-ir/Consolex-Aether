import { useState, useMemo, useEffect } from "react";
import { ChevronLeft, ChevronRight, Target, CloudSun, RefreshCw, Quote as QuoteIcon } from "lucide-react";
import { useTasks } from "@/state/tasks";
import { useFocus, todayFocusMs } from "@/state/focus";
import { useSettings } from "@/state/settings";
import { useNow } from "@/hooks/useNow";
import { dayKey, todayKey, keyToDate, fmtMinutes, MIN } from "@/lib/time";
import { quoteOfDay } from "@/lib/quotes";
import { taskStats } from "@/features/tasks/taskOps";
import { JellyButton } from "@/components/Glass";
import type { WeatherCache } from "@/contracts/types";
export function CalendarWidget(){const now=useNow(60000);const tasks=useTasks(s=>s.tasks);const[offset,setOffset]=useState(0);
  const base=new Date(now);base.setMonth(base.getMonth()+offset);const y=base.getFullYear();const m=base.getMonth();
  const first=new Date(y,m,1);const startDow=first.getDay();const daysInMonth=new Date(y,m+1,0).getDate();
  const due=useMemo(()=>{const s=new Set<string>();for(const t of tasks)if(t.dueDate&&!t.completed)s.add(t.dueDate);return s},[tasks]);
  const today=todayKey();const cells:Array<number|null>=[...Array(startDow).fill(null),...Array.from({length:daysInMonth},(_,i)=>i+1)];
  return <div className="flex flex-col h-full p-2 gap-2">
    <div className="flex items-center justify-between"><JellyButton size="icon" variant="ghost" onClick={()=>setOffset(o=>o-1)} ariaLabel="Previous month"><ChevronLeft size={14}/></JellyButton>
      <span className="text-sm text-soft">{base.toLocaleString("en-US",{month:"long",year:"numeric"})}</span>
      <JellyButton size="icon" variant="ghost" onClick={()=>setOffset(o=>o+1)} ariaLabel="Next month"><ChevronRight size={14}/></JellyButton></div>
    <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-titanium">{["S","M","T","W","T","F","S"].map((d,i)=><span key={i}>{d}</span>)}</div>
    <div className="grid grid-cols-7 gap-1 flex-1">{cells.map((d,i)=>{if(d==null)return <span key={i}/>;const k=dayKey(new Date(y,m,d).getTime());const isToday=k===today;const hasDue=due.has(k);
      return <div key={i} className="relative flex items-center justify-center text-xs rounded-md" style={{background:isToday?"var(--ae-accent-soft)":"transparent",color:isToday?"var(--ae-soft)":"var(--ae-silver)",boxShadow:isToday?"inset 0 0 0 1px var(--ae-accent)":undefined}}>{d}{hasDue&&<span className="absolute bottom-0.5 w-1 h-1 rounded-full" style={{background:"var(--ae-accent)"}}/>}</div>})}</div>
  </div>}
export function GoalsWidget(){const now=useNow(30000);const history=useFocus(s=>s.history);const cfg=useSettings(s=>s.focus);const tasks=useTasks(s=>s.tasks);
  const today=todayKey();const doneMin=todayFocusMs(history,today)/MIN;const pct=Math.min(1,doneMin/cfg.dailyGoalMin);const ts=taskStats(tasks,today);
  const R=30;const C=2*Math.PI*R;
  return <div className="flex items-center gap-4 h-full p-3">
    <div className="relative w-20 h-20 shrink-0"><svg viewBox="0 0 80 80" className="-rotate-90 w-full h-full"><circle cx="40" cy="40" r={R} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="5"/><circle cx="40" cy="40" r={R} fill="none" stroke="var(--ae-accent)" strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C*(1-pct)}/></svg>
      <div className="absolute inset-0 flex items-center justify-center text-xs text-soft ae-tabular">{Math.round(pct*100)}%</div></div>
    <div className="flex flex-col gap-1 text-sm"><div className="flex items-center gap-2 text-soft"><Target size={14} className="text-accent"/>{fmtMinutes(doneMin)} / {fmtMinutes(cfg.dailyGoalMin)}</div>
      <div className="text-xs text-titanium">{ts.completedToday} task{ts.completedToday===1?"":"s"} done today · {ts.open} open{ts.overdue>0?` · ${ts.overdue} overdue`:""}</div></div>
  </div>}
export function QuoteWidget(){const now=useNow(60000);const q=quoteOfDay(todayKey());void now;
  return <div className="flex items-center gap-3 h-full px-4"><QuoteIcon size={16} className="text-accent shrink-0"/>
    <div className="min-w-0"><div className="text-sm text-silver italic leading-snug line-clamp-2">“{q.text}”</div><div className="text-[11px] text-titanium mt-0.5">— {q.author}</div></div></div>}
const WKEY="aether.weather.cache";
export function WeatherWidget(){const w=useSettings(s=>s.weather);const setRoute=useSettings(s=>s.updateSection);void setRoute;
  const[cache,setCache]=useState<WeatherCache|null>(()=>{try{const raw=localStorage.getItem(WKEY);return raw?JSON.parse(raw):null}catch{return null}});
  const[loading,setLoading]=useState(false);const[error,setError]=useState<string|null>(null);
  const refresh=async()=>{if(w.lat==null||w.lon==null)return;setLoading(true);setError(null);
    try{const res=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${w.lat}&longitude=${w.lon}&current=temperature_2m,weather_code,wind_speed_10m`);const j=await res.json();
      const c:WeatherCache={tempC:j.current.temperature_2m,code:j.current.weather_code,wind:j.current.wind_speed_10m,fetchedAt:Date.now(),label:w.label};setCache(c);try{localStorage.setItem(WKEY,JSON.stringify(c))}catch{}}
    catch{setError("Offline — showing cached data")}finally{setLoading(false)}};
  useEffect(()=>{if(w.enabled&&w.lat!=null&&(!cache||Date.now()-cache.fetchedAt>30*60000))void refresh()},[w.enabled,w.lat,w.lon]);
  if(!w.enabled||w.lat==null)return <div className="flex flex-col items-center justify-center h-full gap-2 text-center p-3"><CloudSun size={20} className="text-titanium"/><div className="text-xs text-titanium">Weather is optional and requires internet.<br/>Configure a location in Studio → Widgets.</div></div>;
  const temp=cache?(w.unit==="c"?cache.tempC:cache.tempC*9/5+32):null;
  return <div className="flex items-center justify-between h-full px-4">
    <div className="flex items-center gap-3"><CloudSun size={26} className="text-accent"/>
      <div><div className="text-2xl text-soft font-display ae-tabular">{temp!=null?`${Math.round(temp)}°${w.unit.toUpperCase()}`:"—"}</div>
        <div className="text-[11px] text-titanium">{cache?.label||w.label}{cache?` · ${new Date(cache.fetchedAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}`:""}</div>
        {error&&<div className="text-[10px] text-danger">{error}</div>}</div></div>
    <JellyButton size="icon" variant="ghost" onClick={refresh} disabled={loading} ariaLabel="Refresh weather"><RefreshCw size={14} className={loading?"animate-spin":""}/></JellyButton>
  </div>}