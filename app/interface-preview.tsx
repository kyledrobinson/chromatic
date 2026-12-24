"use client";

import { useState, type CSSProperties } from "react";
import { hexToRgb, rgbToOklch } from "./colour";
import { compose, QUARTER, STEPS, weatherAt } from "./light";
import type { useShimmer } from "./shimmer";

const views = ["Dashboard", "Activity", "Collections", "Settings", "Overview", "Signals"] as const;
type View = typeof views[number];
type Tokens = Record<"primary"|"onPrimary"|"text"|"surface"|"canvas"|"subtle"|"border"|"accent",string>;
type Props = {
  light: ReturnType<typeof useShimmer>;
  tokens: Tokens;
  css: string;
  ratio: (a:string,b:string)=>number;
  follow: (i?:number)=>void;
  pin: (hex:string)=>void;
  copy: (value:string,label:string)=>void;
  notify: (message:string)=>void;
};
type Snapshot = { stamp:string; tones:string[]; seed:string; css:string };

export function InterfacePreview({light,tokens,css,ratio,follow,pin,copy,notify}:Props) {
  const [view,show]=useState<View>("Dashboard");
  const [saved,setSaved]=useState<Snapshot[]>([]);
  const {stamp,scene,seed,weather,slot}=light;
  const current={stamp,tones:scene.tones,seed,css};
  const pairs=[
    ["Button label",tokens.onPrimary,tokens.primary],
    ["Page text",tokens.text,tokens.canvas],
    ["Card text",tokens.text,tokens.surface],
    ["Sidebar text",tokens.text,tokens.subtle]
  ];
  const title=scene.title.join(" ");
  const report=`/* Chromatic · ${stamp}
   ${title} · ${light.day}
   Seed: ${seed}
   Palette: ${scene.tones.join(" ")}
   ${pairs.map(([name,a,b])=>name+": "+ratio(a,b).toFixed(2)+":1").join("\n   ")}
   ${weather ? "Weather: "+scene.label+" · Open-Meteo (CC BY 4.0) https://open-meteo.com/" : ""}
*/
${css}`;

  function download(){
    const url=URL.createObjectURL(new Blob([report],{type:"text/css;charset=utf-8"}));
    const a=document.createElement("a");
    a.href=url;
    a.download="chromatic-"+seed.slice(1)+"-"+new Date(light.time).toISOString().slice(0,16).replace(":","-")+".css";
    a.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),30000);
    notify("CSS report prepared for "+seed);
  }
  function tab(name:View) {
    return <button key={name} aria-pressed={view===name} onClick={()=>show(name)}>{name}</button>;
  }
  const ready=!!light.time && !light.pending;
  const alreadySaved=saved.some(item=>item.css===css);
  function save() {
    setSaved([current,...saved]);
    notify("Palette saved in Collections");
  }
  const saveButton=<button className="preview-action" disabled={!ready || alreadySaved} onClick={save}>
    {alreadySaved ? "Palette saved" : "Save palette"}
  </button>;
  const slots=["Shadow","Low","Middle","High","Glow"];
  return <div className="role-preview" style={{
    "--ui-canvas":tokens.canvas,"--ui-surface":tokens.surface,"--ui-on":tokens.onPrimary,
    "--ui-primary":tokens.primary,"--ui-subtle":tokens.subtle,"--ui-border":tokens.border,
    "--ui-text":tokens.text
  } as CSSProperties}>
    <div className="preview-nav">
      <strong>Shimmer</strong>
      <div role="group" aria-label="Interface details">{views.slice(4).map(tab)}</div>
      <button className="preview-action" disabled={!ready} onClick={download} title="Download a CSS colour report">New report</button>
    </div>
    <div className="preview-layout">
      <aside aria-label="Interface views">{views.slice(0,4).map(tab)}</aside>
      <div className="preview-content" role="region" aria-label={view}>
        <p>{stamp}{weather && " · "+scene.label}</p>
        <h3 aria-live="polite">{view==="Dashboard" ? title : view}</h3>
        {view==="Dashboard" && <>
          <div className="preview-cards">
            <article><span>Primary colour</span><strong>{seed}</strong></article>
            <article><span>Button contrast</span><strong>{ratio(tokens.onPrimary,seed).toFixed(2)}:1</strong></article>
          </div>
          <p className="chart-title">Lightness · Select a bar to change the primary colour.</p>
          <div className="mini-chart" role="group" aria-label="Palette lightness">
            {scene.tones.map((tone,i)=>{
              const level=Math.round(rgbToOklch(hexToRgb(tone)).l*100);
              return <button key={i} aria-pressed={slot===i} onClick={()=>follow(i)}
                aria-label={slots[i]+", "+tone+", "+level+"% lightness"} title={tone}>
                <span><i style={{height:level+"%",backgroundColor:tone}}/></span>{level}%
              </button>;
            })}
          </div>
          {saveButton}
        </>}
        {view==="Activity" && <>
          <p>Choose a moment to update the palette across Chromatic.</p>
          { [0,1,3,6,12,24].map(hours=>{
            const step=STEPS-hours*4, at=light.now-hours*4*QUARTER;
            const tones=compose(new Date(at),light.pigment,light.place,weatherAt(light.samples,at),light.observations).tones;
            return <button key={step} className="preview-row" aria-pressed={step===light.step} onClick={()=>light.seek(step)}>
              {hours ? hours+"h ago" : "Now"} <span>{light.clock(at)}</span><Strip tones={tones}/>
            </button>;
          })}
        </>}
        {view==="Collections" && <>
          <p>Save a palette for this session. Copy its CSS or use its primary colour in the lab.</p>
          {saveButton}
          {saved.length===0 && <p>No saved palettes yet.</p>}
          {saved.map((item,i)=><article className="saved-palette" key={saved.length-i}>
            <strong>{item.stamp} · {item.seed}</strong><Strip tones={item.tones}/>
            <button onClick={()=>copy(item.css,"palette CSS")}>Copy CSS</button>
            <button onClick={()=>{pin(item.seed);show("Dashboard");}}>Use seed</button>
            <button onClick={()=>setSaved(saved.filter(x=>x!==item))}>Remove</button>
          </article>)}
        </>}
        {view==="Settings" && <>
          <p>{slot===null ? "The seed is locked. Select a swatch to follow the light again." : "Choose which swatch sets the primary colour as the light changes."}</p>
          {scene.tones.map((hex,i)=><button className="preview-row" key={i} aria-pressed={slot===i} onClick={()=>follow(i)}>
            <i style={{backgroundColor:hex}}/>{slots[i]} <code>{hex}</code>
          </button>)}
          <button className="preview-action" onClick={()=>slot===null ? follow() : pin(seed)}>
            {slot===null ? "Follow local light" : "Lock seed"} · {seed}
          </button>
        </>}
        {view==="Overview" && <>
          <p>These are the colours used in this panel. Select a row to copy its CSS variable.</p>
          {[
            ["Page","canvas",tokens.canvas],["Cards","surface",tokens.surface],["Buttons","primary",seed],
            ["Button labels","on-primary",tokens.onPrimary],["Text","text",tokens.text],["Sidebar","subtle",tokens.subtle]
          ].map(([label,key,hex])=><button key={key} className="preview-row" onClick={()=>copy("--colour-"+key+": "+hex+";",label+" CSS")}>
            <i style={{backgroundColor:hex}}/>{label}<code>{hex}</code>
          </button>)}
        </>}
        {view==="Signals" && <>
          <p>Contrast between text and its background. Aim for at least 4.5:1 for regular text.</p>
          {pairs.map(([name,a,b])=><div className="preview-row" key={name}>
            <span className="preview-sample" style={{backgroundColor:b,color:a}}>Aa</span>
            {name}<strong>{ratio(a,b).toFixed(2)}:1</strong>
          </div>)}
          <a href="#contrast">Explore contrast colours</a>
        </>}
      </div>
    </div>
  </div>;
}

function Strip({tones}:{tones:string[]}) {
  return <span className="preview-strip" aria-hidden="true">{tones.map((hex,i)=><i key={i} style={{backgroundColor:hex}}/>)}</span>;
}
