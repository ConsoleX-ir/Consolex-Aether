import type { SessionRecord, Task } from "@/contracts/types";
import { dayKey, lastNDays, MIN } from "@/lib/time";
export interface FocusStats{totalMin:number;todayMin:number;weekMin:number;monthMin:number;completedSessions:number;streak:number;byDay:Record<string,number>;byHour:number[];taskTotal:number;taskDone:number}
export function aggregate(sessions:SessionRecord[],tasks:Task[],now:number):FocusStats{
  const focus=sessions.filter(s=>s.phase==="focus");const byDay:Record<string,number>={};const byHour=new Array(24).fill(0) as number[];
  let totalMs=0;for(const s of focus){totalMs+=s.actualMs;const k=dayKey(s.endedAt);byDay[k]=(byDay[k]??0)+s.actualMs;byHour[new Date(s.startedAt).getHours()]+=s.actualMs}
  const today=dayKey(now);const days7=lastNDays(7,now);const days30=lastNDays(30,now);
  const sum=(keys:string[])=>keys.reduce((a,k)=>a+(byDay[k]??0),0);
  let streak=0;for(let i=0;i<365;i++){const k=lastNDays(i+1,now)[0];if((byDay[k]??0)>0)streak++;else if(i>0)break;else if(i===0&&(byDay[today]??0)===0)continue;else break}
  return{totalMin:totalMs/MIN,todayMin:(byDay[today]??0)/MIN,weekMin:sum(days7)/MIN,monthMin:sum(days30)/MIN,completedSessions:focus.filter(s=>s.completed).length,streak,byDay,byHour:byHour.map(ms=>ms/MIN),taskTotal:tasks.length,taskDone:tasks.filter(t=>t.completed).length}}
export function bestHour(byHour:number[]):number{let best=0;for(let i=1;i<24;i++)if(byHour[i]>byHour[best])best=i;return best}