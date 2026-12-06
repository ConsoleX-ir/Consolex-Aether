import { create } from "zustand";
import type { Route, Toast } from "@/contracts/types";
import { uid } from "@/lib/utils";
interface UiState{route:Route;toasts:Toast[];modalCount:number;shortcutsOpen:boolean;editingTaskId:string|null;
  setRoute(r:Route):void;toast(title:string,tone?:Toast["tone"],body?:string):void;dismissToast(id:string):void;
  pushModal():void;popModal():void;setShortcutsOpen(o:boolean):void;setEditingTask(id:string|null):void}
export const useUi=create<UiState>(set=>({route:"sanctuary",toasts:[],modalCount:0,shortcutsOpen:false,editingTaskId:null,
  setRoute:route=>set({route}),
  toast:(title,tone="info",body)=>{const t:Toast={id:uid("toast"),title,tone,body};set(s=>({toasts:[...s.toasts.slice(-3),t]}));setTimeout(()=>set(s=>({toasts:s.toasts.filter(x=>x.id!==t.id)})),4200)},
  dismissToast:id=>set(s=>({toasts:s.toasts.filter(t=>t.id!==id)})),
  pushModal:()=>set(s=>({modalCount:s.modalCount+1})),
  popModal:()=>set(s=>({modalCount:Math.max(0,s.modalCount-1)})),
  setShortcutsOpen:open=>set({shortcutsOpen:open}),
  setEditingTask:id=>set({editingTaskId:id})}));