import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Task } from "@/contracts/types";
import * as ops from "@/features/tasks/taskOps";
import { safeStorage } from "@/lib/persist";
interface TasksStore{tasks:Task[];add(input:ops.TaskInput):Task;update(id:string,patch:Partial<Task>):void;toggle(id:string):void;remove(id:string):void;move(from:number,to:number):void;linkSession(taskId:string,sessionId:string):void}
export const useTasks=create<TasksStore>()(persist((set,get)=>({tasks:[],
  add:input=>{const t=ops.createTask(input,get().tasks,Date.now());set(s=>({tasks:[...s.tasks,t]}));return t},
  update:(id,patch)=>set(s=>({tasks:ops.updateTask(s.tasks,id,patch)})),
  toggle:id=>set(s=>({tasks:ops.toggleTask(s.tasks,id,Date.now())})),
  remove:id=>set(s=>({tasks:ops.deleteTask(s.tasks,id)})),
  move:(from,to)=>set(s=>({tasks:ops.moveTask(s.tasks,from,to)})),
  linkSession:(taskId,sessionId)=>set(s=>({tasks:s.tasks.map(t=>t.id===taskId&&!t.sessionIds.includes(sessionId)?{...t,sessionIds:[...t.sessionIds,sessionId]}:t)})),
}),{name:"aether.tasks",version:1,storage:createJSONStorage(()=>safeStorage)}));