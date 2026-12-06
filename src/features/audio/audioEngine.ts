import type { SoundId } from "@/contracts/types";
import { SOUND_FILES } from "@/state/defaults";
import { useSettings } from "@/state/settings";
import { effectiveGain } from "@/features/audio/audioLogic";
import { mediaUrl, findMedia } from "@/lib/media";
import { nextIndex } from "@/features/audio/audioLogic";
let ctx:AudioContext|null=null;let master:GainNode|null=null;
const buffers=new Map<string,AudioBuffer>();
const layers=new Map<SoundId,{src:AudioBufferSourceNode;gain:GainNode}>();
let chimeBuf:AudioBuffer|null=null;let started=false;
const music=new Audio();let musicIndex=-1;let musicListeners:Array<()=>void>=[];
export function onMusicChange(fn:()=>void):()=>void{musicListeners.push(fn);return()=>{musicListeners=musicListeners.filter(f=>f!==fn)}}
function emitMusic(){for(const f of musicListeners)f()}
export function musicState(){return{playing:!music.paused,index:musicIndex,position:music.currentTime,duration:isNaN(music.duration)?0:music.duration}}
function ensureCtx():AudioContext{if(!ctx){ctx=new AudioContext();master=ctx.createGain();master.connect(ctx.destination)}return ctx}
async function loadBuffer(url:string):Promise<AudioBuffer>{const c=ensureCtx();const cached=buffers.get(url);if(cached)return cached;const res=await fetch(url);const arr=await res.arrayBuffer();const buf=await c.decodeAudioData(arr);buffers.set(url,buf);return buf}
export function initAudio():void{if(started)return;started=true;const c=ensureCtx();void c.resume();useSettings.subscribe(s=>s.audio,(audio)=>{applyMix()},{fireImmediately:true});music.addEventListener("ended",()=>{advance(1)});music.addEventListener("timeupdate",emitMusic);music.addEventListener("play",emitMusic);music.addEventListener("pause",emitMusic);applyMusicVolume()}
function applyMix(){const c=ensureCtx();const s=useSettings.getState().audio;if(master)master.gain.setTargetAtTime(s.muted?0:s.master,c.currentTime,.05);for(const id of Object.keys(SOUND_FILES) as SoundId[]){const l=s.layers[id];const target=effectiveGain(s.master,s.muted,l);const existing=layers.get(id);if(target>0){if(!existing){void startLayer(id,target)}else existing.gain.gain.setTargetAtTime(l.muted?0:l.volume,c.currentTime,.1)}else if(existing){stopLayer(id)}}}
async function startLayer(id:SoundId,target:number){try{const c=ensureCtx();const url=`${import.meta.env.BASE_URL}${SOUND_FILES[id].file}`;const buf=await loadBuffer(url);if(layers.has(id))return;const s=useSettings.getState().audio;if(effectiveGain(s.master,s.muted,s.layers[id])<=0)return;const gain=c.createGain();gain.gain.value=0;gain.connect(master!);const src=c.createBufferSource();src.buffer=buf;src.loop=true;src.connect(gain);src.start();gain.gain.setTargetAtTime(useSettings.getState().audio.layers[id].volume,c.currentTime,s.fadeMs/1000);layers.set(id,{src,gain})}catch(e){console.warn("[aether] layer",id,e)}}
function stopLayer(id:SoundId){const e=layers.get(id);if(!e||!ctx)return;const s=useSettings.getState().audio;e.gain.gain.setTargetAtTime(0,ctx.currentTime,s.fadeMs/1000);const src=e.src;setTimeout(()=>{try{src.stop()}catch{}},s.fadeMs+200);layers.delete(id)}
export async function playChime(volume:number):Promise<void>{try{const c=ensureCtx();if(!chimeBuf)chimeBuf=await loadBuffer(`${import.meta.env.BASE_URL}audio/chime.ogg`);const g=c.createGain();g.gain.value=volume;g.connect(c.destination);const src=c.createBufferSource();src.buffer=chimeBuf;src.connect(g);src.start()}catch(e){console.warn("[aether] chime",e)}}
export function loadQueue(ids:string[],index=0):void{musicIndex=index;const s=useSettings.getState();const item=findMedia(s.media,ids[index]);if(!item)return;music.src=mediaUrl(item);applyMusicVolume();void music.play().catch(()=>{});emitMusic()}
export function toggleMusic():void{if(music.paused)void music.play().catch(()=>{});else music.pause();emitMusic()}
export function advance(dir:1|-1):void{const s=useSettings.getState().audio.music;const n=nextIndex(s.queue.length,musicIndex,s.repeat,s.shuffle,Math.random,dir);if(n==null){music.pause();emitMusic();return}loadQueue(s.queue,n)}
export function seek(t:number):void{music.currentTime=t;emitMusic()}
export function applyMusicVolume():void{const s=useSettings.getState().audio;music.volume=s.muted?0:s.music.volume}
export function stopAll():void{for(const id of Array.from(layers.keys()))stopLayer(id);music.pause()}