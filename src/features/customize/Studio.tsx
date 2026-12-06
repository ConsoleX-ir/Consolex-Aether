import { useState } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { Download, Upload, RotateCcw, Plus, Trash2, Check, Import, MapPin } from "lucide-react";
import { useSettings, type SectionKey } from "@/state/settings";
import { useUi } from "@/state/ui";
import { ACCENTS, GRADIENTS, BUNDLED_MEDIA, BUILTIN_THEMES, BUILTIN_LAYOUTS, EFFECT_IDS, TIMEZONES } from "@/state/defaults";
import type { GlassMaterial, QualityTier, FontChoice, BackgroundKind, EffectId, WidgetKind, ProceduralScene } from "@/contracts/types";
import { GlassSlider, GlassToggle, GlassField, GlassSelect, Segmented, Section, Row } from "@/components/Controls";
import { JellyButton, GlassSurface } from "@/components/Glass";
import { WIDGET_LABELS } from "@/features/widgets/registry";
import { makeExport, parseImport } from "@/lib/settingsIO";
import { exportSettingsFile, importSettingsFile, pickMedia, syncWindowPrefs } from "@/lib/tauri";
import { registerBrowserFile, allMedia } from "@/lib/media";
import { uid, pct } from "@/lib/utils";
import { isTauri } from "@/lib/tauri";
const TABS=["appearance","background","effects","clock","focus","sound","widgets","notifications","themes","data"] as const;
type Tab=typeof TABS[number];
function AppearanceTab(){const a=useSettings(s=>s.appearance);const up=useSettings(s=>s.updateSection);
  return <div className="flex flex-col gap-5">
    <Section title="Accent"><div className="flex gap-2 flex-wrap">{ACCENTS.map(ac=><button key={ac.id} title={ac.name} onClick={()=>up("appearance",{accent:ac.hex})} className="w-8 h-8 rounded-full flex items-center justify-center transition-transform hover:scale-110" style={{background:ac.hex,boxShadow:a.accent===ac.hex?"0 0 0 2px var(--ae-obsidian),0 0 0 4px "+ac.hex:undefined}}>{a.accent===ac.hex&&<Check size={14} className="text-obsidian"/>}</button>)}
      <input type="color" value={a.accent} onChange={e=>up("appearance",{accent:e.target.value})} className="w-8 h-8 rounded-full cursor-pointer bg-transparent" title="Custom accent"/></div></Section>
    <Section title="Glass material"><Segmented value={a.material} onChange={v=>up("appearance",{material:v as GlassMaterial})} options={[{value:"clear",label:"Clear"},{value:"frosted",label:"Frosted"},{value:"smoked",label:"Smoked"},{value:"crystal",label:"Crystal"},{value:"obsidian",label:"Obsidian"}]}/></Section>
    <Section title="Rendering quality"><Segmented value={a.quality} onChange={v=>up("appearance",{quality:v as QualityTier})} options={[{value:"low",label:"Low"},{value:"balanced",label:"Balanced"},{value:"high",label:"High + refraction"}]}/>
      <div className="text-xs text-titanium">High enables real SVG refraction in WebView2/Chromium. Low disables backdrop blur for maximum performance.</div></Section>
    <GlassSlider label="Glass intensity" value={a.glass} onChange={v=>up("appearance",{glass:v})} format={pct}/>
    <GlassSlider label="Blur" value={a.blur} min={0} max={30} step={1} onChange={v=>up("appearance",{blur:v})} format={v=>`${v}px`}/>
    <GlassSlider label="Refraction" value={a.refraction} onChange={v=>up("appearance",{refraction:v})} format={pct}/>
    <GlassSlider label="Jelly physics" value={a.jelly} onChange={v=>up("appearance",{jelly:v})} format={pct}/>
    <GlassSlider label="Ambient motion" value={a.motion} onChange={v=>up("appearance",{motion:v})} format={pct}/>
    <GlassSlider label="Animation speed" value={a.speed} min={.5} max={1.5} step={.05} onChange={v=>up("appearance",{speed:v})} format={v=>`${v.toFixed(2)}×`}/>
    <GlassSelect label="Typography" value={a.font} onChange={v=>up("appearance",{font:v as FontChoice})} options={[{value:"sans",label:"Segoe UI (sans)"},{value:"display",label:"Segoe UI Display"},{value:"serif",label:"Georgia (serif)"},{value:"mono",label:"Cascadia (mono)"}]}/>
    <GlassSelect label="Reduced motion" value={a.reducedMotion} onChange={v=>up("appearance",{reducedMotion:v as "system"|"on"|"off"})} options={[{value:"system",label:"Follow system"},{value:"on",label:"Always reduce"},{value:"off",label:"Never reduce"}]}/>
  </div>}
function BackgroundTab(){const bg=useSettings(s=>s.background);const media=useSettings(s=>s.media);const up=useSettings(s=>s.updateSection);const addMedia=useSettings(s=>s.addMedia);const removeMedia=useSettings(s=>s.removeMedia);const toast=useUi(s=>s.toast);
  const importBg=async(kind:"image"|"video")=>{const picks=await pickMedia(kind);for(const p of picks){const id=uid("m");if(!isTauri&&p.file)registerBrowserFile(id,p.file);addMedia({id,name:p.name,kind,path:p.path,origin:"imported",addedAt:Date.now()});up("background",{kind,source:id})}if(picks.length)toast(`Imported ${picks.length} ${kind}(s)`,"success")};
  const images=allMedia(media).filter(m=>m.kind==="image");const videos=allMedia(media).filter(m=>m.kind==="video");
  return <div className="flex flex-col gap-5">
    <Segmented value={bg.kind} onChange={v=>up("background",{kind:v as BackgroundKind})} options={[{value:"gradient",label:"Gradient"},{value:"image",label:"Image"},{value:"video",label:"Video"},{value:"procedural",label:"Procedural"}]}/>
    {bg.kind==="gradient"&&<div className="grid grid-cols-3 gap-2">{Object.entries(GRADIENTS).map(([id,g])=><button key={id} onClick={()=>up("background",{source:id})} className="h-16 rounded-xl relative overflow-hidden" style={{background:g.css,boxShadow:bg.source===id?"0 0 0 2px var(--ae-accent)":"inset 0 0 0 1px rgba(255,255,255,.1)"}}><span className="absolute bottom-1 left-2 text-[10px] text-silver">{g.name}</span></button>)}</div>}
    {bg.kind==="image"&&<><div className="grid grid-cols-3 gap-2">{images.map(m=><button key={m.id} onClick={()=>up("background",{source:m.id})} className="h-16 rounded-xl relative overflow-hidden bg-white/5" style={{boxShadow:bg.source===m.id?"0 0 0 2px var(--ae-accent)":"inset 0 0 0 1px rgba(255,255,255,.1)"}}><img src={m.origin==="bundled"?`${import.meta.env.BASE_URL}${m.path}`:undefined} alt="" className="w-full h-full object-cover"/><span className="absolute bottom-1 left-2 text-[10px] text-silver drop-shadow">{m.name}</span>{m.origin==="imported"&&<span className="absolute top-1 right-1 text-[9px] ae-chip">imported</span>}</button>)}</div>
      <div className="flex gap-2"><JellyButton size="sm" onClick={()=>importBg("image")}><Import size={13}/>Import image</JellyButton>{media.filter(m=>m.kind==="image"&&bg.source===m.id).map(m=><JellyButton key={m.id} size="sm" variant="danger" onClick={()=>removeMedia(m.id)}><Trash2 size={13}/>Remove current</JellyButton>)}</div></>}
    {bg.kind==="video"&&<><div className="flex flex-wrap gap-2">{videos.map(m=><button key={m.id} onClick={()=>up("background",{source:m.id})} className="ae-chip" style={{boxShadow:bg.source===m.id?"0 0 0 1px var(--ae-accent)":undefined}}>{m.name}</button>)}</div>
      <JellyButton size="sm" onClick={()=>importBg("video")}><Import size={13}/>Import video</JellyButton>
      <GlassSlider label="Playback speed" value={bg.speed} min={.25} max={2} step={.05} onChange={v=>up("background",{speed:v})} format={v=>`${v.toFixed(2)}×`}/>
      <GlassSlider label="Video volume" value={bg.volume} onChange={v=>up("background",{volume:v})} format={pct}/></>}
    {bg.kind==="procedural"&&<Segmented value={bg.scene} onChange={v=>up("background",{scene:v as ProceduralScene})} options={[{value:"aurora",label:"Aurora"},{value:"ember",label:"Ember"},{value:"tide",label:"Tide"},{value:"nebula",label:"Nebula"}]}/>}
    <Section title="Adjustments">
      <GlassSlider label="Brightness" value={bg.brightness} min={.2} max={1.6} step={.02} onChange={v=>up("background",{brightness:v})} format={pct}/>
      <GlassSlider label="Saturation" value={bg.saturation} min={0} max={2} step={.02} onChange={v=>up("background",{saturation:v})} format={pct}/>
      <GlassSlider label="Contrast" value={bg.contrast} min={.5} max={1.6} step={.02} onChange={v=>up("background",{contrast:v})} format={pct}/>
      <GlassSlider label="Blur" value={bg.blur} min={0} max={40} step={1} onChange={v=>up("background",{blur:v})} format={v=>`${v}px`}/>
      <GlassSlider label="Overlay" value={bg.overlay} min={0} max={.9} step={.02} onChange={v=>up("background",{overlay:v})} format={pct}/>
      <GlassSlider label="Motion" value={bg.motion} onChange={v=>up("background",{motion:v})} format={pct}/>
      <GlassSlider label="Transition" value={bg.transitionMs} min={0} max={3000} step={100} onChange={v=>up("background",{transitionMs:v})} format={v=>`${v}ms`}/>
    </Section></div>}
function EffectsTab(){const effects=useSettings(s=>s.background.effects);const setEffect=useSettings(s=>s.setEffect);
  return <div className="flex flex-col gap-2">{EFFECT_IDS.map((id:EffectId)=><div key={id} className="flex items-center gap-4 px-3 py-2 rounded-xl bg-white/[.03]">
    <span className="w-28 text-sm text-soft capitalize">{id}</span><div className="flex-1"><GlassSlider value={effects[id].intensity} onChange={v=>setEffect(id,{intensity:v})} format={pct}/></div>
    <GlassToggle checked={effects[id].enabled} onChange={v=>setEffect(id,{enabled:v})}/></div>)}
    <div className="text-xs text-titanium mt-2">Rain, snow, particles, stars and dust render on one shared canvas. Fog, clouds, rays, condensation and reflections are compositor-only CSS layers. All effects pause when the window is hidden or reduced motion is active.</div></div>}
function ClockTab(){const c=useSettings(s=>s.clock);const up=useSettings(s=>s.updateSection);
  return <div className="flex flex-col gap-4">
    <Segmented value={c.style} onChange={v=>up("clock",{style:v as "digital"|"analog"})} options={[{value:"digital",label:"Digital"},{value:"analog",label:"Analog"}]}/>
    <Row label="12-hour format"><GlassToggle checked={c.hour12} onChange={v=>up("clock",{hour12:v})}/></Row>
    <Row label="Show seconds"><GlassToggle checked={c.seconds} onChange={v=>up("clock",{seconds:v})}/></Row>
    <Row label="Show weekday"><GlassToggle checked={c.weekday} onChange={v=>up("clock",{weekday:v})}/></Row>
    <Row label="Glow"><GlassToggle checked={c.glow} onChange={v=>up("clock",{glow:v})}/></Row>
    <GlassSelect label="Date format" value={c.dateStyle} onChange={v=>up("clock",{dateStyle:v as "full"|"long"|"medium"|"none"})} options={[{value:"full",label:"Full (weekday, month day, year)"},{value:"long",label:"Long"},{value:"medium",label:"Medium"},{value:"none",label:"Hidden"}]}/>
    <GlassSelect label="Timezone" value={c.timezone} onChange={v=>up("clock",{timezone:v})} options={TIMEZONES.map(t=>({value:t,label:t}))}/>
    <GlassSlider label="Size" value={c.scale} min={.5} max={2} step={.05} onChange={v=>up("clock",{scale:v})} format={v=>`${v.toFixed(2)}×`}/>
    <GlassSelect label="Font" value={c.font} onChange={v=>up("clock",{font:v as FontChoice})} options={[{value:"sans",label:"Sans"},{value:"display",label:"Display"},{value:"serif",label:"Serif"},{value:"mono",label:"Mono"}]}/>
    <GlassSlider label="Weight" value={c.weight} min={200} max={700} step={100} onChange={v=>up("clock",{weight:v})} format={v=>String(v)}/>
    <GlassSlider label="Tracking" value={c.tracking} min={-.05} max={.2} step={.005} onChange={v=>up("clock",{tracking:v})} format={v=>`${v.toFixed(3)}em`}/>
  </div>}
function FocusTab(){const f=useSettings(s=>s.focus);const up=useSettings(s=>s.updateSection);const n=(k:keyof typeof f,label:string,min:number,max:number)=><GlassSlider key={k} label={label} value={f[k] as number} min={min} max={max} step={1} onChange={v=>up("focus",{[k]:v})} format={v=>`${v}m`}/>;
  return <div className="flex flex-col gap-3">
    {n("pomodoroMin","Pomodoro",1,240)}{n("shortBreakMin","Short break",1,60)}{n("longBreakMin","Long break",1,120)}
    <GlassSlider label="Cycles before long break" value={f.cyclesBeforeLong} min={2} max={8} step={1} onChange={v=>up("focus",{cyclesBeforeLong:v})} format={v=>String(v)}/>
    {n("deepMin","Deep work",5,480)}{n("shortMin","Short focus",1,120)}{n("longMin","Long focus",5,360)}{n("customMin","Custom session",1,480)}{n("dailyGoalMin","Daily goal",10,960)}
    <Row label="Auto-start breaks"><GlassToggle checked={f.autoStartBreaks} onChange={v=>up("focus",{autoStartBreaks:v})}/></Row>
    <Row label="Auto-start next focus"><GlassToggle checked={f.autoStartFocus} onChange={v=>up("focus",{autoStartFocus:v})}/></Row>
  </div>}
function SoundTab(){const a=useSettings(s=>s.audio);const up=useSettings(s=>s.updateSection);
  return <div className="flex flex-col gap-4">
    <GlassSlider label="Master volume" value={a.master} onChange={v=>up("audio",{master:v})} format={pct}/>
    <GlassSlider label="Fade duration" value={a.fadeMs} min={100} max={4000} step={100} onChange={v=>up("audio",{fadeMs:v})} format={v=>`${v}ms`}/>
    <Row label="Mute everything"><GlassToggle checked={a.muted} onChange={v=>up("audio",{muted:v})}/></Row>
    <div className="text-xs text-titanium">Layer mixes and presets are managed in the Soundscape page. All bundled sounds are procedurally synthesized and CC0-licensed (see ASSET_CREDITS.md).</div>
  </div>}
function WidgetsTab(){const w=useSettings(s=>s.widgets);const s=useSettings();const weather=s.weather;const[layoutName,setLayoutName]=useState("");const[city,setCity]=useState("");const[geoBusy,setGeoBusy]=useState(false);const toast=useUi(s=>s.toast);
  const layout=w.layouts.find(l=>l.id===w.activeLayoutId)??w.layouts[0];
  const geocode=async()=>{if(!city.trim())return;setGeoBusy(true);try{const res=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`);const j=await res.json();const r=j.results?.[0];if(r){s.updateSection("weather",{enabled:true,label:`${r.name}, ${r.country_code}`,lat:r.latitude,lon:r.longitude});toast(`Location set: ${r.name}`,"success")}else toast("Location not found","error")}catch{toast("Geocoding requires internet","error")}finally{setGeoBusy(false)}};
  return <div className="flex flex-col gap-5">
    <Section title="Layout"><div className="flex flex-wrap gap-2">{w.layouts.map(l=><button key={l.id} className="ae-chip" style={{boxShadow:l.id===w.activeLayoutId?"0 0 0 1px var(--ae-accent)":undefined}} onClick={()=>s.setActiveLayout(l.id)}>{l.name}{!l.builtin&&<button className="ml-1 hover:text-danger" onClick={e=>{e.stopPropagation();s.deleteLayout(l.id)}}><Trash2 size={10}/></button>}</button>)}</div>
      <div className="flex gap-2"><input className="ae-input" placeholder="Save current layout as…" value={layoutName} onChange={e=>setLayoutName(e.target.value)}/><JellyButton size="sm" onClick={()=>{s.saveLayout(layoutName);setLayoutName("")}}>Save layout</JellyButton></div>
      <Row label="Snap to grid"><GlassToggle checked={w.snap} onChange={v=>s.updateSection("widgets",{snap:v})}/></Row></Section>
    <Section title="Widgets in this layout"><div className="flex flex-col gap-1">{layout.widgets.map(wi=><Row key={wi.id} label={WIDGET_LABELS[wi.kind]}><GlassToggle checked={wi.visible} onChange={v=>s.updateWidget(wi.id,{visible:v})}/><button className="text-titanium hover:text-danger" onClick={()=>s.removeWidget(wi.id)}><Trash2 size={13}/></button></Row>)}</div>
      <div className="flex flex-wrap gap-1.5">{(Object.keys(WIDGET_LABELS) as WidgetKind[]).map(k=><button key={k} className="ae-chip hover:bg-white/10" onClick={()=>s.addWidget(k)}><Plus size={10}/>{WIDGET_LABELS[k]}</button>)}</div></Section>
    <Section title="Weather location (optional, online)"><div className="flex gap-2"><input className="ae-input" placeholder="City name…" value={city} onChange={e=>setCity(e.target.value)}/><JellyButton size="sm" onClick={geocode} disabled={geoBusy}><MapPin size={13}/>Set</JellyButton></div>
      {weather.enabled&&<div className="text-xs text-titanium">Current: {weather.label} · <button className="text-danger" onClick={()=>s.updateSection("weather",{enabled:false,lat:null,lon:null})}>disable</button></div>}
      <Segmented value={weather.unit} onChange={v=>s.updateSection("weather",{unit:v as "c"|"f"})} options={[{value:"c",label:"°C"},{value:"f",label:"°F"}]}/></Section>
    <Section title="Windows integration">
      <Row label="Minimize to tray"><GlassToggle checked={s.window.minimizeToTray} onChange={v=>{s.updateSection("window",{minimizeToTray:v});void syncWindowPrefs({...s.window,minimizeToTray:v})}}/></Row>
      <Row label="Always on top"><GlassToggle checked={s.window.alwaysOnTop} onChange={v=>{s.updateSection("window",{alwaysOnTop:v});void syncWindowPrefs({...s.window,alwaysOnTop:v})}}/></Row>
      <Row label="Launch at startup"><GlassToggle checked={s.window.launchAtStartup} onChange={v=>{s.updateSection("window",{launchAtStartup:v});void syncWindowPrefs({...s.window,launchAtStartup:v})}}/></Row>
      <Row label="Start minimized"><GlassToggle checked={s.window.startMinimized} onChange={v=>{s.updateSection("window",{startMinimized:v});void syncWindowPrefs({...s.window,startMinimized:v})}}/></Row>
    </Section></div>}
function NotificationsTab(){const n=useSettings(s=>s.notifications);const up=useSettings(s=>s.updateSection);
  return <div className="flex flex-col gap-3">
    <Row label="Enable notifications"><GlassToggle checked={n.enabled} onChange={v=>up("notifications",{enabled:v})}/></Row>
    <Row label="Session complete"><GlassToggle checked={n.sessions} onChange={v=>up("notifications",{sessions:v})}/></Row>
    <Row label="Break finished"><GlassToggle checked={n.breaks} onChange={v=>up("notifications",{breaks:v})}/></Row>
    <Row label="Completion sound"><GlassToggle checked={n.sound} onChange={v=>up("notifications",{sound:v})}/></Row>
    <GlassSlider label="Sound volume" value={n.volume} onChange={v=>up("notifications",{volume:v})} format={pct}/>
    <div className="text-xs text-titanium">Global shortcuts (registered by the Rust backend): Ctrl+Shift+F toggle focus · Ctrl+Shift+A show/hide window · Ctrl+Shift+M mute. In-app: Space start/pause · M mute · 1–7 navigate · ? shortcuts.</div>
  </div>}
function ThemesTab(){const s=useSettings();const[name,setName]=useState("");
  return <div className="flex flex-col gap-4">
    <Section title="Built-in themes"><div className="grid grid-cols-2 gap-2">{BUILTIN_THEMES.map(t=><button key={t.id} onClick={()=>s.applyTheme(t.id)} className="px-3 py-2.5 rounded-xl text-left text-sm text-soft bg-white/[.04] hover:bg-white/[.08] transition-colors" style={{boxShadow:s.appearance.themeId===t.id?"0 0 0 1px var(--ae-accent)":"inset 0 0 0 1px rgba(255,255,255,.07)"}}><span className="inline-block w-3 h-3 rounded-full mr-2 align-middle" style={{background:t.appearance.accent}}/>{t.name}</button>)}</div></Section>
    <Section title="Your themes"><div className="flex gap-2"><input className="ae-input" placeholder="Save current appearance as…" value={name} onChange={e=>setName(e.target.value)}/><JellyButton size="sm" onClick={()=>{s.saveTheme(name);setName("")}}>Save theme</JellyButton></div>
      {s.themes.length===0?<div className="text-xs text-titanium">No custom themes yet.</div>:s.themes.map(t=><Row key={t.id} label={t.name}><JellyButton size="sm" onClick={()=>s.applyTheme(t.id)}>Apply</JellyButton><button className="text-titanium hover:text-danger" onClick={()=>s.deleteTheme(t.id)}><Trash2 size={13}/></button></Row>)}</Section>
  </div>}
function DataTab(){const s=useSettings();const toast=useUi(s=>s.toast);const[confirmReset,setConfirmReset]=useState(false);
  const doExport=async()=>{const r=await exportSettingsFile(JSON.stringify(makeExport(s),null,2));if(r==="saved")toast("Settings exported","success");else if(r==="error")toast("Export failed","error")};
  const doImport=async()=>{const text=await importSettingsFile();if(text==null)return;const r=parseImport(text);if(r.ok){s.replaceAll(r.settings);toast("Settings imported","success")}else toast("Import rejected","error",r.error)};
  const sections:SectionKey[]=["appearance","background","clock","focus","notifications","window","weather","audio","widgets"];
  return <div className="flex flex-col gap-5">
    <Section title="Import / export"><div className="flex gap-2"><JellyButton onClick={doExport}><Download size={14}/>Export settings</JellyButton><JellyButton onClick={doImport}><Upload size={14}/>Import settings</JellyButton></div>
      <div className="text-xs text-titanium">Exports a validated, versioned JSON envelope. Imports are sanitized and clamped — malformed files are rejected with a clear error.</div></Section>
    <Section title="Reset per section"><div className="flex flex-wrap gap-1.5">{sections.map(k=><button key={k} className="ae-chip hover:bg-white/10 capitalize" onClick={()=>{s.resetSection(k);toast(`${k} reset to defaults`)}}><RotateCcw size={10}/>{k}</button>)}</div></Section>
    <Section title="Factory reset">{confirmReset?<div className="flex gap-2 items-center"><span className="text-sm text-danger">Erase all settings?</span><JellyButton size="sm" variant="danger" onClick={()=>{s.resetAll();setConfirmReset(false);toast("All settings reset")}}>Yes, reset everything</JellyButton><JellyButton size="sm" variant="ghost" onClick={()=>setConfirmReset(false)}>Cancel</JellyButton></div>
      :<JellyButton variant="danger" size="sm" onClick={()=>setConfirmReset(true)}><RotateCcw size={13}/>Reset to defaults</JellyButton>}</Section>
  </div>}
export function Studio(){const[tab,setTab]=useState<Tab>("appearance");
  return <Tabs.Root value={tab} onValueChange={v=>setTab(v as Tab)} className="flex h-full gap-4">
    <Tabs.List className="flex flex-col gap-1 w-40 shrink-0 ae-scroll" aria-label="Customization sections">
      {TABS.map(t=><Tabs.Trigger key={t} value={t} className="text-left px-3 py-2 rounded-lg text-sm capitalize transition-colors text-titanium hover:text-silver data-[state=active]:bg-white/10 data-[state=active]:text-soft">{t}</Tabs.Trigger>)}
    </Tabs.List>
    <div className="flex-1 min-w-0 ae-scroll pr-2">
      <Tabs.Content value="appearance"><AppearanceTab/></Tabs.Content>
      <Tabs.Content value="background"><BackgroundTab/></Tabs.Content>
      <Tabs.Content value="effects"><EffectsTab/></Tabs.Content>
      <Tabs.Content value="clock"><ClockTab/></Tabs.Content>
      <Tabs.Content value="focus"><FocusTab/></Tabs.Content>
      <Tabs.Content value="sound"><SoundTab/></Tabs.Content>
      <Tabs.Content value="widgets"><WidgetsTab/></Tabs.Content>
      <Tabs.Content value="notifications"><NotificationsTab/></Tabs.Content>
      <Tabs.Content value="themes"><ThemesTab/></Tabs.Content>
      <Tabs.Content value="data"><DataTab/></Tabs.Content>
    </div></Tabs.Root>}