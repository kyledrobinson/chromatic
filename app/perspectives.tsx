"use client";

import { useId, useMemo, useState } from "react";
import { cities, nearbyCity, type Place } from "./cities";
import { Waterfront } from "./waterfront";
import { Landscape } from "./landscape";
import { toLab } from "./colour";
import { compose, QUARTER, STEPS, weatherAt, type Weather } from "./light";
import { attribution, licenceUrl, publication, type Observation } from "./observation";
import { CameraCredit, Location, useHistory, type useShimmer } from "./shimmer";

type Light = ReturnType<typeof useShimmer>;
type Props = {light:Light; copy:(value:string,description?:string)=>void};
type Origin = {observations?:Observation[]; place?:Place; samples?:Map<number,Weather>; zone?:string; pending:boolean};
const views = ["Then & Now", "Here & There", "Through the Day"] as const;

function moment(origin:Origin, at:number, pigment:string) {
  const {place,zone,samples,pending}=origin;
  const date=new Date(at);
  const weather=weatherAt(samples,at);
  const scene=compose(date,pigment,place,weather,origin.observations);
  const day=date.toLocaleDateString("en-GB",{timeZone:zone,day:"numeric",month:"short"});
  const clock=date.toLocaleTimeString("en-GB",{timeZone:zone,hour:"2-digit",minute:"2-digit"});
  const city=nearbyCity(place);
  const name=city?.name ?? place?.name ?? "Local time";
  const model=weather ? scene.label+" · "+Math.round(weather.temperature_2m)+"°C"
    : pending ? "Loading weather…" : place ? "Sunlight only" : "Clock only";
  const conditions=scene.observation ? (weather ? model+" · " : "")+"Camera "+publication(scene.observation) : model;
  return {scene,name,day,clock,at,weather,conditions,city};
}
type Frame = ReturnType<typeof moment>;

function escapeXml(value:string) {
  return value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
}

// A vector proof keeps the colours and labels editable and never includes coordinates.
function download(view:string, frames:Frame[], slot:number) {
  const rows=frames.map(({name,day,clock,conditions,scene,at},row)=>{
    const label=[name,day,clock,conditions].join(" · ");
    return `<g transform="translate(40 ${100+row*170})">
      <title>${new Date(at).toISOString()}</title>
      <text y="20" font-size="20">${escapeXml(label)}</text>
      ${scene.tones.map((hex,i)=>`<g transform="translate(${i*160} 36)">
        <rect width="152" height="80" rx="8" fill="${hex}"/>
        <text y="108" font-family="monospace" font-weight="${i===slot?700:400}">${hex}</text>
      </g>`).join("")}
    </g>`;
  });
  const observed=frames.some(f=>f.scene.observation);
  const height=rows.length*170+168+(observed?26:0);
  const credit=frames.some(f=>f.weather) ? " · Weather adapted from Open-Meteo (CC BY 4.0) · https://open-meteo.com/" : "";
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="872" height="${height}" viewBox="0 0 872 ${height}" font-family="sans-serif" font-size="18" fill="#121725">
    <rect width="100%" height="100%" fill="white"/>
    <text x="40" y="60" font-size="32" font-weight="600">Chromatic · ${escapeXml(view)}</text>
    ${rows.join("")}
    ${observed ? `<a href="${licenceUrl}"><text x="40" y="${height-66}" font-size="15">Camera 9207 · ${attribution}</text></a>` : ""}
    <text x="40" y="${height-40}" font-size="15">Shimmer · sRGB${credit}</text>
  </svg>`;
  const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml;charset=utf-8"}));
  const anchor=document.createElement("a");
  anchor.href=url;
  anchor.download="chromatic-"+view.toLowerCase().replace(/[^a-z]+/g,"-")+"-"+new Date(frames[0].at).toISOString().slice(0,10)+".svg";
  anchor.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),30000);
}

function story(left:Frame,right:Frame,places:boolean) {
  const a=left.scene,b=right.scene;
  const difference=right.scene.cloud-left.scene.cloud;
  if (places && left.city && right.city) {
    const lightAt=({city,scene,clock}:Frame)=>{
      const phase=scene.height < -9 ? "night" : scene.height < -3 ? "blue hour"
        : scene.height < 8 ? (scene.hours<12 ? "first light" : "last light")
        : scene.hours<12 ? "morning" : "afternoon";
      return city?.view+" at "+clock+" ("+phase+")";
    };
    const line=lightAt(left)+" and "+lightAt(right)+".";
    if (left.weather && right.weather) {
      const wind=right.weather.wind_speed_10m-left.weather.wind_speed_10m;
      if (Math.abs(wind)>8) return line+" Stronger wind breaks up the reflections in "+(wind>0 ? right.name : left.name)+".";
      if (Math.abs(difference)>.25) return line+" More cloud softens the skyline in "+(difference>0 ? right.name : left.name)+".";
    }
    return line+(left.day!==right.day ? " The same moment falls on different dates." : "");
  }
  if(a.tones.join()===b.tones.join()){
    return places ? "Two places, one shade of light. The colours meet across the distance."
      : left.weather && right.weather ? "A day turns over. For this moment, the same colours return."
      : "The light holds steady across these two moments. Try another hour or add local weather.";
  }
  if(places && left.name!=="Local time" && left.name!=="Near you") {
    if(a.height < -6 && b.height > 5) return left.name+" is deep in ink. In "+right.name+", daylight scatters across the glass.";
    if(b.height < -6 && a.height > 5) return "In "+left.name+", the windows hold the sky. In "+right.name+", they hold the light from inside.";
  }
  if(a.height < -6 && b.height > 5) return places
    ? "While one sky settles into ink, the other catches daylight in the glass."
    : "The windows that glowed in the dark are mirrors again. Daylight has found its way back in.";
  if(a.height > 5 && b.height < -6) return places
    ? "Daylight fills one window. In the other, the room looks back at you."
    : "The last colour slips off the rooftops. A few lit windows hold it a little longer.";
  if(left.weather && right.weather && Math.abs(difference)>.2) {
    if(places) return (difference>0 ? right.name : left.name)+" has more cloud. Notice how silver gathers in the brightest swatches.";
    return difference>0 ? "Cloud has drawn a veil across the light. The bright edges have softened since then."
      : "The clouds have thinned. More of the sky comes through in the brightest colours.";
  }
  return places ? "One instant, two windows. Look at the palest edge of each palette to see where the light falls."
    : "The light shifts by small degrees. Follow the middle swatch from one moment to the next.";
}

function Palette({frame,caption,copy}:{frame:Frame;caption:string;copy:Props["copy"]}) {
  return <div className="study-palette">
    {frame.scene.tones.map((hex,i)=><button key={i} title={"Copy "+hex} aria-label={"Copy "+caption+" colour "+hex}
      onClick={()=>copy(hex)}><i style={{backgroundColor:hex}}/>{hex}</button>)}
  </div>;
}

function Study({frame,caption,light,copy}:{frame:Frame;caption:string} & Props) {
  const {name,day,clock,conditions,city,weather}=frame;
  return <article className="study" aria-label={caption+": "+name}>
    <div className="study-top">
      <div><h3>{name}</h3><p>{city?.view ?? "Illustrated landscape"}</p></div>
      <div><strong>{clock}</strong><p>{day}</p></div>
    </div>
    <div className={"study-art"+(light.paused?" still":"")}>
      <Viewport frame={frame}/>
    </div>
    <div className="study-weather">
      <strong>{conditions}</strong>
      {weather && <span>{weather.cloud_cover}% cloud · {Math.round(weather.wind_speed_10m)} km/h wind</span>}
    </div>
    <Palette frame={frame} caption={caption} copy={copy}/>
  </article>;
}

function Viewport({frame}:{frame:Frame}) {
  return frame.city ? <Waterfront city={frame.city} clock={frame.clock} scene={frame.scene} weather={frame.weather}/> : <Landscape scene={frame.scene}/>;
}

function Reveal({left,right,copy,paused}:{left:Frame;right:Frame;copy:Props["copy"];paused:boolean}) {
  const [split,setSplit]=useState(50);
  return <>
    <div className={"reveal"+(paused?" still":"")} style={{"--split":split+"%"} as React.CSSProperties}>
      <Viewport frame={right}/>
      <div className="past-layer"><Viewport frame={left}/></div>
      <span className="reveal-tag">Then</span><span className="reveal-tag today">Now</span>
      <div className="reveal-handle" aria-hidden="true"><span/></div>
      <input type="range" min={0} max={100} value={split} onChange={e=>setSplit(e.target.valueAsNumber)}
        aria-label={left.city ? "Reveal earlier "+left.city.name+" skyline · "+left.city.view : "Reveal earlier landscape"} aria-valuetext={split+"% then, "+(100-split)+"% now"}/>
    </div>
    <div className="reveal-key">
      {[left,right].map((frame,i)=><div key={i}>
        <div className="frame-caption">
          <strong>{i ? "Now" : "Then"}</strong>
          <span className="frame-date">{frame.day} · {frame.clock}</span>
          <span>{frame.conditions}</span>
        </div>
        <Palette frame={frame} caption={i?"Now":"Then"} copy={copy}/>
      </div>)}
    </div>
  </>;
}

function Hours({position,seek}:{position:number;seek:(index:number)=>void}) {
  return <div className="study-hours">
    {[24,18,12,6,0].map(h=>{
      const index=STEPS-h*4;
      return <button key={h} style={{left:index/STEPS*100+"%"}} aria-pressed={position===index}
        onClick={()=>seek(index)}>{h ? h+"h ago" : "Now"}</button>;
    })}
  </div>;
}

function Playhead({position,seek,label,readout}:{position:number;seek:(index:number)=>void;label:string;readout:string}) {
  return <>
    <span className="time-needle" aria-hidden="true" style={{left:position/STEPS*100+"%"}}/>
    <input type="range" min={0} max={STEPS} value={position}
      aria-label={label} aria-valuetext={readout} onChange={e=>seek(e.target.valueAsNumber)}/>
  </>;
}

function distance(a:string,b:string) {
  const x=toLab(a),y=toLab(b);
  return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]);
}

function DayChart({light,copy,slot,pick,tones,frame}:Props & {
  slot:number;pick:(i:number)=>void;tones:string[][];frame:Frame;
}) {
  const {step,seek,clock,now}=light;
  const colours=tones.map(row=>row[slot]);
  const levels=colours.map(hex=>toLab(hex)[0]);
  const changes=colours.map((hex,i)=>i ? distance(hex,colours[i-1]) : 0);
  const largest=changes.indexOf(Math.max(...changes));
  const dark=levels.indexOf(Math.min(...levels)),bright=levels.indexOf(Math.max(...levels));
  const hex=frame.scene.tones[slot];
  const id=useId().replace(/:/g,"");
  const y=(i:number)=>100-levels[i]*100;
  const path=levels.map((_,i)=>(i?"L":"M")+i+" "+y(i)).join(" ");
  return <div className="day-chart">
    <div className="trace-head">
      <div><h3>{frame.scene.title.join(" ")}</h3><p>{frame.day} · {frame.clock} · {frame.conditions}</p></div>
      <div className="trace-colours" role="group" aria-label="Swatch to follow">
        {frame.scene.tones.map((colour,i)=><button key={i} aria-pressed={slot===i}
          aria-label={"Trace swatch "+(i+1)+", "+colour} onClick={()=>pick(i)} style={{backgroundColor:colour}}/>)}
      </div>
      <button className="trace-hex" aria-label={"Copy "+hex} onClick={()=>copy(hex)}>{hex}<small>Lightness {Math.round(toLab(hex)[0]*100)}%</small></button>
    </div>
    <div className="plot-area">
      <div className="plot-track">
        <svg viewBox={"0 0 "+STEPS+" 100"} preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id={id}>
            {colours.map((colour,i)=><stop key={i} offset={i/STEPS} stopColor={colour}/>)}
          </linearGradient></defs>
          <path fill={"url(#"+id+")"} d={path+" L"+STEPS+" 100 H0Z"}/>
          <path d={path} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>
        </svg>
        <span className="plot-point" style={{background:hex,top:y(step)+"%",left:step/STEPS*100+"%"}}/>
        <Playhead position={step} seek={seek} label="Trace local time" readout={frame.day+" "+frame.clock+" · "+hex}/>
      </div>
      <Hours position={step} seek={seek}/>
    </div>
    <div className="day-moments">
      {[dark,largest,bright].map((index,i)=><button key={i} onClick={()=>seek(index)}>
        <i style={{backgroundColor:colours[index]}}/>
        <span>{["Darkest","Biggest shift","Lightest"][i]}</span><strong>{clock(now-(STEPS-index)*QUARTER)}</strong>
      </button>)}
    </div>
    <p>{frame.scene.story}</p>
  </div>;
}

// The timeline and both cities use the same UTC instant, including across date changes.
export function Perspectives({light,copy}:Props) {
  const [view,setView]=useState<typeof views[number]>(views[0]);
  const [city,choose]=useState("Tokyo");
  const [swatch,pick]=useState<number>();
  const there=view===views[1], dayView=view===views[2];
  const {place,now,time,step,change,pigment,samples}=light;
  const here=nearbyCity(place);
  const choices=cities.filter(item=>item!==here);
  const other=choices.find(item=>item.name===city) ?? choices[0];
  const remote=useHistory(there ? other : undefined,now);
  const slot=swatch ?? light.slot ?? 2;
  const minute=light.observations?.length ? now : Math.floor(now/60000)*60000;
  const tones=useMemo(()=>{
    if(!minute) return [];
    return Array.from({length:STEPS+1},(_,index)=>{
      const at=minute-(STEPS-index)*QUARTER;
      return compose(new Date(at),pigment,place,weatherAt(samples,at),light.observations).tones;
    });
  },[minute,place,pigment,samples,light.observations]);
  const heading=<div className="perspective-heading">
    <h2>Perspectives</h2>
    <div className="context-tabs" role="group" aria-label="Perspective">
      {views.map(label=><button key={label} aria-pressed={view===label} className={view===label?"active":""}
        onClick={()=>setView(label)}>{label}</button>)}
    </div>
  </div>;
  if(!now) return <section id="perspectives" className="section perspectives">{heading}</section>;
  const then=!there && !dayView;
  // Before any timeline interaction, start with a useful comparison. Every explicit
  // choice, including Now, uses Shimmer's timestamp in all three views.
  const initial=then && !light.hasSought;
  const position=initial ? STEPS/2 : step;
  const at=initial ? now-(STEPS-position)*QUARTER : time;
  const left=moment(light,at,pigment);
  const right=there ? moment({...remote,place:other},at,pigment) : moment(light,now,pigment);
  const busy=light.pending || remote.pending || (here?.name==="Toronto" && !light.observations)
    || (there && other.name==="Toronto" && !remote.observations);
  const insight=then && position===STEPS ? "Both sides show the present. Choose an earlier time to see the light change." : story(left,right,there);
  const ago=Math.floor(now/60000)-Math.floor(at/60000);
  const elapsed=[Math.floor(ago/60) ? Math.floor(ago/60)+"h" : "",ago%60 ? ago%60+"m" : ""].filter(Boolean).join(" ");
  const label=elapsed ? elapsed+" ago" : "Now";
  const selected=left.day+" · "+left.clock;
  const mostChanged=left.scene.tones.map((hex,i)=>distance(hex,right.scene.tones[i]));
  const index=mostChanged.indexOf(Math.max(...mostChanged));
  function save(){
    const frames=dayView ? Array.from({length:25},(_,i)=>moment(light,now-(24-i)*3600000,pigment)) : [left,right];
    if(dayView) {
      const matching=frames.findIndex(frame=>Math.abs(frame.at-at)<60000);
      if(matching>=0) frames[matching]=left;
      else frames.push(left);
      frames.sort((a,b)=>a.at-b.at);
    }
    download(view,frames,slot);
  }
  const description=dayView ? "Pick a swatch. The curve tracks its lightness over 24 hours."
    : there ? !place ? "Choose a location to compare two skylines." : "One moment, two local times. Scrub to compare the light."
    : left.city ? left.city.name+" · "+left.city.view+". Scrub to change the left side. Drag the divider to compare."
    : "Drag the divider to compare. Scrub the timeline to change the left side.";
  return <section className={"section perspectives"+(dayView?" tracing":"")} id="perspectives" aria-label="Perspectives">
    {heading}
    <div className="perspective-tools">
      <p>{description}{!dayView && !place && <> <button className="preview-toronto" onClick={()=>change(cities[0])}>Try Toronto</button></>}</p>
      <div className="perspective-options">
        <Location place={place} change={change}/>
        {there && <label className="other-city">
          <select aria-label="Compare with city" value={other.name} onChange={e=>choose(e.target.value)}>
            {choices.map(item=><option key={item.name}>{item.name}</option>)}
          </select>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
        </label>}
        {!dayView && <button className="study-motion" onClick={()=>light.pause(!light.paused)}
          aria-label={light.paused ? "Play comparison animation" : "Pause comparison animation"}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d={light.paused?"M3 1 15 8 3 15Z":"M3 2h3.5v12H3zM10 2h3.5v12H10z"}/>
          </svg>
        </button>}
      </div>
    </div>
    {then && <Reveal left={left} right={right} copy={copy} paused={light.paused}/>}
    {there && <div className="study-grid">
      <Study light={light} copy={copy} frame={left} caption="Here"/>
      <Study light={light} copy={copy} frame={right} caption="There"/>
    </div>}
    {dayView ? <DayChart light={light} copy={copy} frame={left} slot={slot} pick={pick} tones={tones}/>
      : <div className="study-range">
        <div className="study-range-label">
          <span>{then ? "Then" : left.name} · {selected}</span>
          <strong>{label}</strong>
          {there && <span>{right.name} · {right.day} · {right.clock}</span>}
        </div>
        <div className="time-axis">
          <div className="study-track">
            <div className="time-ribbon" aria-hidden="true">
              {tones.map((row,i)=><i key={i} style={{background:row[slot]}}/>)}
            </div>
            <Playhead position={position} seek={light.seek} label={there?"Compare at time":"Choose earlier time"}
              readout={selected+" · "+label+" · "+left.conditions}/>
          </div>
          <Hours position={position} seek={light.seek}/>
        </div>
      </div>}
    <div className="study-footer">
      <div>
        {!dayView && <p>{busy ? "Reading the light…" : insight}</p>}
        {then && !busy && mostChanged[index]>.005 && <p className="shift-note">
          Biggest change <i style={{background:left.scene.tones[index]}}/>{left.scene.tones[index]} to <i style={{background:right.scene.tones[index]}}/>{right.scene.tones[index]}
        </p>}
        <p className="study-credit">
          {dayView ? "Hourly palettes plus the selected moment." : "Select a swatch to copy its hex code."}
          {!dayView && (left.city || right.city) && " Illustrated views, not camera feeds."}
          {(samples?.size || remote.samples?.size) ? <> Weather by <a href="https://open-meteo.com/">Open-Meteo</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</> : null}
          {(here?.name==="Toronto" || (there && other.name==="Toronto")) && <> <CameraCredit/></>}
          {there && !remote.pending && !right.weather && <button onClick={remote.refresh}>Retry city weather</button>}
          {place && !light.pending && (!left.weather || (then && !right.weather)) && <button onClick={light.refresh}>Retry local weather</button>}
        </p>
      </div>
      <button className="save-study" onClick={save} disabled={busy}>Download palettes <span>SVG</span></button>
    </div>
  </section>;
}
