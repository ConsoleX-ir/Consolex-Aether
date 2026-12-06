import { create } from "zustand";
import { persist, createJSONStorage, subscribeWithSelector } from "zustand/middleware";
import type { Settings, EffectId, EffectSetting, SoundId, LayerState, MediaItem, WidgetInstance, WidgetKind, MusicPrefs } from "@/contracts/types";
import { DEFAULT_SETTINGS, BUILTIN_THEMES, BUILTIN_LAYOUTS } from "@/state/defaults";
import { deepMerge, sanitizeSettings } from "@/lib/settingsIO";
import { safeStorage } from "@/lib/persist";
import { uid, clamp, hexToRgba } from "@/lib/utils";
import { releaseMediaUrl } from "@/lib/media";
export type SectionKey="appearance"|"background"|"clock"|"focus"|"notifications"|"window"|"weather"|"audio"|"widgets";
interface SettingsActions{
  updateSection<K extends SectionKey>(key:K,patch:Partial<Settings[K]>):void;
  setEffect(id:EffectId,patch:Partial<EffectSetting>):void;
  setLayer(id:SoundId,patch:Partial<LayerState>):void;
  setMusic(patch:Partial<MusicPrefs>):void;
  applyTheme(id:string):void; saveTheme(name:string):void; deleteTheme(id:string):void;
  addMedia(item:MediaItem):void; removeMedia(id:string):void;
  addPreset(name:string):void; applyPreset(id:string):void; deletePreset(id:string):void;
  updateWidget(id:string,patch:Partial<WidgetInstance>):void; addWidget(kind:WidgetKind):void; removeWidget(id:string):void;
  setActiveLayout(id:string):void; saveLayout(name:string):void; deleteLayout(id:string):void;
  resetSection(key:SectionKey):void; resetAll():void; replaceAll(next:Settings):void;
}
export type SettingsStore=Settings&SettingsActions;
const WIDGET_DEFAULTS:Record<WidgetKind,{w:number;h:number}>={clock:{w:30,h:26},focus:{w:24,h:46},tasks:{w:32,h:60},notes:{w:26,h:44},calendar:{w:26,h:42},goals:{w:24,h:22},weather:{w:20,h:18},quote:{w:36,h:14},music:{w:28,h:50},stats:{w:26,h:24},soundscape:{w:30,h:62}};
function mapActiveWidgets(s:Settings,fn:(w:WidgetInstance[])=>WidgetInstance[]):Settings["widgets"]{return{...s.widgets,layouts:s.widgets.layouts.map(l=>l.id===s.widgets.activeLayoutId?{...l,widgets:fn(l.widgets)}:l)}}
export const useSettings=create<SettingsStore>()(subscribeWithSelector(persist((set,get)=>({
  ...structuredClone(DEFAULT_SETTINGS),
  updateSection:(key,patch)=>set(s=>({...s,[key]:{...(s[key] as object),...patch}})),
  setEffect:(id,patch)=>set(s=>({background:{...s.background,effects:{...s.background.effects,[id]:{...s.background.effects[id],...patch}}}})),
  setLayer:(id,patch)=>set(s=>({audio:{...s.audio,layers:{...s.audio.layers,[id]:{...s.audio.layers[id],...patch}}}})),
  setMusic:patch=>set(s=>({audio:{...s.audio,music:{...s.audio.music,...patch}}})),
  applyTheme:id=>{const s=get();const t=[...BUILTIN_THEMES,...s.themes].find(x=>x.id===id);if(!t)return;set({appearance:{...s.appearance,...t.appearance,themeId:id},background:{...s.background,...t.background}})},
  saveTheme:name=>set(s=>({themes:[...s.themes,{id:uid("th"),name:name.trim()||`Theme ${s.themes.length+1}`,appearance:{...s.appearance},background:{kind:s.background.kind,source:s.background.source,scene:s.background.scene,overlay:s.background.overlay},createdAt:Date.now()}]})),
  deleteTheme:id=>set(s=>({themes:s.themes.filter(t=>t.id!==id)})),
  addMedia:item=>set(s=>({media:[...s.media,item]})),
  removeMedia:id=>{const s=get();releaseMediaUrl(id);set({media:s.media.filter(m=>m.id!==id),background:s.background.source===id?{...s.background,kind:"gradient",source:DEFAULT_SETTINGS.background.source}:s.background,audio:{...s.audio,music:{...s.audio.music,queue:s.audio.music.queue.filter(q=>q!==id)}}})},
  addPreset:name=>set(s=>{const layers:Record<string,{volume:number;active:boolean}>={};for(const[id,l]of Object.entries(s.audio.layers))if(l.active)layers[id]={volume:l.volume,active:true};return{audio:{...s.audio,presets:[...s.audio.presets,{id:uid("p"),name:name.trim()||`Mix ${s.audio.presets.length+1}`,layers}]}}}),
  applyPreset:id=>set(s=>{const p=s.audio.presets.find(x=>x.id===id);if(!p)return s;const layers={...s.audio.layers};for(const k of Object.keys(layers) as SoundId[]){const e=p.layers[k];layers[k]={...layers[k],active:!!e?.active,volume:e?.volume??layers[k].volume}}return{audio:{...s.audio,layers}}}),
  deletePreset:id=>set(s=>({audio:{...s.audio,presets:s.audio.presets.filter(p=>p.id!==id)}})),
  updateWidget:(id,patch)=>set(s=>({widgets:mapActiveWidgets(s,ws=>ws.map(w=>w.id===id?{...w,...patch}:w))})),
  addWidget:kind=>set(s=>{const size=WIDGET_DEFAULTS[kind];const ws=s.widgets.layouts.find(l=>l.id===s.widgets.activeLayoutId)?.widgets??[];const count=ws.filter(w=>w.kind===kind).length;const widget:WidgetInstance={id:uid("w"),kind,x:clamp(4+count*3,0,96-size.w),y:clamp(8+count*3,0,96-size.h),w:size.w,h:size.h,visible:true,z:Math.max(0,...ws.map(w=>w.z))+1,settings:{}};return{widgets:mapActiveWidgets(s,list=>[...list,widget])}}),
  removeWidget:id=>set(s=>({widgets:mapActiveWidgets(s,ws=>ws.filter(w=>w.id!==id))})),
  setActiveLayout:id=>set(s=>({widgets:{...s.widgets,activeLayoutId:id}})),
  saveLayout:name=>set(s=>{const active=s.widgets.layouts.find(l=>l.id===s.widgets.activeLayoutId);if(!active)return s;const copy={id:uid("lay"),name:name.trim()||`Layout ${s.widgets.layouts.length+1}`,widgets:structuredClone(active.widgets)};return{widgets:{...s.widgets,layouts:[...s.widgets.layouts,copy],activeLayoutId:copy.id}}}),
  deleteLayout:id=>set(s=>{const layouts=s.widgets.layouts.filter(l=>l.id!==id||l.builtin);const activeLayoutId=layouts.some(l=>l.id===s.widgets.activeLayoutId)?s.widgets.activeLayoutId:layouts[0]?.id??BUILTIN_LAYOUTS[0].id;return{widgets:{...s.widgets,layouts:layouts.length?layouts:structuredClone(BUILTIN_LAYOUTS),activeLayoutId}}}),
  resetSection:key=>set(s=>({...s,[key]:structuredClone(DEFAULT_SETTINGS[key])})),
  resetAll:()=>set(structuredClone(DEFAULT_SETTINGS)),
  replaceAll:next=>set(sanitizeSettings(next)),
}),{name:"aether.settings",version:1,storage:createJSONStorage(()=>safeStorage),merge:(persisted,current)=>({...current,...sanitizeSettings(deepMerge(structuredClone(DEFAULT_SETTINGS),persisted??{}))})})));
export function syncDom(s:Settings,systemReduced:boolean):void{const root=document.documentElement;const a=s.appearance;const reduced=a.reducedMotion==="on"||(a.reducedMotion==="system"&&systemReduced);root.style.setProperty("--ae-accent",a.accent);root.style.setProperty("--ae-accent-soft",hexToRgba(a.accent,.16));root.style.setProperty("--ae-glass",String(a.glass));root.style.setProperty("--ae-blur",`${a.blur}px`);root.style.setProperty("--ae-jelly",String(a.jelly));root.style.setProperty("--ae-motion",String(reduced?0:a.motion));root.style.setProperty("--ae-speed",String(1/a.speed));root.style.setProperty("--ae-refract",String(a.refraction*.05));root.dataset.quality=a.quality;const chromium=/Chrome|Edg\//.test(navigator.userAgent)||"chrome" in window;root.dataset.refract=a.quality==="high"&&a.refraction>.02&&chromium&&!reduced?"1":"0";root.dataset.reduced=reduced?"1":"0";const fonts:Record<string,string>={sans:"var(--ae-font-sans)",display:"var(--ae-font-display)",serif:"var(--ae-font-serif)",mono:"var(--ae-font-mono)"};document.body.style.fontFamily=fonts[a.font]??fonts.sans}
export function effectiveReducedMotion(s:Settings,systemReduced:boolean):boolean{return s.appearance.reducedMotion==="on"||(s.appearance.reducedMotion==="system"&&systemReduced)}