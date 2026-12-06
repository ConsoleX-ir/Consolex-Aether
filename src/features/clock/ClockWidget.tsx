import { useNow } from "@/hooks/useNow";
import { useSettings } from "@/state/settings";
import { clockParts, fmtClockDate, pad2 } from "@/lib/time";
import { cn } from "@/lib/utils";
const FONTS:Record<string,string>={sans:"var(--ae-font-sans)",display:"var(--ae-font-display)",serif:"var(--ae-font-serif)",mono:"var(--ae-font-mono)"};
export function ClockWidget(){const now=useNow(1000);const c=useSettings(s=>s.clock);const p=clockParts(now,c.timezone);
  const h=c.hour12?(p.hours%12||12):p.hours;const time=`${c.hour12?h:pad2(h)}:${pad2(p.minutes)}${c.seconds?`:${pad2(p.seconds)}`:""}`;
  const date=fmtClockDate(now,c.dateStyle,c.timezone);const showWeekday=c.weekday&&c.dateStyle!=="full";
  const style={fontFamily:FONTS[c.font],fontWeight:c.weight,letterSpacing:`${c.tracking}em`};
  if(c.style==="analog"){const s=c.scale;const hr=(p.hours%12)*30+p.minutes*.5;const mn=p.minutes*6+p.seconds*.1;const sc=p.seconds*6;
    return <div className="flex flex-col items-center justify-center h-full gap-3 select-none">
      <svg width={150*s} height={150*s} viewBox="0 0 100 100" className={cn(c.glow&&"ae-clock-glow")} role="img" aria-label={`Time ${time}`}>
        <circle cx="50" cy="50" r="47" fill="rgba(10,13,17,.35)" stroke="rgba(255,255,255,.18)" strokeWidth="1"/>
        {Array.from({length:12},(_,i)=>{const a=i*30*Math.PI/180;return <line key={i} x1={50+41*Math.sin(a)} y1={50-41*Math.cos(a)} x2={50+45*Math.sin(a)} y2={50-45*Math.cos(a)} stroke="rgba(255,255,255,.5)" strokeWidth={i%3===0?1.6:.8}/>})}
        <line x1="50" y1="50" x2={50+24*Math.sin(hr*Math.PI/180)} y2={50-24*Math.cos(hr*Math.PI/180)} stroke="var(--ae-soft)" strokeWidth="2.6" strokeLinecap="round"/>
        <line x1="50" y1="50" x2={50+34*Math.sin(mn*Math.PI/180)} y2={50-34*Math.cos(mn*Math.PI/180)} stroke="var(--ae-silver)" strokeWidth="1.8" strokeLinecap="round"/>
        {c.seconds&&<line x1="50" y1="54" x2={50+38*Math.sin(sc*Math.PI/180)} y2={50-38*Math.cos(sc*Math.PI/180)} stroke="var(--ae-accent)" strokeWidth=".9" strokeLinecap="round"/>}
        <circle cx="50" cy="50" r="2" fill="var(--ae-accent)"/>
      </svg>
      {(date||showWeekday)&&<div className="text-sm text-titanium" style={{fontFamily:FONTS[c.font]}}>{showWeekday?`${p.weekday}${date?" · "+date:""}`:date}</div>}
    </div>}
  return <div className="flex flex-col items-center justify-center h-full select-none">
    <div className={cn("ae-tabular leading-none text-soft",c.glow&&"ae-clock-glow")} style={{...style,fontSize:`${Math.round(72*c.scale)}px`}}>{time}{c.hour12&&<span className="text-titanium" style={{fontSize:".32em",marginLeft:".25em"}}>{p.hours>=12?"PM":"AM"}</span>}</div>
    {(date||showWeekday)&&<div className="mt-3 text-titanium" style={{fontFamily:FONTS[c.font],fontSize:`${Math.round(15*c.scale)}px`,letterSpacing:".04em"}}>{showWeekday?`${p.weekday}${date?" · "+date:""}`:date}</div>}
  </div>}