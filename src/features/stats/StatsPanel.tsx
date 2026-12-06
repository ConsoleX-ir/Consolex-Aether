import { useMemo } from "react";
import { Flame, Clock, CheckCircle2, TrendingUp, Trophy } from "lucide-react";
import { useFocus } from "@/state/focus";
import { useTasks } from "@/state/tasks";
import { aggregate, bestHour } from "@/features/stats/statsLogic";
import { lastNDays, fmtMinutes, MIN } from "@/lib/time";
import { useNow } from "@/hooks/useNow";
import { motion } from "motion/react";
import { GENTLE } from "@/lib/springs";
function StatCard({icon:Icon,label,value}:{icon:typeof Flame;label:string;value:string}){return <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/[.04] shadow-[inset_0_0_0_1px_rgba(255,255,255,.06)]"><Icon size={18} className="text-accent"/><div><div className="text-lg text-soft font-display ae-tabular">{value}</div><div className="text-[11px] text-titanium">{label}</div></div></div>}
export function StatsPanel({compact=false}:{compact?:boolean}){
  const now=useNow(30000);const history=useFocus(s=>s.history);const tasks=useTasks(s=>s.tasks);
  const stats=useMemo(()=>aggregate(history,tasks,now),[history,tasks,now]);
  const days=lastNDays(14,now);const maxDay=Math.max(1,...days.map(d=>stats.byDay[d]??0));const maxHour=Math.max(1,...stats.byHour);
  if(compact)return <div className="flex flex-col justify-center h-full gap-2 p-2">
    <div className="flex items-center gap-2"><Clock size={15} className="text-accent"/><span className="text-soft ae-tabular">{fmtMinutes(stats.todayMin)}</span><span className="text-xs text-titanium">today</span></div>
    <div className="flex items-center gap-2"><Flame size={15} className="text-accent"/><span className="text-soft ae-tabular">{stats.streak}</span><span className="text-xs text-titanium">day streak</span></div>
    <div className="flex items-end gap-[3px] h-10">{days.map(d=><div key={d} className="flex-1 rounded-sm" style={{height:`${Math.max(6,((stats.byDay[d]??0)/maxDay)*100)}%`,background:"var(--ae-accent)",opacity:.35+.65*((stats.byDay[d]??0)/maxDay)}}/>)}</div>
  </div>;
  return <div className="flex flex-col h-full gap-5 p-1 ae-scroll">
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <StatCard icon={Clock} label="Total focus" value={fmtMinutes(stats.totalMin)}/>
      <StatCard icon={CheckCircle2} label="Sessions completed" value={String(stats.completedSessions)}/>
      <StatCard icon={Flame} label="Current streak" value={`${stats.streak} day${stats.streak===1?"":"s"}`}/>
      <StatCard icon={Trophy} label="Tasks done" value={`${stats.taskDone}/${stats.taskTotal}`}/>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div><div className="ae-section-title mb-3">Last 14 days</div>
        <div className="flex items-end gap-1.5 h-36">{days.map((d,i)=>{const v=stats.byDay[d]??0;return <div key={d} className="flex-1 flex flex-col items-center gap-1" title={`${d}: ${fmtMinutes(v/MIN)}`}>
          <motion.div className="w-full rounded-t-md" style={{background:"var(--ae-accent)",opacity:.4+.6*(v/maxDay)}} initial={{height:0}} animate={{height:`${Math.max(3,(v/maxDay)*100)}%`}} transition={{...GENTLE,delay:i*.03}}/>
          <span className="text-[9px] text-titanium">{d.slice(8)}</span></div>})}</div></div>
      <div><div className="ae-section-title mb-3">Productive hours</div>
        <div className="flex items-end gap-[3px] h-36">{stats.byHour.map((v,h)=>{const best=h===bestHour(stats.byHour)&&v>0;return <div key={h} className="flex-1 flex flex-col items-center gap-1" title={`${h}:00 — ${fmtMinutes(v)}`}>
          <motion.div className="w-full rounded-t-sm" style={{background:best?"var(--ae-accent)":"rgba(255,255,255,.25)"}} initial={{height:0}} animate={{height:`${Math.max(2,(v/maxHour)*100)}%`}} transition={{...GENTLE,delay:h*.02}}/>
          {h%6===0&&<span className="text-[9px] text-titanium">{h}</span>}</div>})}</div>
        <div className="text-xs text-titanium mt-2 flex items-center gap-1"><TrendingUp size={12}/>Peak hour: {bestHour(stats.byHour)}:00 · This week {fmtMinutes(stats.weekMin)} · This month {fmtMinutes(stats.monthMin)}</div></div>
    </div>
    {history.length===0&&<div className="text-center text-titanium text-sm py-6">Complete a focus session to start building your statistics. Everything is stored locally.</div>}
  </div>}