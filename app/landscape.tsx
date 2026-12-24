import { useId } from "react";
import { sample, clamp } from "./colour";
import type { compose } from "./light";

type Scene = ReturnType<typeof compose>;

// The two halves share their terrain and horizon. Light, cloud and reflections change.
export function Landscape({scene}:{scene:Scene}) {
  const id=useId().replace(/:/g,"");
  const ref=(key:string)=>"url(#"+id+key+")";
  const [shadow,low,mid,high,glow]=scene.tones;
  const daylight=clamp((scene.height+10)/30);
  const haze=scene.cloud;
  const night=scene.height < -6;
  const mix=(a:string,b:string,t:number)=>sample(a,b,"oklab",t);
  const zenith=mix(shadow,mid,daylight*.8);
  const horizon=mix(high,glow,.28+daylight*.46);
  const sky=mix(low,high,.15+daylight*.55);
  const orbY=night ? 92 : clamp(190-scene.height*2.4,58,215);
  const pine=mix(shadow,"#000000",.42);
  return <svg className="terrain" viewBox="0 0 1100 340" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id={id+"sky"} x2="0%" y2="100%">
        <stop stopColor={zenith}/><stop offset=".5" stopColor={sky}/><stop offset="1" stopColor={horizon}/>
      </linearGradient>
      <linearGradient id={id+"lake"} x2="0%" y2="100%">
        <stop stopColor={horizon}/><stop offset=".32" stopColor={mix(high,mid,.42)}/><stop offset="1" stopColor={low}/>
      </linearGradient>
      <radialGradient id={id+"halo"}>
        <stop stopColor={glow}/><stop offset="1" stopColor={glow} stopOpacity="0"/>
      </radialGradient>
      <linearGradient id={id+"hills"} x2="0%" y2="100%">
        <stop stopColor={mid}/><stop offset="1" stopColor={mix(high,low,.4)}/>
      </linearGradient>
    </defs>
    <rect width="1100" height="221" fill={ref("sky")}/>
    {night && Array.from({length:70},(_,i)=><circle key={i} cx={(i*117.73)%1100} cy={(i*i*29.12)%145} r={i%4===0?1.3:.7} fill={glow} opacity={.9-haze*.7}/>)}
    <ellipse cx={night?360:730} cy={orbY} rx="330" ry="190" fill={ref("halo")} opacity={night ? .32 : .87}/>
    <circle className="sky-disc" cx={night?360:730} cy={orbY} r={night?19:31} fill={mix(glow,"#FFFFFF",.72)} opacity={1-haze*.68}/>
    <g className="sky-haze" fill={glow} opacity={haze*.44}>
      <path d="M-100 65 Q150 32 330 71T800 52T1200 72V78H-100Z"/>
      <path d="M-100 123 Q220 89 445 120T880 101T1200 117V129H-100Z"/>
    </g>
    <path d="M0 92L130 150 236 107 315 144 350 135 459 165 562 136 685 168 819 115 880 126 980 78 1100 107V229H0Z" fill={ref("hills")} opacity=".69"/>
    <path d="M0 110L145 161 255 134 340 157 452 190 540 169 620 187 756 142 830 158 935 112 1100 151V222H0Z" fill={mix(low,mid,.52)} opacity=".78"/>
    <path d="M0 140Q90 113 248 173T554 212Q768 195 838 168T1100 137V226H0Z" fill={mix(shadow,mid,.38)}/>
    <rect y="220" width="1100" height="120" fill={ref("lake")}/>
    <g className="lake-glints" fill={glow}>
      {Array.from({length:42},(_,i)=>{
        const width=10+(i*43%91)*(1+i/40);
        return <rect key={i} x={(night?360:730)-width/2+Math.sin(i*13)*38} y={221+i*2.85} width={width} height={1+i%3*.42} rx="1" opacity={.75-i*.013}/>;
      })}
    </g>
    <path d="M0 159Q84 155 177 193T400 230L0 239ZM1100 145Q965 158 883 199L749 228 1100 241Z" fill={shadow}/>
    <path d="M0 243Q192 274 352 340H0ZM1100 248Q1014 263 912 286T706 340H1100Z" fill={pine}/>
    <g fill={pine}>
      {Array.from({length:104},(_,i)=>{
        const x=(i*37%349), y=259+x*.29, h=(22+(i*i*43%73))*(1-x/600);
        const width=.12+.08*Math.sin(i)**2;
        return <path key={i} transform={"translate("+(i%2 ? x : 1100-x)+" "+y+") scale("+width*h+" "+h+")"}
          d="M-.1 .1V-.1H-1L-.5-.34H-.84L-.37-.54H-.61L-.2-.76H-.37L0-1L.37-.76H.2L.61-.54H.37L.84-.34H.5L1-.1H.1V.1Z"/>;
      })}
    </g>
  </svg>;
}
