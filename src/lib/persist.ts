import type { StateStorage } from "zustand/middleware";
const mem=new Map<string,string>();let degraded=false;
export const safeStorage:StateStorage={getItem(n){try{return window.localStorage.getItem(n)}catch{return mem.get(n)??null}},setItem(n,v){try{window.localStorage.setItem(n,v)}catch{degraded=true;mem.set(n,v)}},removeItem(n){try{window.localStorage.removeItem(n)}catch{mem.delete(n)}}};
export function storageDegraded():boolean{return degraded}