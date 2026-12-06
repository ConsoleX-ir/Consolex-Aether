import { useState, useMemo, useEffect, useCallback } from "react";
import { Plus, Search, Pin, Trash2, BookOpen, Eye, PenLine } from "lucide-react";
import { useNotes } from "@/state/notes";
import { renderMarkdown } from "@/lib/markdown";
import { todayKey } from "@/lib/time";
import { debounce } from "@/lib/utils";
import { JellyButton } from "@/components/Glass";
import { Segmented } from "@/components/Controls";
import { cn } from "@/lib/utils";
export function NotesPanel({compact=false}:{compact?:boolean}){
  const notes=useNotes(s=>s.notes);const create=useNotes(s=>s.create);const update=useNotes(s=>s.update);
  const remove=useNotes(s=>s.remove);const togglePin=useNotes(s=>s.togglePin);const ensureJournal=useNotes(s=>s.ensureJournal);
  const[tab,setTab]=useState<"notes"|"journal">("notes");const[search,setSearch]=useState("");const[selectedId,setSelectedId]=useState<string|null>(null);const[preview,setPreview]=useState(false);
  const journal=useMemo(()=>ensureJournal(todayKey()),[ensureJournal]);
  const list=useMemo(()=>{const q=search.toLowerCase();const base=tab==="journal"?notes.filter(n=>n.kind==="journal"):notes.filter(n=>n.kind==="note");const f=q?base.filter(n=>n.title.toLowerCase().includes(q)||n.body.toLowerCase().includes(q)):base;return[...f].sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||b.updatedAt-a.updatedAt)},[notes,tab,search]);
  const selected=tab==="journal"?journal:notes.find(n=>n.id===selectedId)??list[0]??null;
  const saveBody=useCallback(debounce((id:string,body:string)=>update(id,{body}),500),[update]);
  const saveTitle=useCallback(debounce((id:string,title:string)=>update(id,{title}),500),[update]);
  useEffect(()=>{setPreview(false)},[selected?.id]);
  return <div className={cn("flex h-full gap-3 p-1",compact&&"flex-col")}>
    {!compact&&<div className="w-60 shrink-0 flex flex-col gap-2">
      <Segmented value={tab} onChange={setTab} options={[{value:"notes",label:"Notes"},{value:"journal",label:"Journal"}]}/>
      <div className="flex gap-2"><div className="flex items-center gap-2 flex-1"><Search size={13} className="text-titanium"/><input className="ae-input" placeholder="Search…" value={search} onChange={e=>setSearch(e.target.value)}/></div>
        {tab==="notes"&&<JellyButton size="icon" variant="accent" onClick={()=>{const n=create();setSelectedId(n.id)}} ariaLabel="New note"><Plus size={15}/></JellyButton>}</div>
      <div className="ae-scroll flex-1 min-h-0 flex flex-col gap-1">
        {list.length===0&&<div className="text-titanium text-xs text-center py-6">No notes yet.</div>}
        {list.map(n=><button key={n.id} onClick={()=>setSelectedId(n.id)} className={cn("text-left px-3 py-2 rounded-lg transition-colors flex items-center gap-2",selected?.id===n.id?"bg-white/10":"hover:bg-white/5")}>
          {n.kind==="journal"?<BookOpen size={13} className="text-accent shrink-0"/>:n.pinned?<Pin size={13} className="text-accent shrink-0"/>:null}
          <div className="min-w-0"><div className="text-sm text-soft truncate">{n.title||"Untitled"}</div><div className="text-[11px] text-titanium truncate">{n.body.slice(0,40)||"Empty"}</div></div></button>)}
      </div></div>}
    <div className="flex-1 min-w-0 flex flex-col gap-2">
      {selected?<>
        <div className="flex items-center gap-2">
          <input className="ae-input flex-1 font-medium" defaultValue={selected.title} key={selected.id+"t"} placeholder={tab==="journal"?`Journal — ${todayKey()}`:"Note title"} onChange={e=>saveTitle(selected.id,e.target.value)}/>
          <JellyButton size="icon" variant="ghost" onClick={()=>setPreview(p=>!p)} title={preview?"Edit":"Preview"}>{preview?<PenLine size={15}/>:<Eye size={15}/>}</JellyButton>
          {tab==="notes"&&<><JellyButton size="icon" variant="ghost" onClick={()=>togglePin(selected.id)} title={selected.pinned?"Unpin":"Pin"}><Pin size={15} className={selected.pinned?"text-accent":""}/></JellyButton>
          <JellyButton size="icon" variant="ghost" onClick={()=>{remove(selected.id);setSelectedId(null)}} title="Delete"><Trash2 size={15} className="text-danger"/></JellyButton></>}
        </div>
        {preview?<div className="ae-scroll ae-selectable flex-1 min-h-0 ae-md px-1">{renderMarkdown(selected.body||"*Nothing written yet.*")}</div>
        :<textarea className="ae-textarea ae-selectable flex-1 min-h-0 font-mono text-[13px]" key={selected.id+"b"} defaultValue={selected.body} placeholder="Write in Markdown… **bold**, *italic*, `code`, - lists, > quotes, [links](https://…)" onChange={e=>saveBody(selected.id,e.target.value)}/>}
        <div className="text-[11px] text-titanium text-right">Autosaved · {new Date(selected.updatedAt).toLocaleTimeString()}</div>
      </>:<div className="flex-1 flex items-center justify-center text-titanium text-sm">Select or create a note.</div>}
    </div></div>}