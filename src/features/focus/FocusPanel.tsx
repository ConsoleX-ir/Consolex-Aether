import { useNow } from "@/hooks/useNow";
import { useFocus, todayFocusMs } from "@/state/focus";
import { useSettings } from "@/state/settings";
import { useTasks } from "@/state/tasks";
import { remainingAt } from "@/features/focus/focusEngine";
import { fmtDuration, fmtMinutes, todayKey, MIN } from "@/lib/time";
import { JellyButton } from "@/components/Glass";
import { Segmented } from "@/components/Controls";
import { Play, Pause, Square, SkipForward, X, Target } from "lucide-react";
import type { FocusMode } from "@/contracts/types";
const MODES:Array<{value:FocusMode;label:string}>=[{value:"pomodoro",label:"Pomodoro"},{value:"deep",label:"Deep"},{value:"short",label:"Short"},{value:"long",label:"Long"},{value:"stopwatch",label:"Stopwatch"},{value:"custom",label:"Custom"}];
export function FocusPanel({compact=false}:{compact?:boolean}){
  const now=useNow(500);const st=useFocus(s=>s.state);const history=useFocus(s=>s.history);
  const toggle=useFocus(s=>s.toggle);const cancel=useFocus(s=>s.cancel);const startBreak=useFocus(s=>s.startBreak);
  const skipBreak=useFocus(s=>s.skipBreak);const stopSw=useFocus(s=>s.stopStopwatch);const start=useFocus(s=>s.start);
  const setActiveTask=useFocus(s=>s.setActiveTask);const cfg=useSettings(s=>s.focus);const tasks=useTasks(s=>s.tasks);
  const remaining=remainingAt(st,now);const isSw=st.mode==="stopwatch";const running=st.status==="running";
  const progress=isSw?0:st.plannedMs>0?1-remaining/st.plannedMs:0;
  const R=88;const C=2*Math.PI*R;const today=todayKey();const doneMin=todayFocusMs(history,today)/MIN;const goalPct=Math.min(1,doneMin/cfg.dailyGoalMin);
  const phaseLabel=st.phase==="focus"?"Focus":st.phase==="shortBreak"?"Short break":"Long break";
  const openTasks=tasks.filter(t=>!t.completed);
  return <div className="flex flex-col items-center gap-4 h-full justify-center p-2">
    {!compact&&<Segmented value={st.mode} onChange={m=>{if(st.status!=="running")start(m)}} options={MODES}/>}
    <div className="relative" style={{width:compact?170:210,height:compact?170:210}}>
      <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
        <circle cx="100" cy="100" r={R} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="6"/>
        <circle cx="100" cy="100" r={R} fill="none" stroke="var(--ae-accent)" strokeWidth="6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C*(1-progress)} style={{transition:"stroke-dashoffset .5s linear"}}/>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="ae-tabular text-soft font-display" style={{fontSize:compact?34:42,fontWeight:250}}>{fmtDuration(remaining)}</div>
        <div className="text-xs text-titanium uppercase tracking-widest mt-1">{isSw?"Elapsed":phaseLabel}</div>
        {st.mode==="pomodoro"&&<div className="flex gap-1.5 mt-2">{Array.from({length:cfg.cyclesBeforeLong},(_,i)=><span key={i} className="w-1.5 h-1.5 rounded-full" style={{background:i<(st.cycleIndex%cfg.cyclesBeforeLong||(st.cycleIndex>0&&st.phase!=="focus"?cfg.cyclesBeforeLong:0))?"var(--ae-accent)":"rgba(255,255,255,.15)"}}/>)}</div>}
      </div>
    </div>
    <div className="flex items-center gap-2">
      <JellyButton variant="accent" onClick={toggle} ariaLabel={running?"Pause":"Start"}>{running?<><Pause size={16}/>Pause</>:st.status==="paused"?<><Play size={16}/>Resume</>:st.status==="done"&&st.phase!=="focus"?<><Play size={16}/>Start break</>:<><Play size={16}/>Start</>}</JellyButton>
      {isSw&&(running||st.status==="paused")&&<JellyButton onClick={stopSw} title="Stop and save"><Square size={15}/></JellyButton>}
      {!isSw&&st.phase!=="focus"&&st.status==="running"&&<JellyButton onClick={skipBreak} title="Skip break"><SkipForward size={15}/></JellyButton>}
      {!isSw&&st.status==="done"&&st.phase!=="focus"&&<JellyButton onClick={startBreak} title="Start break"><Play size={15}/></JellyButton>}
      {(running||st.status==="paused")&&<JellyButton variant="ghost" onClick={cancel} title="Cancel session"><X size={15}/></JellyButton>}
    </div>
    {!compact&&<>
      <div className="w-full max-w-xs">
        <div className="flex justify-between text-xs text-titanium mb-1"><span className="flex items-center gap-1"><Target size={12}/>Daily goal</span><span className="ae-tabular">{fmtMinutes(doneMin)} / {fmtMinutes(cfg.dailyGoalMin)}</span></div>
        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full rounded-full" style={{width:`${goalPct*100}%`,background:"var(--ae-accent)",transition:"width .4s"}}/></div>
      </div>
      <select className="ae-select max-w-xs" value={st.activeTaskId??""} onChange={e=>setActiveTask(e.target.value||null)} aria-label="Focus task">
        <option value="">No task associated</option>{openTasks.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}
      </select>
    </>}
  </div>}