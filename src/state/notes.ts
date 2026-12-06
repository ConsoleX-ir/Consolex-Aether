import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Note } from "@/contracts/types";
import { safeStorage } from "@/lib/persist";
import { uid } from "@/lib/utils";
import { todayKey } from "@/lib/time";
interface NotesStore{notes:Note[];create(kind?:Note["kind"]):Note;update(id:string,patch:Partial<Note>):void;remove(id:string):void;togglePin(id:string):void;journalFor(date:string):Note|undefined;ensureJournal(date:string):Note}
export const useNotes=create<NotesStore>()(persist((set,get)=>({notes:[],
  create:(kind="note")=>{const now=Date.now();const n:Note={id:uid("n"),title:"",body:"",pinned:false,kind,date:kind==="journal"?todayKey():null,createdAt:now,updatedAt:now};set(s=>({notes:[n,...s.notes]}));return n},
  update:(id,patch)=>set(s=>({notes:s.notes.map(n=>n.id===id?{...n,...patch,updatedAt:Date.now()}:n)})),
  remove:id=>set(s=>({notes:s.notes.filter(n=>n.id!==id)})),
  togglePin:id=>set(s=>({notes:s.notes.map(n=>n.id===id?{...n,pinned:!n.pinned}:n)})),
  journalFor:date=>get().notes.find(n=>n.kind==="journal"&&n.date===date),
  ensureJournal:date=>{const ex=get().journalFor(date);if(ex)return ex;const now=Date.now();const n:Note={id:uid("n"),title:`Journal — ${date}`,body:"",pinned:false,kind:"journal",date,createdAt:now,updatedAt:now};set(s=>({notes:[n,...s.notes]}));return n},
}),{name:"aether.notes",version:1,storage:createJSONStorage(()=>safeStorage)}));