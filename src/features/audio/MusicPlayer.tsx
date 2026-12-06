import { useEffect, useState } from "react";
import { Play, Pause, SkipBack, SkipForward, Repeat, Repeat1, Shuffle, Import, Music2, Trash2 } from "lucide-react";
import { useSettings } from "@/state/settings";
import { findMedia, mediaUrl, registerBrowserFile, getBrowserFile } from "@/lib/media";
import { loadQueue, toggleMusic, advance, seek, onMusicChange, musicState, applyMusicVolume } from "@/features/audio/audioEngine";
import { parseId3, type Id3Meta } from "@/lib/id3";
import { pickMedia, isTauri } from "@/lib/tauri";
import { uid } from "@/lib/utils";
import { useUi } from "@/state/ui";
import { JellyButton } from "@/components/Glass";
import { GlassSlider } from "@/components/Controls";
import { fmtDuration } from "@/lib/time";
import { cn } from "@/lib/utils";
export function MusicPlayer({compact=false}:{compact?:boolean}){
  const music=useSettings(s=>s.audio.music);const setMusic=useSettings(s=>s.setMusic);const media=useSettings(s=>s.media);
  const addMedia=useSettings(s=>s.addMedia);const removeMedia=useSettings(s=>s.removeMedia);const toast=useUi(s=>s.toast);
  const[ms,setMs]=useState(musicState());const[meta,setMeta]=useState<Id3Meta|null>(null);const[cover,setCover]=useState<string|null>(null);
  useEffect(()=>onMusicChange(()=>setMs(musicState())),[]);
  const current=music.queue[ms.index];const item=current?findMedia(media,current):undefined;
  useEffect(()=>{let cancelled=false;setMeta(null);setCover(c=>{if(c)URL.revokeObjectURL(c);return null});if(!item)return;
    (async()=>{try{let buf:ArrayBuffer|null=null;if(isTauri){const res=await fetch(mediaUrl(item));buf=await res.arrayBuffer()}else{const f=getBrowserFile(item.id);if(f)buf=await f.arrayBuffer()}
      if(buf&&!cancelled){const m=parseId3(buf);setMeta(m);if(m?.picture){const blob=new Blob([m.picture.data.slice().buffer as ArrayBuffer],{type:m.picture.mime});setCover(URL.createObjectURL(blob))}}}catch{}})();
    return()=>{cancelled=true}},[item?.id]);
  const importFiles=async()=>{const picks=await pickMedia("audio");const ids:string[]=[];for(const p of picks){const id=uid("m");if(!isTauri&&p.file)registerBrowserFile(id,p.file);addMedia({id,name:p.name,kind:"audio",path:p.path,origin:"imported",addedAt:Date.now()});ids.push(id)}
    if(ids.length){setMusic({queue:[...music.queue,...ids]});toast(`Added ${ids.length} track(s)`,"success")}};
  const playAt=(i:number)=>loadQueue(music.queue,i);
  const cycleRepeat=()=>setMusic({repeat:music.repeat==="off"?"all":music.repeat==="all"?"one":"off"});
  return <div className="flex flex-col h-full gap-3 p-1">
    <div className="flex items-center gap-3">
      <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-white/5 flex items-center justify-center shadow-[inset_0_0_0_1px_rgba(255,255,255,.08)]">
        {cover?<img src={cover} alt="" className="w-full h-full object-cover"/>:<Music2 size={22} className="text-titanium"/>}
      </div>
      <div className="min-w-0 flex-1"><div className="text-sm text-soft truncate font-medium">{meta?.title??item?.name??"Nothing playing"}</div>
        <div className="text-xs text-titanium truncate">{meta?.artist??(item?"Local file":"Import audio to begin")}</div>
        {meta?.album&&<div className="text-[11px] text-titanium truncate">{meta.album}</div>}</div>
    </div>
    <div className="flex items-center gap-2">
      <span className="text-[11px] text-titanium ae-tabular w-10">{fmtDuration(ms.position*1000)}</span>
      <div className="flex-1"><GlassSlider value={ms.position} max={ms.duration||1} step={.1} onChange={seek}/></div>
      <span className="text-[11px] text-titanium ae-tabular w-10 text-right">{fmtDuration(ms.duration*1000)}</span>
    </div>
    <div className="flex items-center justify-center gap-2">
      <JellyButton size="icon" variant="ghost" onClick={()=>setMusic({shuffle:!music.shuffle})} title="Shuffle" ariaLabel="Shuffle"><Shuffle size={15} className={music.shuffle?"text-accent":""}/></JellyButton>
      <JellyButton size="icon" variant="ghost" onClick={()=>advance(-1)} ariaLabel="Previous"><SkipBack size={16}/></JellyButton>
      <JellyButton size="icon" variant="accent" onClick={()=>{if(ms.index<0&&music.queue.length)playAt(0);else toggleMusic()}} ariaLabel={ms.playing?"Pause":"Play"}>{ms.playing?<Pause size={17}/>:<Play size={17}/>}</JellyButton>
      <JellyButton size="icon" variant="ghost" onClick={()=>advance(1)} ariaLabel="Next"><SkipForward size={16}/></JellyButton>
      <JellyButton size="icon" variant="ghost" onClick={cycleRepeat} title={`Repeat: ${music.repeat}`} ariaLabel="Repeat">{music.repeat==="one"?<Repeat1 size={15} className="text-accent"/>:<Repeat size={15} className={music.repeat==="all"?"text-accent":""}/>}</JellyButton>
    </div>
    <GlassSlider label="Volume" value={music.volume} onChange={v=>{setMusic({volume:v});applyMusicVolume()}} format={v=>`${Math.round(v*100)}%`}/>
    {!compact&&<>
      <div className="flex items-center justify-between"><span className="ae-section-title">Playlist</span><JellyButton size="sm" onClick={importFiles}><Import size={13}/>Import</JellyButton></div>
      <div className="ae-scroll flex-1 min-h-0 flex flex-col gap-1">
        {music.queue.length===0&&<div className="text-titanium text-xs text-center py-4">Queue is empty. Import local audio files.</div>}
        {music.queue.map((id,i)=>{const m=findMedia(media,id);if(!m)return null;return <div key={id} className={cn("flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer group",i===ms.index?"bg-white/10":"hover:bg-white/5")} onClick={()=>playAt(i)}>
          <span className={cn("text-xs ae-tabular w-5",i===ms.index?"text-accent":"text-titanium")}>{i+1}</span>
          <span className="text-sm text-soft truncate flex-1">{m.name}</span>
          <button className="opacity-0 group-hover:opacity-100 text-titanium hover:text-danger" onClick={e=>{e.stopPropagation();setMusic({queue:music.queue.filter(q=>q!==id)});removeMedia(id)}} aria-label="Remove"><Trash2 size={12}/></button>
        </div>})}
      </div></>}
  </div>}