import { useState, useMemo } from "react";
import { Reorder } from "motion/react";
import { Plus, Search, Trash2, Pencil, Play, Check, CalendarDays } from "lucide-react";
import { useTasks } from "@/state/tasks";
import { useFocus } from "@/state/focus";
import { useUi } from "@/state/ui";
import { filterTasks, PRIORITIES, type TaskView, type TaskFilter } from "@/features/tasks/taskOps";
import type { Task, Priority } from "@/contracts/types";
import { friendlyDue, todayKey } from "@/lib/time";
import { JellyButton } from "@/components/Glass";
import { Segmented, GlassField } from "@/components/Controls";
import { FluidModal } from "@/components/FluidModal";
import { cn } from "@/lib/utils";
const PCOLOR:Record<Priority,string>={urgent:"var(--ae-danger)",high:"#d99a6c",medium:"var(--ae-accent)",low:"var(--ae-titanium)"};
const VIEWS:Array<{value:TaskView;label:string}>=[{value:"today",label:"Today"},{value:"upcoming",label:"Upcoming"},{value:"all",label:"All"},{value:"completed",label:"Done"}];
function TaskEditor({task,onClose}:{task:Task|null;onClose:()=>void}){
  const update=useTasks(s=>s.update);const add=useTasks(s=>s.add);
  const[title,setTitle]=useState(task?.title??"");const[priority,setPriority]=useState<Priority>(task?.priority??"medium");
  const[due,setDue]=useState(task?.dueDate??"");const[category,setCategory]=useState(task?.category??"");const[tags,setTags]=useState(task?.tags.join(", ")??"");const[notes,setNotes]=useState(task?.notes??"");
  const save=()=>{if(!title.trim())return;const patch={title:title.trim(),priority,dueDate:due||null,category:category.trim(),tags:tags.split(",").map(t=>t.trim()).filter(Boolean),notes};if(task)update(task.id,patch);else add(patch);onClose()};
  return <FluidModal open onClose={onClose} title={task?"Edit task":"New task"}>
    <div className="flex flex-col gap-3">
      <GlassField label="Title"><input className="ae-input" value={title} onChange={e=>setTitle(e.target.value)} autoFocus placeholder="What needs doing?"/></GlassField>
      <div className="grid grid-cols-2 gap-3">
        <GlassField label="Priority"><select className="ae-select" value={priority} onChange={e=>setPriority(e.target.value as Priority)}>{PRIORITIES.map(p=><option key={p} value={p}>{p}</option>)}</select></GlassField>
        <GlassField label="Due date"><input type="date" className="ae-input" value={due} onChange={e=>setDue(e.target.value)}/></GlassField>
        <GlassField label="Category"><input className="ae-input" value={category} onChange={e=>setCategory(e.target.value)} placeholder="Work, Personal…"/></GlassField>
        <GlassField label="Tags (comma separated)"><input className="ae-input" value={tags} onChange={e=>setTags(e.target.value)} placeholder="deep, urgent"/></GlassField>
      </div>
      <GlassField label="Notes"><textarea className="ae-textarea" rows={3} value={notes} onChange={e=>setNotes(e.target.value)}/></GlassField>
      <div className="flex justify-end gap-2"><JellyButton variant="ghost" onClick={onClose}>Cancel</JellyButton><JellyButton variant="accent" onClick={save} disabled={!title.trim()}>{task?"Save":"Add task"}</JellyButton></div>
    </div></FluidModal>}
export function TasksPanel({compact=false}:{compact?:boolean}){
  const tasks=useTasks(s=>s.tasks);const toggle=useTasks(s=>s.toggle);const remove=useTasks(s=>s.remove);const move=useTasks(s=>s.move);
  const startFocus=useFocus(s=>s.start);const setActiveTask=useFocus(s=>s.setActiveTask);const setRoute=useUi(s=>s.setRoute);
  const[view,setView]=useState<TaskView>(compact?"today":"all");const[search,setSearch]=useState("");const[editing,setEditing]=useState<Task|null|undefined>(undefined);
  const[quick,setQuick]=useState("");
  const filter:TaskFilter={view,search};const visible=useMemo(()=>filterTasks(tasks,filter),[tasks,view,search]);
  const allSorted=useMemo(()=>[...tasks].sort((a,b)=>a.order-b.order),[tasks]);
  const quickAdd=()=>{if(!quick.trim())return;useTasks.getState().add({title:quick,dueDate:view==="today"?todayKey():null});setQuick("")};
  const focusOn=(t:Task)=>{setActiveTask(t.id);startFocus();setRoute("focus")};
  return <div className="flex flex-col h-full gap-3 p-1">
    {!compact&&<div className="flex items-center justify-between gap-3 flex-wrap">
      <Segmented value={view} onChange={setView} options={VIEWS}/>
      <div className="flex items-center gap-2 flex-1 min-w-[180px] max-w-xs"><Search size={14} className="text-titanium"/><input className="ae-input" placeholder="Search tasks…" value={search} onChange={e=>setSearch(e.target.value)}/></div>
      <JellyButton variant="accent" size="sm" onClick={()=>setEditing(null)}><Plus size={14}/>New</JellyButton>
    </div>}
    <div className="flex gap-2"><input className="ae-input" placeholder="Quick add — press Enter" value={quick} onChange={e=>setQuick(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")quickAdd()}}/><JellyButton size="icon" onClick={quickAdd} ariaLabel="Add task"><Plus size={15}/></JellyButton></div>
    <div className="ae-scroll flex-1 min-h-0">
      {visible.length===0?<div className="text-center text-titanium text-sm py-8 flex flex-col items-center gap-2"><CalendarDays size={20}/><span>{view==="today"?"Nothing due today. Enjoy the calm.":"No tasks here yet."}</span></div>
      :view==="all"&&!search?<Reorder.Group axis="y" values={allSorted} onReorder={newOrder=>{const ids=newOrder.map(t=>t.id);const from=tasks.findIndex(t=>t.id===ids[0]);void from;const sorted=[...tasks].sort((a,b)=>a.order-b.order);newOrder.forEach((t,i)=>{const oldIdx=sorted.findIndex(x=>x.id===t.id);if(oldIdx!==i)move(oldIdx,i)})}} className="flex flex-col gap-1.5">
        {allSorted.filter(t=>!t.completed).map(t=><Reorder.Item key={t.id} value={t} className="list-none"><TaskRow t={t} onToggle={()=>toggle(t.id)} onEdit={()=>setEditing(t)} onDelete={()=>remove(t.id)} onFocus={()=>focusOn(t)}/></Reorder.Item>)}
      </Reorder.Group>
      :<div className="flex flex-col gap-1.5">{visible.map(t=><TaskRow key={t.id} t={t} onToggle={()=>toggle(t.id)} onEdit={()=>setEditing(t)} onDelete={()=>remove(t.id)} onFocus={()=>focusOn(t)}/>)}</div>}
    </div>
    {editing!==undefined&&<TaskEditor task={editing} onClose={()=>setEditing(undefined)}/>}
  </div>}
function TaskRow({t,onToggle,onEdit,onDelete,onFocus}:{t:Task;onToggle:()=>void;onEdit:()=>void;onDelete:()=>void;onFocus:()=>void}){
  return <div className={cn("group flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[.04] shadow-[inset_0_0_0_1px_rgba(255,255,255,.06)] hover:bg-white/[.07] transition-colors",t.completed&&"opacity-50")}>
    <button onClick={onToggle} aria-label={t.completed?"Mark incomplete":"Mark complete"} className={cn("w-5 h-5 rounded-md flex items-center justify-center shrink-0 border",t.completed?"bg-accent border-transparent":"border-white/25 hover:border-accent")} style={t.completed?{background:"var(--ae-accent)"}:undefined}>{t.completed&&<Check size={13} className="text-obsidian"/>}</button>
    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{background:PCOLOR[t.priority]}} title={t.priority}/>
    <div className="flex-1 min-w-0"><div className={cn("text-sm text-soft truncate",t.completed&&"line-through")}>{t.title}</div>
      <div className="flex gap-2 text-[11px] text-titanium flex-wrap">{t.dueDate&&<span className={cn(!t.completed&&t.dueDate<todayKey()&&"text-danger")}>{friendlyDue(t.dueDate)}</span>}{t.category&&<span>{t.category}</span>}{t.tags.map(tag=><span key={tag}>#{tag}</span>)}{t.sessionIds.length>0&&<span>{t.sessionIds.length} session{t.sessionIds.length>1?"s":""}</span>}</div></div>
    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
      {!t.completed&&<button className="ae-btn ae-btn-ghost ae-btn-icon ae-btn-sm" onClick={onFocus} title="Focus on this task"><Play size={13}/></button>}
      <button className="ae-btn ae-btn-ghost ae-btn-icon ae-btn-sm" onClick={onEdit} title="Edit"><Pencil size={13}/></button>
      <button className="ae-btn ae-btn-ghost ae-btn-icon ae-btn-sm ae-btn-danger" onClick={onDelete} title="Delete"><Trash2 size={13}/></button>
    </div></div>}