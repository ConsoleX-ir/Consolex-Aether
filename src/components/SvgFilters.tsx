import { useSettings } from "@/state/settings";
export function SvgFilters(){const refraction=useSettings(s=>s.appearance.refraction);const scale=refraction*.05;
  return <svg width="0" height="0" style={{position:"absolute"}} aria-hidden focusable="false">
    <defs>
      <filter id="ae-refract" x="0" y="0" width="1" height="1" primitiveUnits="objectBoundingBox" colorInterpolationFilters="sRGB">
        <feImage href={`${import.meta.env.BASE_URL}refraction-map.png`} x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map"/>
        <feDisplacementMap in="SourceGraphic" in2="map" scale={scale} xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <filter id="ae-goo"><feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur"/><feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" result="goo"/><feComposite in="SourceGraphic" in2="goo" operator="atop"/></filter>
    </defs></svg>}