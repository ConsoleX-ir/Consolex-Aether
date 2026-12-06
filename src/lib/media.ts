import type { MediaItem } from "@/contracts/types";
import { BUNDLED_MEDIA } from "@/state/defaults";
import { isTauri } from "@/lib/tauri";
const browserFiles=new Map<string,File>();const objectUrls=new Map<string,string>();
export function registerBrowserFile(id:string,file:File):void{browserFiles.set(id,file)}
export function getBrowserFile(id:string):File|undefined{return browserFiles.get(id)}
export function allMedia(imported:MediaItem[]):MediaItem[]{return[...BUNDLED_MEDIA,...imported]}
export function findMedia(imported:MediaItem[],id:string):MediaItem|undefined{return allMedia(imported).find(m=>m.id===id)}
export function mediaUrl(item:MediaItem):string{if(item.origin==="bundled")return `${import.meta.env.BASE_URL}${item.path}`;if(isTauri&&item.path){const w=window as unknown as{__TAURI_INTERNALS__?:{convertFileSrc?:(p:string,proto?:string)=>string}};const c=w.__TAURI_INTERNALS__?.convertFileSrc;if(c)return c(item.path);return `http://asset.localhost/${encodeURIComponent(item.path)}`}const cached=objectUrls.get(item.id);if(cached)return cached;const file=browserFiles.get(item.id);if(file){const url=URL.createObjectURL(file);objectUrls.set(item.id,url);return url}return ""}
export function releaseMediaUrl(id:string):void{const u=objectUrls.get(id);if(u){URL.revokeObjectURL(u);objectUrls.delete(id)}browserFiles.delete(id)}