"use client";

import { useEffect, useRef, useState } from "react";
import { compose, fresh, weatherURL, type Weather, type Point } from "./light";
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
  const [time,setTime]=useState(0);
  const [attempt,retry]=useState(0);
  const [reading,setReading]=useState<{place:Place; weather?:Weather}>();
  useEffect(()=>{
    const update=()=>setTime(Date.now());
    update();
    const id=setInterval(update,15000);
    document.addEventListener("visibilitychange",update);
    return ()=>{clearInterval(id);document.removeEventListener("visibilitychange",update);};
  },[]);
  const interval=Math.floor(time/900000);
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
        const {current}=await result.json();
        if(!fresh(current,Date.now())) throw Error();
        if(active) setReading({place:target,weather:current});
      } catch {
        if(active) setReading({place:target});
      } finally {clearTimeout(timeout);}
    }
    load(place);
    return ()=>{active=false;controller.abort();clearTimeout(timeout);};
  },[place,attempt,interval]);
  const weather=reading?.place===place && fresh(reading?.weather,time) ? reading.weather : undefined;
  return { time, weather, pending: !!place && reading?.place!==place,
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
  const clock=(ms:number)=>new Date(ms).toLocaleTimeString("en-GB",{timeZone:place?.zone,hour:"2-digit",minute:"2-digit"});
  const source=place?.name ?? "Local time";
  const stamp=sky.time ? source+" · "+clock(sky.time) : source;
  function pin(hex:string) {
    if(hex!==seed) setPigment(hex);
    setFixed(hex);
  }
  function follow(index=chosen) {
    setChosen(index);
    setFixed(null);
  }
  return {...sky,place,change,scene,slot,follow,live,seed,clock,stamp,pin};
}

type Props = {light:ReturnType<typeof useShimmer>; select:(index:number)=>void; copy:(text:string,label:string)=>void};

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
  const zone=place?.zone;
  const details=weather ? [scene.label, Math.round(weather.temperature_2m)+"°C",
    weather.cloud_cover+"% cloud",Math.round(weather.wind_speed_10m)+" km/h wind"].join("  ·  ") : "";
  const sun=place ? "Sun "+Math.round(scene.height)+"°" : "";
  const report=weather ? "Weather at "+clock(weather.time*1000) : "";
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
          Shimmer <span>/</span> {time ? clock(time) : "– –"} {!place && "local"}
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
