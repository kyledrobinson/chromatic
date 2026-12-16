"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { compose, QUARTER, STEPS, readHistory, weatherAt, weatherURL, type Weather, type Point } from "./light";
import { DEFAULT_SEED } from "./colour";
import { finishes, mountArt } from "./reflection";

type Place = {name:string; zone?:string} & Point;
const cities: Place[] = [
  {name:"Toronto",lat:43.7,lon:-79.4,zone:"America/Toronto"},
  {name:"Vancouver",lat:49.3,lon:-123.1,zone:"America/Vancouver"},
  {name:"Montréal",lat:45.5,lon:-73.6,zone:"America/Toronto"},
  {name:"London",lat:51.5,lon:-.1,zone:"Europe/London"},
  {name:"Lagos",lat:6.5,lon:3.4,zone:"Africa/Lagos"},
  {name:"Tokyo",lat:35.7,lon:139.7,zone:"Asia/Tokyo"},
  {name:"Mumbai",lat:19.1,lon:72.9,zone:"Asia/Kolkata"},
  {name:"Sydney",lat:-33.9,lon:151.2,zone:"Australia/Sydney"}
];

function useSky(place?: Place) {
  const [now,setNow]=useState(0);
  const [selected,setSelected]=useState<number | null>(null);
  const [attempt,retry]=useState(0);
  const [reading,setReading]=useState<{place:Place; samples?:Map<number,Weather>; zone?:string}>();
  useEffect(()=>{
    const update=()=>setNow(Date.now());
    update();
    const id=setInterval(update,15000);
    document.addEventListener("visibilitychange",update);
    return ()=>{clearInterval(id);document.removeEventListener("visibilitychange",update);};
  },[]);
  const interval=Math.floor(now/QUARTER);
  useEffect(()=>{
    if(!place) {
      setReading(undefined);
      return;
    }
    if(!interval) return;
    const controller=new AbortController();
    let active=true;
    const timeout=setTimeout(()=>controller.abort(),10000);
    async function load(target:Place){
      try {
        const result=await fetch(weatherURL(target),{signal:controller.signal,referrerPolicy:"no-referrer"});
        if(!result.ok) throw Error();
        const {minutely_15,timezone}=await result.json();
        const samples=readHistory(minutely_15);
        const zone=new Intl.DateTimeFormat("en",{timeZone:timezone}).resolvedOptions().timeZone;
        if(active) setReading({place:target,samples,zone});
      } catch {
        // Keep usable earlier intervals if a background refresh fails.
        if(active) setReading(previous=>previous?.place===target ? previous : {place:target});
      } finally {clearTimeout(timeout);}
    }
    load(place);
    return ()=>{active=false;controller.abort();clearTimeout(timeout);};
  },[place,attempt,interval]);
  const local=reading?.place===place ? reading : undefined;
  const zone=place?.zone ?? local?.zone;
  const samples=local?.samples;
  const start=now-STEPS*QUARTER;
  const time=selected===null ? now : Math.max(start,selected);
  const step=selected===null ? STEPS : Math.max(0,Math.round((time-start)/QUARTER));
  const weather=weatherAt(samples,time);
  function seek(index:number) {
    setSelected(index===STEPS ? null : start+index*QUARTER);
  }
  return { time, now, step, seek, zone, samples, weather, pending: !!place && !local,
    refresh(){setReading(undefined);retry(n=>n+1);} };
}

function Location({place,change}:{place?:Place;change:(p?:Place)=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const request=useRef(0);
  const [status,setStatus]=useState("");
  function select(p?:Place){
    request.current++;
    change(p);
    dialog.current?.close();
  }
  function locate(){
    if(!navigator.geolocation) return setStatus("Location isn’t available. Choose a city instead.");
    setStatus("Finding your location…");
    const id=++request.current;
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(id!==request.current) return;
      const round=(n:number)=>Math.round(n*10)/10;
      select({lat:round(coords.latitude),lon:round(coords.longitude),name:"Near you"});
    },()=>{
      if(id===request.current) setStatus("We couldn’t get your location. Try a city or use your clock.");
    },{enableHighAccuracy:false,timeout:10000,maximumAge:300000});
  }
  return <>
    <button className="place-trigger" onClick={()=>{setStatus("");dialog.current?.showModal();}} aria-haspopup="dialog">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/></svg>
      {place?.name ?? "Add local weather"}
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
    </button>
    <dialog ref={dialog} className="place-modal" aria-labelledby="where" onClose={()=>request.current++}>
      <div><h2 id="where">Whose light?</h2><button aria-label="Close location picker" onClick={()=>dialog.current?.close()}>×</button></div>
      <p>Your clock sets the scene. Add weather to see how the sun, cloud, temperature and wind change the light.</p>
      <button className="nearby" onClick={locate} disabled={status.endsWith("…")}>Use my location</button>
      <p className="privacy">With permission, your browser sends coordinates rounded to 0.1° to Open-Meteo. Chromatic keeps your choice only while this page is open.</p>
      <p role="status">{status}</p>
      <h3>See another city</h3>
      <section>{cities.map(city=><button key={city.name} onClick={()=>select(city)} aria-pressed={place?.name===city.name}>{city.name}</button>)}</section>
      <button className="clock-only" onClick={()=>select()}>Use my clock only</button>
    </dialog>
  </>;
}

export function useShimmer() {
  const [place,change]=useState<Place>();
  const sky=useSky(place);
  const [pigment,setPigment]=useState(DEFAULT_SEED);
  const [chosen,setChosen]=useState(2);
  const [fixed,setFixed]=useState<string | null>(null);
  // Always calculate from the original pigment, never from a weather-adjusted result.
  // Keep the pre-hydration palette independent of the server and browser time zones.
  const scene=compose(new Date(sky.time),pigment,sky.time ? place : {lat:0,lon:0},sky.weather);
  const live=fixed===null;
  const slot=live ? chosen : null;
  const seed=fixed ?? (sky.time ? scene.tones[chosen] : pigment);
  const clock=(ms:number)=>new Date(ms).toLocaleTimeString("en-GB",{timeZone:sky.zone,hour:"2-digit",minute:"2-digit"});
  const source=place?.name ?? "Local time";
  const day=sky.time ? new Date(sky.time).toLocaleDateString("en-GB",{timeZone:sky.zone,day:"numeric",month:"short"}) : "";
  const replay=sky.step!==STEPS;
  const stamp=sky.time ? [source,replay && day,clock(sky.time)].filter(Boolean).join(" · ") : source;
  function pin(hex:string) {
    if(hex!==seed) setPigment(hex);
    setFixed(hex);
  }
  function follow(index=chosen) {
    setChosen(index);
    setFixed(null);
  }
  return {...sky,day,replay,pigment,place,change,scene,slot,follow,live,seed,clock,stamp,pin};
}

type Props = {light:ReturnType<typeof useShimmer>; select:(index:number)=>void; copy:(text:string,label:string)=>void};

function Timeline({light}:{light:Props["light"]}) {
  const {now,step,time,seek,clock,place,pigment,samples,weather,scene,day,zone,replay,pending}=light;
  // Compute the ribbon once per minute or new forecast, not on every pointer event.
  const minute=Math.floor(now/60000)*60000;
  const ribbon=useMemo(()=>{
    if(!minute) return null;
    return Array.from({length:STEPS+1},(_,i)=>{
      const instant=minute-(STEPS-i)*QUARTER;
      const {tones}=compose(new Date(instant),pigment,place,weatherAt(samples,instant));
      return <i key={i} style={{background:"linear-gradient(to top,"+tones.join(",")+")"}}/>;
    });
  },[minute,place,pigment,samples]);
  const local=time ? day+" · "+clock(time) : "– –";
  const description=!place ? "Clock only" : pending ? "Loading weather…" :
    weather ? scene.label+" · "+Math.round(weather.temperature_2m)+"°C" : "Sunlight only";
  const fullTime=time ? new Date(time).toLocaleString("en-CA",{
    timeZone:zone,weekday:"long",hour:"2-digit",minute:"2-digit",timeZoneName:"short"
  }) : "";
  return <section className="daylight" aria-label="Colour timeline">
    <div className="daylight-bar">
      <h2>Last 24 hours</h2>
      <div className="daylight-readout">
        <span>{local}</span>
        <span>{description}</span>
      </div>
      <button onClick={()=>seek(STEPS)} disabled={!replay}>{replay ? "Back to now" : "Live"}</button>
    </div>
    <div className="daylight-track">
      <div className="daylight-ribbon" aria-hidden="true">{ribbon}</div>
      <span className="daylight-marker" style={{left:step/STEPS*100+"%"}} aria-hidden="true"/>
      <input type="range" min={0} max={STEPS} step={1} value={step} disabled={!time}
        aria-label="Scrub through the last 24 hours" aria-describedby="timeline-help"
        aria-valuetext={fullTime+", "+description+(replay ? "" : ", live")}
        onChange={event=>seek(event.target.valueAsNumber)}/>
    </div>
    <div className="daylight-ticks" aria-hidden="true">
      {[24,21,18,15,12,9,6,3,0].map(hours=>
        <span key={hours}>{!hours ? "Now" : hours===24 ? "24h ago" : now ? clock(now-hours*3600000) : "– –"}</span>)}
    </div>
    <p id="timeline-help">Drag to explore in 15-minute steps.{!place && " Add local weather to include conditions near you."}{light.slot===null && " Your seed is locked."}</p>
  </section>;
}

export function Shimmer({light,select,copy}:Props) {
  const {place,change,time,weather,pending,refresh,scene,clock,seed,slot}=light;
  const [mode,setMode]=useState(0);
  const [paused,pause]=useState(true);
  const host=useRef<HTMLDivElement>(null);
  const art=useRef<ReturnType<typeof mountArt>>(undefined);
  const palette=scene.tones.join(" ");
  const {cloud,speed}=scene;
  useEffect(()=>{
    const pref=matchMedia("(prefers-reduced-motion: reduce)");
    const update=()=>pause(pref.matches);
    update();
    pref.addEventListener("change",update);
    return ()=>pref.removeEventListener("change",update);
  },[]);
  useEffect(()=>{
    if(!time || !host.current) return;
    const settings={tones:palette.split(" "),mode,paused,speed,cloud};
    if(!art.current) art.current=mountArt(host.current,settings);
    else art.current.update(settings);
  },[palette,mode,paused,speed,cloud,time]);
  useEffect(()=>()=>{art.current?.destroy();art.current=undefined;},[]);
  const zone=light.zone;
  const details=weather ? [scene.label, Math.round(weather.temperature_2m)+"°C",
    weather.cloud_cover+"% cloud",Math.round(weather.wind_speed_10m)+" km/h wind"].join("  ·  ") : "";
  const sun=place ? "Sun "+Math.round(scene.height)+"°" : "";
  const report=weather ? "Modelled weather at "+clock(weather.time*1000) : "";
  function share(){
    const date=new Date(time).toLocaleString("en-CA",{dateStyle:"medium",timeStyle:"long",timeZone:zone});
    copy(["Chromatic · Shimmer / "+finishes[mode],(place?.name ?? "Local time")+" · "+date,
      scene.title.join(" "),scene.story,sun,details,"Seed "+seed,palette,
      weather && report+" · Open-Meteo https://open-meteo.com/ (CC BY 4.0)"].filter(Boolean).join("\n"),"colour story");
  }
  return <section className="shimmer" aria-label="Shimmer colour stories">
    <div className="light-stage">
      <div ref={host} className="light-art" aria-hidden="true"/>
      <div className="light-bar">
        <div className="light-stamp">
          <span className="sunburst" aria-hidden="true"/>
          Shimmer <span>/</span> {light.replay && light.day+" "}{time ? clock(time) : "– –"} {!place && "local"}
        </div>
        <div className="light-actions">
          <Location place={place} change={change}/>
          <button className="pause-light" aria-label={paused?"Play reflections":"Pause reflections"} onClick={()=>pause(!paused)}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d={paused?"M3 1 15 8 3 15Z":"M3 2h3.5v12H3zM10 2h3.5v12H10z"}/>
            </svg>
          </button>
        </div>
      </div>
      <div className="light-copy">
        <h1>{time ? scene.title[0] : "Your"}<br/><em>{time ? scene.title[1] : "light."}</em></h1>
        <p>{time ? scene.story : "A colour story shaped by the light where you are."}</p>
        {place && <div className="light-data" role="status">
          {sun} · {weather ? <>{scene.label} · {Math.round(weather.temperature_2m)}°C · <span>{weather.cloud_cover}% cloud</span> · <span>{Math.round(weather.wind_speed_10m)} km/h wind</span></> : pending ? "Finding weather…" : <>Weather unavailable. <button onClick={refresh}>Retry</button></>}
        </div>}
      </div>
      <div className="finish-list" role="group" aria-label="Reflective finish">
        {finishes.map((label,i)=><button key={label} aria-pressed={mode===i} onClick={()=>setMode(i)}>{label}</button>)}
      </div>
    </div>
    <Timeline light={light}/>
    <div className="story-caption">
      <div><h2>Colours of this moment</h2><p>{slot===null ? "Choose a swatch to reconnect the lab to local light." : "The selected swatch sets the whole system. Pick another to follow it."}</p></div>
      <button onClick={share} disabled={!time || pending}>
        <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="7" y="7" width="11" height="11" rx="2"/><path d="M4 13H3a1 1 0 0 1-1-1V4a2 2 0 0 1 2-2h8a1 1 0 0 1 1 1v1"/></svg>
        Copy story
      </button>
    </div>
    <div className="sky-palette">
      {(time ? scene.tones : Array(5).fill(seed)).map((hex,i)=><a key={i} href="#studio" onClick={()=>select(i)} aria-current={slot===i ? "true" : undefined} aria-label={"Follow "+hex+" in the lab"}>
        <i style={{background:hex}}/>{hex}
      </a>)}
    </div>
    {weather && <p className="sky-credit">{report} from <a href="https://open-meteo.com/">Open-Meteo</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · Interpreted in colour</p>}
  </section>;
}
