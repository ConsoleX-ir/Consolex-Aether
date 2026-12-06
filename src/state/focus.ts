import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { FocusConfig, FocusMode, FocusState, SessionRecord } from "@/contracts/types";
import * as E from "@/features/focus/focusEngine";
import { useSettings } from "@/state/settings";
import { useUi } from "@/state/ui";
import { safeStorage } from "@/lib/persist";
import { notify } from "@/lib/tauri";
import { playChime } from "@/features/audio/audioEngine";
import { MIN, dayKey } from "@/lib/time";
const HISTORY_CAP=4000;
interface FocusStore{state:FocusState;history:SessionRecord[];
  start(mode?:FocusMode):void;toggle():void;pause():void;resume():void;cancel():void;stopStopwatch():void;
  startBreak():void;skipBreak():void;tick():void;setActiveTask(id:string|null):void;clearHistory():void}
const cfg=():FocusConfig=>useSettings.getState().focus;
function announce(title:string,body:string,kind:"session"|"break"){const n=useSettings.getState().notifications;if(!n.enabled)return;if(kind==="session"&&!n.sessions)return;if(kind==="break"&&!n.breaks)return;void notify(title,body);if(n.sound)playChime(n.volume)}
export const useFocus=create<FocusStore>()(persist((set,get)=>({
  state:E.initialFocusState("pomodoro",cfg()),history:[],
  start:mode=>set(s=>({state:E.startSession(s.state,cfg(),Date.now(),mode)})),
  toggle:()=>{const st=get().state;if(st.status==="running")get().pause();else if(st.status==="paused")get().resume();else if(st.mode==="stopwatch"||st.phase==="focus")get().start();else get().startBreak()},
  pause:()=>set(s=>({state:E.pause(s.state,Date.now())})),
  resume:()=>set(s=>({state:E.resume(s.state,Date.now())})),
  cancel:()=>{const{state,rec}=E.cancel(get().state,cfg(),Date.now());set(s=>({state,history:rec?[...s.history,rec].slice(-HISTORY_CAP):s.history}))},
  stopStopwatch:()=>{const{state,rec}=E.stopStopwatch(get().state,cfg(),Date.now());set(s=>({state,history:rec?[...s.history,rec].slice(-HISTORY_CAP):s.history}));if(rec)useUi.getState().toast("Stopwatch session saved","success")},
  startBreak:()=>set(s=>({state:E.startBreak(s.state,cfg(),Date.now())})),
  skipBreak:()=>set(s=>({state:{...E.initialFocusState(s.state.mode,cfg()),cycleIndex:s.state.cycleIndex,activeTaskId:s.state.activeTaskId}})),
  tick:()=>{const res=E.tick(get().state,cfg(),Date.now());if(!res.completed.length)return;set(s=>({state:res.state,history:[...s.history,...res.completed].slice(-HISTORY_CAP)}));for(const ev of res.events){if(ev==="focus-complete"){announce("Focus session complete","Well done. Time for a break.","session");useUi.getState().toast("Focus session complete","success")}else announce("Break finished","Ready to focus again?","break")}},
  setActiveTask:id=>set(s=>({state:{...s.state,activeTaskId:id}})),
  clearHistory:()=>set({history:[]}),
}),{name:"aether.focus",version:1,storage:createJSONStorage(()=>safeStorage),partialize:s=>({state:s.state,history:s.history}),onRehydrateStorage:()=>state=>{setTimeout(()=>state?.tick(),300)}}));
export function todayFocusMs(history:SessionRecord[],today:string):number{return history.filter(r=>r.phase==="focus"&&dayKey(r.endedAt)===today).reduce((s,r)=>s+r.actualMs,0)}
export function goalProgress(history:SessionRecord[],goalMin:number,today:string):number{return Math.min(1,todayFocusMs(history,today)/(goalMin*MIN))}