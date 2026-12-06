import { motion, AnimatePresence } from "motion/react";
import { CheckCircle2, Info, AlertTriangle, X } from "lucide-react";
import { useUi } from "@/state/ui";
import { GlassSurface } from "@/components/Glass";
import { GENTLE } from "@/lib/springs";
export function Toasts(){const toasts=useUi(s=>s.toasts);const dismiss=useUi(s=>s.dismissToast);
  return <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[80] flex flex-col gap-2 items-center pointer-events-none">
    <AnimatePresence>{toasts.map(t=>{const Icon=t.tone==="success"?CheckCircle2:t.tone==="error"?AlertTriangle:Info;const color=t.tone==="success"?"text-success":t.tone==="error"?"text-danger":"text-accent";
      return <motion.div key={t.id} layout initial={{opacity:0,y:16,scale:.95}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:8,scale:.95}} transition={GENTLE} className="pointer-events-auto">
        <GlassSurface elevation={2} className="px-4 py-2.5 flex items-center gap-3" material="smoked">
          <Icon size={16} className={color}/><div><div className="text-sm text-soft">{t.title}</div>{t.body&&<div className="text-xs text-titanium">{t.body}</div>}</div>
          <button className="text-titanium hover:text-soft ml-1" onClick={()=>dismiss(t.id)} aria-label="Dismiss"><X size={14}/></button>
        </GlassSurface></motion.div>})}</AnimatePresence>
  </div>}