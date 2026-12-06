import { useState } from "react";
import { Volume2, VolumeX, CloudRain, Zap, Trees, Bird, Waves, Wind, Flame, Coffee, Library, Moon, Radio, Save, Trash2, Import } from "lucide-react";
import { useSettings } from "@/state/settings";
import { SOUND_IDS, SOUND_FILES } from "@/state/defaults";
import type { SoundId } from "@/contracts/types";
import { GlassSlider, GlassToggle, Section } from "@/components/Controls";
import { JellyButton } from "@/components/Glass";
import { pickMedia } from "@/lib/tauri";
import { registerBrowserFile, mediaUrl } from "@/lib/media";
import { uid } from "@/lib/utils";
import { useUi } from "@/state/ui";
import { isTauri } from "@/lib/tauri";
const ICONS:Record<SoundId,typeof CloudRain>={rain:CloudRain,thunder:Zap,forest:Trees,birds:Bird,ocean:Waves,wind:Wind,fireplace:Flame,coffee:Coffee,library:Library,night:Moon,white:Radio,pink:Radio,brown:Radio};
export function SoundscapePanel({compact=false}:{compact?:boolean}){
  const audio=useSettings(s=>s.audio);const setLayer=useSettings(s=>s.setLayer);const updateSection=useSettings(s=>s.updateSection);
  const applyPreset=useSettings(s=>s.applyPreset);const addPreset=useSettings(s=>s.addPreset);const deletePreset=useSettings(s=>s.deletePreset);
  const addMedia=useSettings(s=>s.addMedia);const media=useSettings(s=>s.media);const toast=useUi(s=>s.toast);
  const[presetName,setPresetName]=useState("");
  const importAudio=async()=>{const picks=await pickMedia("audio");for(const p of picks){const id=uid("m");if(!isTauri&&p.file)registerBrowserFile(id,p.file);addMedia({id,name:p.name,kind:"audio",path:p.path,origin:"imported",addedAt:Date.now()})}if(picks.length)toast(`Imported ${picks.length} audio file(s)`,"success")};
  const imported=media.filter(m=>m.kind==="audio");
  return <div className="flex flex-col h-full gap-4 p-1">
    <div className="flex items-center gap-3">
      <JellyButton size="icon" variant={audio.muted?"accent":"ghost"} onClick={()=>updateSection("audio",{muted:!audio.muted})} ariaLabel={audio.muted?"Unmute":"Mute"}>{audio.muted?<VolumeX size={16}/>:<Volume2 size={16}/>}</JellyButton>
      <GlassSlider label="Master" value={audio.master} onChange={v=>updateSection("audio",{master:v})} format={v=>`${Math.round(v*100)}%`}/>
    </div>
    <div className="ae-scroll flex-1 min-h-0 flex flex-col gap-1.5">
      {SOUND_IDS.map(id=>{const l=audio.layers[id];const Icon=ICONS[id];return <div key={id} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[.04] shadow-[inset_0_0_0_1px_rgba(255,255,255,.05)]">
        <button onClick={()=>setLayer(id,{active:!l.active})} className={l.active?"text-accent":"text-titanium hover:text-silver"} title={SOUND_FILES[id].name} aria-label={`Toggle ${SOUND_FILES[id].name}`}><Icon size={17}/></button>
        <span className="w-24 text-sm text-soft shrink-0">{SOUND_FILES[id].name}</span>
        <div className="flex-1"><GlassSlider value={l.volume} onChange={v=>setLayer(id,{volume:v})}/></div>
        <button onClick={()=>setLayer(id,{muted:!l.muted})} className={l.muted?"text-danger":"text-titanium hover:text-silver"} aria-label={`Mute ${SOUND_FILES[id].name}`}>{l.muted?<VolumeX size={14}/>:<Volume2 size={14}/>}</button>
        <GlassToggle checked={l.active} onChange={v=>setLayer(id,{active:v})}/>
      </div>})}
    </div>
    {!compact&&<Section title="Presets">
      <div className="flex flex-wrap gap-2">{audio.presets.map(p=><span key={p.id} className="ae-chip ae-chip-accent cursor-pointer group" onClick={()=>applyPreset(p.id)}>{p.name}<button className="opacity-0 group-hover:opacity-100 ml-1" onClick={e=>{e.stopPropagation();deletePreset(p.id)}} aria-label={`Delete ${p.name}`}><Trash2 size={11}/></button></span>)}</div>
      <div className="flex gap-2"><input className="ae-input" placeholder="Save current mix as…" value={presetName} onChange={e=>setPresetName(e.target.value)}/><JellyButton size="sm" onClick={()=>{addPreset(presetName);setPresetName("")}}><Save size={13}/>Save mix</JellyButton></div>
    </Section>}
    {!compact&&<Section title="Custom sounds">
      <div className="flex items-center gap-2"><JellyButton size="sm" onClick={importAudio}><Import size={13}/>Import audio</JellyButton><span className="text-xs text-titanium">{imported.length} imported</span></div>
      {imported.map(m=><audio key={m.id} controls loop src={mediaUrl(m)} className="w-full h-8 mt-1" style={{filter:"invert(.85) hue-rotate(180deg)"}}/>)}
    </Section>}
  </div>}