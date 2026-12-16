"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { clamp, chromaLimit, edgeColours, hexToRgb, mixLab, paths, rgbToHex, rgbToOklch, sample, toLab, type Path } from "./colour";

type Props = {
  seed: string;
  apply: (hex: string) => void;
  copy: (value: string, label?: string) => void;
};
const modes = ["Gradient paths", "Three-colour mix", "Display P3"] as const;
const labels = ["sRGB", "OKLab", "OKLCH · Short", "OKLCH · Long"];

function Well({label, value, change}: {label: string; value: string; change: (value: string) => void}) {
  return <label className="experiment-well">
    <i style={{backgroundColor: value}} />
    <span>{label}<code>{value}</code></span>
    <input type="color" aria-label={label} value={value} onChange={event => change(event.target.value.toUpperCase())} />
  </label>;
}

function Range({label, value, change, min = 0, max = 100, unit = "%"}: {
  label: string; value: number; change: (v: number) => void; min?: number; max?: number; unit?: string;
}) {
  return <label className="experiment-range">
    {label}<output>{value}{unit}</output>
    <input type="range" min={min} max={max} value={value} aria-label={label}
      aria-valuetext={value + unit} onChange={event => change(event.target.valueAsNumber)} />
  </label>;
}

function Result({hex, css, copy, apply, label = "Use as seed"}: Pick<Props,"copy"|"apply"> & {
  hex: string; css: string; label?: string;
}) {
  return <div className="experiment-result">
    <button className="experiment-hex" onClick={() => copy(hex)} title="Copy hex" aria-label={"Copy " + hex}>
      <i style={{backgroundColor:hex}} />{hex}
    </button>
    <button className="copy-button" onClick={() => apply(hex)}>{label}</button>
    <details><summary>View CSS</summary><pre><code>{css}</code></pre></details>
    <button className="copy-button" onClick={() => copy(css,"experiment CSS")}>Copy CSS</button>
  </div>;
}

function Paths({seed, end, setEnd, ...actions}: Props & {end:string; setEnd:(hex:string)=>void}) {
  const [position, setPosition] = useState(50);
  const [path, setPath] = useState<Path>("oklch shorter hue");
  const gradients = useMemo(() => paths.map(space => {
    const stops = Array.from({length:17}, (_, i) => sample(seed,end,space,i/16));
    return {
      space,
      fallback: "linear-gradient(90deg, " + stops.join(", ") + ")",
      native: "linear-gradient(90deg in " + space + ", " + seed + ", " + end + ")",
    };
  }), [seed,end]);
  const current = gradients[paths.indexOf(path)];
  function scrub(event: React.PointerEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setPosition(Math.round(100 * clamp((event.clientX - rect.left) / rect.width)));
  }
  const css = ".gradient {\n  background: " + current.fallback + ";\n  background: " + current.native + ";\n}";
  return <>
    <div className="experiment-view path-view">
      {gradients.map(({space, fallback, native},index) => {
        const colour = sample(seed,end,space,position/100);
        return <button key={space} aria-pressed={space===path} onClick={()=>setPath(space)}>
          <span>{labels[index]}</span><code>{colour}</code>
          <i style={{backgroundImage:fallback}}
            onPointerDown={event=>{
              event.currentTarget.setPointerCapture(event.pointerId);
              setPath(space);
              scrub(event);
            }}
            onPointerMove={event=>{
              if (event.currentTarget.hasPointerCapture(event.pointerId)) scrub(event);
            }}>
            <span style={{backgroundImage:native}} />
            <b style={{left:position+"%",backgroundColor:colour}} />
          </i>
        </button>;
      })}
    </div>
    <div className="experiment-controls">
      <h3>Same ends, different paths</h3>
      <p>Drag across any strip to compare four ways of blending two colours. The selected strip sets the gradient for export.</p>
      <div className="well-row">
        <Well label="Seed" value={seed} change={actions.apply} />
        <Well label="End colour" value={end} change={setEnd} />
      </div>
      <Range label="Sample position" value={position} change={setPosition} />
      <p className="lab-caption">Hex samples fit sRGB. The browser may map vivid colours differently. The export includes a 17-stop fallback.</p>
    </div>
    <Result {...actions} hex={sample(seed,end,path,position/100)} css={css} />
  </>;
}

function Mixer({seed, end, setEnd, third, setThird, ...actions}: Props & {
  end:string; setEnd:(hex:string)=>void; third:string; setThird:(hex:string)=>void;
}) {
  const [top, setTop] = useState(36);
  const [balance, setBalance] = useState(50);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labs = useMemo(()=>[seed,end,third].map(toLab),[seed,end,third]);
  const right = Math.round((100-top)*balance/100);
  const weights = [top,100-top-right,right];
  const hex = rgbToHex(mixLab(labs,weights.map(w=>w/100)));
  const mix = "color-mix(in oklab, " + [seed,end,third].map((colour,i)=>colour+" "+weights[i]+"%").join(", ") + ")";
  const pair = top === 100 ? seed : "color-mix(in oklab, " + end + ", " + third + " " + (100*right/(100-top)).toFixed(5) + "%)";
  const nested = "color-mix(in oklab, " + seed + " " + top + "%, " + pair + ")";
  const css = ".blend {\n  background: " + hex + ";\n  background: " + nested + ";\n  background: " + mix + ";\n}";
  const [native, setNative] = useState(false);
  useEffect(()=>setNative(CSS.supports("color","color-mix(in oklab, red, green, blue)")),[]);
  useEffect(()=>{
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const {width,height} = context.canvas;
    const image = context.createImageData(width,height);
    for (let y=0; y<height; y++) {
      const v = y/(height-1);
      for (let x=Math.floor((1-v)*(width-1)/2); x<=(1+v)*(width-1)/2; x++) {
        const c = clamp(x/(width-1)-(1-v)/2,0,v);
        const rgb = mixLab(labs,[1-v,v-c,c]);
        const i = (y*width+x)*4;
        image.data[i] = rgb.r;
        image.data[i+1] = rgb.g;
        image.data[i+2] = rgb.b;
        image.data[i+3] = 255;
      }
    }
    context.putImageData(image,0,0);
  },[labs]);
  function point(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const v = clamp((event.clientY-rect.top)/rect.height);
    setTop(Math.round((1-v)*100));
    setBalance(v ? Math.round(100*clamp(((event.clientX-rect.left)/rect.width-.5)/v+.5)) : 50);
  }
  return <>
    <div className="experiment-view mix-view">
      <div className="mix-plane" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);point(e);}}
        onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)) point(e);}}>
        <canvas ref={canvas} width="540" height="396" aria-label="OKLab blend triangle. Adjust the two sliders to sample the triangle." />
        <b style={{left:(top/2+right)+"%", top:(100-top)+"%", backgroundColor:hex}} />
        <span>Seed {top}%</span><span>B {weights[1]}%</span><span>C {right}%</span>
      </div>
    </div>
    <div className="experiment-controls">
      <h3>Mix three colours</h3>
      <p>Drag inside the triangle. Each corner adds more of its colour, and the three shares always total 100%.</p>
      <div className="well-row">
        <Well label="Colour B" value={end} change={setEnd} />
        <Well label="Colour C" value={third} change={setThird} />
      </div>
      <Range label="Seed share" value={top} change={setTop} />
      <Range label="C’s share of the remainder" value={balance} change={setBalance} />
      <p className="lab-caption">{native ? "Your browser supports three-way CSS mixing." : "The export includes nested mixes and a hex fallback for browsers without three-way mixing."} The triangle shows clipped sRGB values.</p>
    </div>
    <Result {...actions} hex={hex} css={css} />
  </>;
}

function Gamut({seed,...actions}: Props) {
  const base = rgbToOklch(hexToRgb(seed));
  const [hue,setHue] = useState<number|null>(null);
  const [lightness,setLightness] = useState<number|null>(null);
  const h = hue ?? (base.c ? Math.round(base.h)%360 : 145);
  const l = lightness ?? clamp(Math.round(base.l*100),10,95);
  const [wide,setWide] = useState(false);
  useEffect(()=>{
    const display = window.matchMedia("(color-gamut: p3)");
    const update = () => setWide(display.matches && CSS.supports("color","color(display-p3 1 0 0)"));
    update();
    display.addEventListener("change",update);
    return ()=>display.removeEventListener("change",update);
  },[]);
  const edge = edgeColours(l/100,h);
  const curves = useMemo(()=>[true,false].map(p3=>Array.from({length:181},(_,i)=>{
    const c = chromaLimit(l/100,i*2,p3);
    return i*2 + "," + (150-c*370).toFixed(2);
  }).join(" ")),[l]);
  const css = ".accent { background: " + edge.hex + "; }\n@media (color-gamut: p3) {\n  .accent { background: " + edge.wide + "; }\n}";
  return <>
    <div className="experiment-view gamut-view">
      <div className="gamut-pair">
        <div><i style={{backgroundColor:edge.hex}} /><span>sRGB</span><code>C {edge.srgb.toFixed(3)}</code></div>
        <div><i style={{backgroundColor:wide ? edge.wide : edge.hex}} /><span>Display P3</span><code>C {edge.p3.toFixed(3)}</code></div>
      </div>
      <svg viewBox="0 0 360 154" role="img" aria-label="Maximum OKLCH chroma by hue, with a solid line for Display P3 and dashed for sRGB">
        <defs><linearGradient id="hues">
          {Array.from({length:25},(_,i)=><stop key={i} offset={i/24} stopColor={edgeColours(.7,i*15).hex}/>)}
        </linearGradient></defs>
        <polygon points={"0,150 "+curves[0]+" 360,150"} fill="url(#hues)" opacity=".3" />
        {curves.map((points,i)=><polyline key={i} points={points} fill="none" stroke={i?"currentColor":"url(#hues)"} strokeWidth="2" strokeDasharray={i?"4 4":undefined}/>)}
        <line x1={h} x2={h} y1="6" y2="150" stroke="currentColor" opacity=".6"/>
        <circle cx={h} cy={(150-edge.p3*370).toFixed(2)} r="4" fill="currentColor"/>
      </svg>
      <div className="curve-key"><span>0°</span><span>Dashed sRGB · Solid P3</span><span>360°</span></div>
    </div>
    <div className="experiment-controls">
      <h3>Beyond sRGB</h3>
      <p>Compare the strongest chroma each gamut can hold at the same OKLCH hue and lightness. Higher curves mean more chroma.</p>
      <Range label="Hue" value={h} change={setHue} max={359} unit="°" />
      <Range label="Lightness" value={l} change={setLightness} min={10} max={95} />
      <button className="reset-edge" onClick={()=>{setHue(null);setLightness(null);}}>Reset controls{!base.c && " · neutral uses 145°"}</button>
      <p className="lab-caption">{wide ? "Your browser reports P3 support. The right swatch uses Display P3." : "P3 output isn’t detected. Both swatches show the sRGB fallback. The graph and CSS still include P3."}</p>
    </div>
    <Result {...actions} hex={edge.hex} css={css} label="Use sRGB seed"/>
  </>;
}

export function Experiments({tones, slot, ...props}: Props & {tones:string[]; slot:number|null}) {
  const [mode, setMode] = useState<typeof modes[number]>(modes[0]);
  const [customEnd, setEnd] = useState<string>();
  const [customThird, setThird] = useState<string>();
  // Span the light and shadow sides, even when a different swatch leads.
  const end = customEnd ?? tones[slot===4 || props.seed===tones[4] ? 3 : 4];
  const third = customThird ?? tones[slot===0 || props.seed===tones[0] ? 1 : 0];
  return <section className="section experiments" id="experiments">
    <div className="experiment-heading">
      <h2>Colour experiments</h2>
      <div className="context-tabs" role="group" aria-label="Colour experiment">
        {modes.map(name=><button key={name} type="button" aria-pressed={mode===name}
          className={mode===name?"active":""} onClick={()=>setMode(name)}>{name}</button>)}
      </div>
    </div>
    {mode!==modes[2] && <div className="spectrum-note">
      <span>{customEnd || customThird
        ? "Custom mix colours stay fixed as the light changes."
        : mode===modes[0] ? "The gradient runs from your seed to the light end of the spectrum."
        : "The seed meets the light and shadow ends of the spectrum."}</span>
      {(customEnd || customThird) && <button onClick={()=>{setEnd(undefined);setThird(undefined);}}>Restore local colours</button>}
    </div>}
    <div className="experiment-panel">
      <div hidden={mode!==modes[0]}><Paths {...props} end={end} setEnd={setEnd}/></div>
      <div hidden={mode!==modes[1]}><Mixer {...props} end={end} setEnd={setEnd} third={third} setThird={setThird}/></div>
      <div hidden={mode!==modes[2]}><Gamut key={props.seed} {...props}/></div>
    </div>
  </section>;
}
