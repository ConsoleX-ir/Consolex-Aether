import { type ReactNode, useEffect } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { motion, AnimatePresence } from "motion/react";
import { X } from "lucide-react";
import { GlassSurface } from "@/components/Glass";
import { useUi } from "@/state/ui";
import { jellySpring } from "@/lib/springs";
import { useSettings } from "@/state/settings";
export function FluidModal({open,onClose,title,children,width=480}:{open:boolean;onClose:()=>void;title:string;children:ReactNode;width?:number}){
  const push=useUi(s=>s.pushModal);const pop=useUi(s=>s.popModal);const jelly=useSettings(s=>s.appearance.jelly);
  useEffect(()=>{if(open){push();return()=>pop()}},[open,push,pop]);
  return <Dialog.Root open={open} onOpenChange={o=>{if(!o)onClose()}}>
    <AnimatePresence>{open&&<Dialog.Portal forceMount>
      <Dialog.Overlay asChild><motion.div className="ae-scrim" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}/></Dialog.Overlay>
      <Dialog.Content asChild forceMount>
        <motion.div className="fixed left-1/2 top-1/2 z-[70]" style={{width,maxWidth:"92vw"}} initial={{opacity:0,scale:.94,x:"-50%",y:"-46%"}} animate={{opacity:1,scale:1,x:"-50%",y:"-50%"}} exit={{opacity:0,scale:.96,x:"-50%",y:"-48%"}} transition={jellySpring(jelly)}>
          <GlassSurface elevation={3} className="p-5" material="frosted">
            <div className="flex items-center justify-between mb-4">
              <Dialog.Title className="text-base font-semibold text-soft">{title}</Dialog.Title>
              <Dialog.Close className="ae-btn ae-btn-ghost ae-btn-icon" aria-label="Close"><X size={16}/></Dialog.Close>
            </div>{children}
          </GlassSurface>
        </motion.div>
      </Dialog.Content>
    </Dialog.Portal>}</AnimatePresence>
  </Dialog.Root>}