export function cn(...p:Array<string|false|null|undefined>):string{return p.filter(Boolean).join(" ")}
export function clamp(v:number,min:number,max:number):number{return Number.isNaN(v)?min:Math.min(max,Math.max(min,v))}
export function uid(prefix="id"):string{const c=globalThis.crypto as Crypto|undefined;if(c?.randomUUID)return `${prefix}_${c.randomUUID().slice(0,13)}`;return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2,8)}`}
export function hexToRgb(hex:string):[number,number,number]{const m=/^#?([0-9a-f]{6})$/i.exec(hex.trim());if(!m)return[127,180,201];const n=parseInt(m[1],16);return[(n>>16)&255,(n>>8)&255,n&255]}
export function hexToRgba(hex:string,a:number):string{const[r,g,b]=hexToRgb(hex);return `rgba(${r}, ${g}, ${b}, ${a})`}
export function pct(v:number):string{return `${Math.round(v*100)}%`}
export function debounce<A extends unknown[]>(fn:(...a:A)=>void,ms:number):(...a:A)=>void{let t:ReturnType<typeof setTimeout>|null=null;return(...a:A)=>{if(t)clearTimeout(t);t=setTimeout(()=>fn(...a),ms)}}