import { useEffect, useState } from "react";
import { MotionConfig, AnimatePresence, motion } from "motion/react";
import { Volume2, VolumeX, Keyboard, Minus, Timer } from "lucide-react";
import { useSettings, syncDom, effectiveReducedMotion } from "@/state/settings";
import { useUi } from "@/state/ui";
import { useFocus } from "@/state/focus";
import { remainingAt } from "@/features/focus/focusEngine";
import { fmtDuration } from "@/lib/time";
import { useNow } from "@/hooks/useNow";
import { useHotkeys } from "@/hooks/useHotkeys";
import { AmbientLayer } from "@/features/ambient/AmbientLayer";
import { SvgFilters } from "@/components/SvgFilters";
import { GlassNavigation } from "@/components/GlassNavigation";
import { GlassSurface, JellyButton } from "@/components/Glass";
import { Toasts } from "@/components/Toasts";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { FluidModal } from "@/components/FluidModal";
import { WidgetHost } from "@/features/widgets/WidgetHost";
import { FocusPanel } from "@/features/focus/FocusPanel";
import { TasksPanel } from "@/features/tasks/TasksPanel";
import { NotesPanel } from "@/features/notes/NotesPanel";
import { SoundscapePanel } from "@/features/audio/SoundscapePanel";
import { MusicPlayer } from "@/features/audio/MusicPlayer";
import { StatsPanel } from "@/features/stats/StatsPanel";
import { Studio } from "@/features/customize/Studio";
import { listenShortcuts, minimizeToTray, syncWindowPrefs, isTauri } from "@/lib/tauri";
import { initAudio } from "@/features/audio/audioEngine";
import { pageTransition } from "@/lib/springs";
import type { Route } from "@/contracts/types";
function useSystemReduced():boolean{const[r,setR]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);useEffect(()=>{const mq=window.matchMedia("(prefers-reduced-motion: reduce)");const fn=()=>setR(mq.matches);mq.addEventListener("change",fn);return()=>mq.removeEventListener("change",fn)},[]);return r}
function TopBar(){const now=useNow(500);const st=useFocus(s=>s.state);const audio=useSettings(s=>s.audio);const up=useSettings(s=>s.updateSection);const setShortcuts=useUi(s=>s.setShortcutsOpen);const setRoute=useUi(s=>s.setRoute);
  const active=st.status==="running"||st.status==="paused";
  return <div className="flex items-center justify-end gap-2 px-4 pt-3">
    {active&&<button className="ae-chip ae-chip-accent cursor-pointer" onClick={()=>setRoute("focus")} title="Open focus"><Timer size={12}/><span className="ae-tabular">{fmtDuration(remainingAt(st,now))}</span><span className="text-titanium">{st.phase==="focus"?"focus":"break"}</span></button>}
    <JellyButton size="icon" variant="ghost" onClick={()=>up("audio",{muted:!audio.muted})} ariaLabel={audio.muted?"Unmute":"Mute"}>{audio.muted?<VolumeX size={16}/>:<Volume2 size={16}/>}</JellyButton>
    <JellyButton size="icon" variant="ghost" onClick={()=>setShortcuts(true)} ariaLabel="Keyboard shortcuts"><Keyboard size={16}/></JellyButton>
    {isTauri&&<JellyButton size="icon" variant="ghost" onClick={()=>void minimizeToTray()} ariaLabel="Minimize to tray"><Minus size={16}/></JellyButton>}
  </div>}
function RouteView({route}:{route:Route}){switch(route){case "sanctuary":return <WidgetHost/>;case "focus":return <div className="h-full flex items-center justify-center"><GlassSurface className="p-8 w-[440px] max-w-full" elevation={2}><FocusPanel/></GlassSurface></div>;
  case "tasks":return <GlassSurface className="h-full p-4" elevation={1}><TasksPanel/></GlassSurface>;
  case "notes":return <GlassSurface className="h-full p-4" elevation={1}><NotesPanel/></GlassSurface>;
  case "soundscape":return <div className="h-full grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-4"><GlassSurface className="p-4 min-h-0" elevation={1}><SoundscapePanel/></GlassSurface><GlassSurface className="p-4 min-h-0 hidden xl:block" elevation={1}><MusicPlayer/></GlassSurface></div>;
  case "stats":return <GlassSurface className="h-full p-5" elevation={1}><StatsPanel/></GlassSurface>;
  case "studio":return <GlassSurface className="h-full p-5" elevation={1}><Studio/></GlassSurface>}}
export default function App(){
  const route=useUi(s=>s.route);const systemReduced=useSystemReduced();const settings=useSettings();
  const reduced=effectiveReducedMotion(settings,systemReduced);const speed=settings.appearance.speed;
  const shortcutsOpen=useUi(s=>s.shortcutsOpen);const setShortcuts=useUi(s=>s.setShortcutsOpen);
  useHotkeys();
  useEffect(()=>{syncDom(settings,systemReduced)},[settings,systemReduced]);
  useEffect(()=>{const id=setInterval(()=>useFocus.getState().tick(),500);return()=>clearInterval(id)},[]);
  useEffect(()=>{void syncWindowPrefs(settings.window)},[settings.window]);
  useEffect(()=>{let un:(()=>void)|null=null;void listenShortcuts(action=>{if(action==="toggle-focus")useFocus.getState().toggle();else if(action==="toggle-mute"){const s=useSettings.getState();s.updateSection("audio",{muted:!s.audio.muted})}}).then(f=>{un=f});return()=>{un?.()}},[]);
  useEffect(()=>{const start=()=>{initAudio();window.removeEventListener("pointerdown",start)};window.addEventListener("pointerdown",start);return()=>window.removeEventListener("pointerdown",start)},[]);
  return <MotionConfig reducedMotion={reduced?"always":"user"}>
    <SvgFilters/><AmbientLayer systemReduced={systemReduced}/>
    <div className="h-full flex">
      <div className="w-[68px] shrink-0 p-2"><GlassSurface className="h-full" elevation={1} material="smoked"><GlassNavigation/></GlassSurface></div>
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar/>
        <main className="flex-1 min-h-0 p-4">
          <AnimatePresence mode="wait">
            <motion.div key={route} className="h-full" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={pageTransition(speed)}>
              <ErrorBoundary label="This view"><RouteView route={route}/></ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
    <Toasts/>
    <FluidModal open={shortcutsOpen} onClose={()=>setShortcuts(false)} title="Keyboard shortcuts" width={420}>
      <div className="flex flex-col gap-2 text-sm">
        {[["Space","Start / pause focus"],["M","Mute / unmute audio"],["1 – 7","Switch page"],["?","This dialog"],["Ctrl+Shift+F","Global: toggle focus"],["Ctrl+Shift+A","Global: show / hide Aether"],["Ctrl+Shift+M","Global: mute"]].map(([k,d])=><div key={k} className="flex justify-between gap-4"><kbd className="ae-chip font-mono">{k}</kbd><span className="text-titanium">{d}</span></div>)}
      </div>
    </FluidModal>
  </MotionConfig>}