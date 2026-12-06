import type { Transition } from "motion/react";
export function jellySpring(j:number):Transition{const k=Math.min(1,Math.max(0,j));return{type:"spring",stiffness:300+k*260,damping:30-k*13,mass:.85}}
export const GENTLE:Transition={type:"spring",stiffness:170,damping:26,mass:.9};
export const SNAPPY:Transition={type:"spring",stiffness:430,damping:34};
export const GLIDE:Transition={duration:.38,ease:[.22,1,.36,1]};
export function dur(ms:number,speed:number):number{return(ms/1000)*(1/Math.max(.25,speed))}
export function pageTransition(speed:number):Transition{return{duration:dur(260,speed),ease:[.22,1,.36,1]}}
export function squish(j:number){const k=Math.min(1,Math.max(0,j));return{scaleX:1+.045*k,scaleY:1-.05*k,transition:{duration:.09}}}