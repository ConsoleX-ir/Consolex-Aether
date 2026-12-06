import { useEffect } from "react";
import { useUi } from "@/state/ui";
import { useFocus } from "@/state/focus";
import { useSettings } from "@/state/settings";
import type { Route } from "@/contracts/types";
const ROUTES:Route[]=["sanctuary","focus","tasks","notes","soundscape","stats","studio"];
function isTyping():boolean{const el=document.activeElement;return!!el&&(el.tagName==="INPUT"||el.tagName==="TEXTAREA"||(el as HTMLElement).isContentEditable)}
export function useHotkeys(){const setRoute=useUi(s=>s.setRoute);const setShortcuts=useUi(s=>s.setShortcutsOpen);
  useEffect(()=>{const onKey=(e:KeyboardEvent)=>{if(isTyping())return;if(useUi.getState().modalCount>0)return;
    if(e.code==="Space"){e.preventDefault();useFocus.getState().toggle();return}
    if(e.key==="m"||e.key==="M"){const s=useSettings.getState();s.updateSection("audio",{muted:!s.audio.muted});return}
    if(e.key==="?"){setShortcuts(true);return}
    const n=parseInt(e.key,10);if(n>=1&&n<=7){setRoute(ROUTES[n-1])}};
    window.addEventListener("keydown",onKey);return()=>window.removeEventListener("keydown",onKey)},[setRoute,setShortcuts])}