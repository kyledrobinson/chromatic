import { memo, useId } from "react";
import { clamp } from "./colour";
import type { Weather, compose } from "./light";
import type { City } from "./cities";
import { block, series, mix } from "./city-art";
import { skylines } from "./skylines";

type Props={scene:ReturnType<typeof compose>;weather?:Weather;city:City;clock:string};

const nightSky=series(120,i=>block((i*137.3)%1100,(i*i*31.71)%124,i%3===0?1.4:.8,1));
const ripples=series(400,i=>block(i*67%1099,225+(i*37%115),4+i*i%39,.6+i%2*.5));
const bands=series(62,i=>block(0,225+i*1.87,1100,.4+(i%7)*.19));
const rain=series(430,i=>`M${i*153%1450-175} ${i*79%340}v9`);
const snow=series(315,i=>block(i*153%1100,i*79%340,1+i%3,1+i%3));

export const Waterfront=memo(function Waterfront({scene,weather,city,clock}:Props) {
  const id=useId().replace(/:/g,"");
  const ref=(key:string)=>"url(#"+id+key+")";
  const [shade,low,mid,high,glow]=scene.tones;
  const {height,azimuth,cloud,speed}=scene;
  const dark=clamp((4-height)/12), day=clamp((height+5)/29);
  const fog=!!weather && scene.label==="Fog";
  const snowy=!!weather && scene.label==="Snow";
  const wet=!!weather && ["Thunderstorms","Drizzle","Rain"].includes(scene.label);
  const mist=fog ? .82 : weather?.visibility==null ? 0 : .52*clamp(1-weather.visibility/8000);
  const haze=clamp(cloud*.65+mist);
  const rim=mix(high,glow,.35+day*.42);
  const horizon=mix(rim,mid,dark*.74);
  const nightfall=dark*clamp(-height/46);
  const deep=mix(shade,"#020620",.38);
  const edge=mix(deep,low,.26+day*.14);
  const glass=mix(low,mid,.24+day*.3);
  const lights=mix(glow,"#ffbf6a",.66);
  const beacon=mix(mid,"#ff4367",.78);
  // Light behind the viewpoint still colours the sky, but doesn't reflect
  // as a bright streak on the water in front of the viewer.
  const relative=(azimuth-city.bearing)*Math.PI/180;
  const sunX=550+Math.sin(relative)*575;
  const sunY=209-clamp(height/60)*195;
  const shine=clamp(height/5)*(1-haze)*clamp(Math.cos(relative)*2);
  const dusk=clamp(1-Math.abs(height)/18);
  const mirror=(1-mist)*(1-cloud*.2);
  const Skyline=skylines[city.name];
  const wind=weather ? clamp(weather.wind_speed_10m/48) : .2;
  const across=weather?.wind_direction_10m==null ? 0 :
    -Math.sin((weather.wind_direction_10m-city.bearing)*Math.PI/180)*wind;
  const intensity=clamp((weather?.precipitation ?? 0)*2);
  return <svg className="terrain skyline" data-city={city.name} viewBox="0 0 1100 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true"
    style={{"--drift-x":(across*86)+"px","--rain-x":(across*24)+"px","--drift":(32/speed)+"s","--wave":(5/speed)+"s"} as React.CSSProperties}>
    <defs>
      <linearGradient id={id+"sky"} x2="0%" y2="100%">
        <stop stopColor={mix(deep,mid,day*.82+.16*(1-nightfall))}/>
        <stop offset=".54" stopColor={mix(mix(low,high,.28+day*.36-nightfall*.22),mid,.22)}/>
        <stop offset="1" stopColor={horizon}/>
      </linearGradient>
      <radialGradient id={id+"aura"}>
        <stop stopColor={glow}/><stop offset="1" stopColor={high} stopOpacity="0"/>
      </radialGradient>
      <linearGradient id={id+"water"} x2="0%" y2="100%">
        <stop stopColor={mix(horizon,glass,.26)}/><stop offset=".48" stopColor={mix(glass,mid,.48)}/>
        <stop offset="1" stopColor={mix(deep,glass,.32+day*.44)}/>
      </linearGradient>
      <linearGradient id={id+"mist"} x2="0%" y2="100%">
        <stop stopColor={horizon} stopOpacity="0"/><stop offset="1" stopColor={horizon}/>
      </linearGradient>
      <clipPath id={id+"bands"}><path d={bands}/></clipPath>
      <g id={id+"city"}>
        <Skyline {...{shade,low,mid,high,glow,deep,edge,glass,lights,beacon,horizon,dark,clock}}/>
      </g>
    </defs>
    <rect width="1100" height="225" fill={ref("sky")}/>
    <path fill={glow} d={nightSky} opacity={dark*(1-cloud)*.78}/>
    <ellipse cx={sunX} cy={sunY} rx="360" ry="190" fill={ref("aura")} opacity={shine*.76+dusk*.18}/>
    <g className="sky-haze" opacity={cloud*.84}>
      <path fill={mix(mid,shade,.45)} d="M-110 35Q-10 9 72 39Q154 15 345 56T675 36Q855 1 930 30T1200 39V70Q934 46 815 68T448 76T-110 66Z"/>
      <path fill={high} opacity=".55" d="M-110 88Q124 48 320 96T693 91Q810 67 924 87T1200 86V110Q910 93 806 110T310 113T-110 118Z"/>
      <path fill={glow} opacity=".58" d="M-110 126Q19 102 198 128T516 131Q410 155 207 137T-110 141ZM765 70Q854 44 1190 83Z"/>
    </g>
    <use href={"#"+id+"city"}/>
    <rect width="1100" height="225" fill={ref("mist")} opacity={Math.max(mist,.08+cloud*.23)}/>
    <rect y="224" width="1100" height="116" fill={ref("water")}/>
    <use href={"#"+id+"city"} transform="translate(0 351) scale(1 -.56)" opacity={mirror*(.46-wind*.26)}/>
    <g clipPath={ref("bands")} opacity={mirror}>
      <use href={"#"+id+"city"} transform={`translate(${1+wind*7} 346) scale(1 -.54)`} opacity=".68"/>
      <path d={series(37,i=>block(i*31,225,2+i%5,8+(i*37)%77))} fill={lights} opacity={dark*.55}/>
      {city.name==="Toronto" && <path d="M413 225L410 310H423L419 225Z" fill={beacon} opacity={dark*.8}/>}
    </g>
    {mist>0 && <rect y="224" width="1100" height="90" transform="translate(0 538) scale(1 -1)" fill={ref("mist")} opacity={mist*.85}/>}
    <g className="lake-glints">
      <path d={ripples} fill={high} opacity={.1+wind*.21+dark*.06}/>
      <path d={series(43,i=>block(sunX+Math.sin(i*21)*i-(i%7)*7,225+i*2.67,8+i*47%70,1.5))} fill={glow} opacity={shine*.86}/>
    </g>
    {city.name==="Toronto" && <path fill={deep} d="M0 274L38 271L89 279L147 294L185 311L240 318L345 340H0ZM1100 284L1034 293L1002 307L952 314L920 330L844 340H1100Z"/>}
    {wet && <g transform={`translate(${across*-136} 0) skewX(${Math.atan(across*.8)*180/Math.PI})`}><path className="lake-rain" d={rain} stroke={glow} opacity={.22+intensity*.48}/></g>}
    {snowy && <path className="lake-snow" d={snow} fill="white" opacity=".78"/>}
  </svg>;
});
