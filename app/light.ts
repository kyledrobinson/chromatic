import { observationAt, type Observation } from "./observation";
import { sample, clamp } from "./colour";

export type Point = { lat: number; lon: number };
export type Weather = { time: number; temperature_2m: number; weather_code: number; cloud_cover: number; wind_speed_10m: number; wind_direction_10m?: number; precipitation?: number; visibility?: number };

export function weatherURL({lat, lon}: Point) {
  const params = new URLSearchParams({
    latitude: lat.toFixed(1), longitude: lon.toFixed(1),
    minutely_15: "temperature_2m,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,precipitation,visibility",
    // Automatic zones with fractional offsets can shift the response window
    // (Mumbai ends 30 minutes early). Pad both ends; only use exact UTC slots.
    past_minutely_15: String(STEPS+4), forecast_minutely_15: "5",
    timeformat: "unixtime", timezone: "auto"
  });
  return "https://api.open-meteo.com/v1/forecast?" + params;
}

export const QUARTER = 15 * 60 * 1000;
export const STEPS = 24 * 4;

type Series = { [Key in keyof Weather]: (number | null)[] };

// Index UTC intervals independently so incomplete samples never borrow another hour's weather.
export function readHistory(series: Series) {
  const samples = new Map<number, Weather>();
  series.time.forEach((time,i)=>{
    const temperature_2m = series.temperature_2m[i];
    const weather_code = series.weather_code[i];
    const cloud_cover = series.cloud_cover[i];
    const wind_speed_10m = series.wind_speed_10m[i];
    if(time == null || temperature_2m == null || weather_code == null || cloud_cover == null || wind_speed_10m == null) return;
    if(![time, temperature_2m, weather_code, cloud_cover, wind_speed_10m].every(Number.isFinite)) return;
    // Missing detail should not discard an otherwise usable weather interval.
    const detail=(value?:number|null)=>value!=null && Number.isFinite(value) ? value : undefined;
    samples.set(time * 1000, {time, temperature_2m, weather_code, cloud_cover, wind_speed_10m,
      wind_direction_10m:detail(series.wind_direction_10m?.[i]),
      precipitation:detail(series.precipitation?.[i]), visibility:detail(series.visibility?.[i])});
  });
  return samples;
}

export function weatherAt(samples: Map<number,Weather> | undefined, time: number) {
  return samples?.get(Math.floor(time/QUARTER)*QUARTER);
}

// NOAA fractional-year approximation. UTC and east-positive longitude avoid DST offsets.
export function sun(now: Date, {lat,lon}: Point) {
  const year = now.getUTCFullYear();
  const start = Date.UTC(year,0,1);
  const f = 2 * Math.PI * (+now - start - 43200000) / (Date.UTC(year+1,0,1) - start);
  const {sin, cos, PI, asin} = Math;
  const rad = PI / 180;
  const eq = 229.18 * (.000075 + .001868*cos(f) - .032077*sin(f) - .014615*cos(2*f) - .040849*sin(2*f));
  const dec = .006918 - .399912*cos(f) + .070257*sin(f) - .006758*cos(2*f) + .000907*sin(2*f)
    - .002697*cos(3*f) + .00148*sin(3*f);
  const hours = (now.getUTCHours() + (now.getUTCMinutes() + eq + 4*lon) / 60 + 24) % 24;
  const height = asin(sin(lat*rad)*sin(dec) + cos(lat*rad)*cos(dec)*cos((hours-12)*15*rad)) / rad;
  const angle=(hours-12)*15*rad;
  // Horizontal solar vector, bearing clockwise from true north.
  const east=-cos(dec)*sin(angle);
  const north=sin(dec)*cos(lat*rad)-cos(dec)*cos(angle)*sin(lat*rad);
  return { hours, height, azimuth:(Math.atan2(east,north)/rad+360)%360 };
}

const night = {
  title: ["After", "hours."],
  story: "The street goes quiet. A single lit window holds its colour long after the buildings have gone dark.",
  tones: ["#080921","#281563","#754AFF","#69D6EB","#E4E7FF"]
};
const dawn = {
  title: ["First", "blush."],
  story: "A fine ribbon of pink slips under the blinds. For a minute the whole room feels weightless.",
  tones: ["#231739","#744394","#FF819E","#FFB689","#FFF1D2"]
};
const morning = {
  title: ["Wide", "awake."],
  story: "The day opens in cool blue. A warm edge catches on the glass, like the first sip of coffee.",
  tones: ["#092042","#1761AF","#27C5CB","#FFD38E","#FFFFE9"]
};
const day = {
  title: ["Full", "light."],
  story: "Light skips from window to window. For a second, even the deepest shadows carry a little sky.",
  tones: ["#061D45","#193DB0","#278FFC","#62F4ED","#FFF3CE"]
};
const late = {
  title: ["Slow", "shadows."],
  story: "The afternoon stretches across the floor. Cool corners make the last warm patches feel closer.",
  tones: ["#21133B","#5F398D","#D9638C","#FF9F61","#FFEBAE"]
};
const dusk = {
  title: ["Last", "glow."],
  story: "The light behind you turns to copper. Ahead, the first violet shadows settle in.",
  tones: ["#140E32","#482481","#AB55E8","#FF715B","#FFDDA6"]
};
const twilight = {
  title: ["Blue", "hour."],
  story: "The city turns the colour of ink. The sky is still bright enough to see your reflection in the glass.",
  tones: ["#0E1030","#262682","#6664F9","#EF90CA","#FFE1D7"]
};

function condition(code: number) {
  if (code >= 95) return ["Thunderstorms", "A storm presses the shadows into violet.", "#6035D2"];
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return ["Snow", "Snow catches the light and gives it back in pearl.", "#D3E7FF"];
  if (code >= 51) return [code < 60 ? "Drizzle" : "Rain", "Rain leaves a second sky on the pavement, streaked with blue.", "#3FA3DC"];
  if (code >= 45) return ["Fog", "A veil of silver fog softens every edge.", "#B6C5D6"];
  if (code === 3) return ["Overcast", "Cloud folds a little silver into every colour.", "#A8B6CE"];
  if (code === 2) return ["Partly cloudy", "Between the clouds, bright bands of colour slip through.", "#B8D4F3"];
  return [code ? "Mostly clear" : "Clear", "In the clear air, each edge cuts like glass.", "#569EFF"];
}

export function compose(now: Date, seed: string, point?: Point, weather?: Weather, observations?:Observation[]) {
  const {hours, height, azimuth} = point ? sun(now,point) : {
    azimuth: 0,
    hours: now.getHours() + now.getMinutes()/60,
    height: -42 * Math.cos((now.getHours() + now.getMinutes()/60) * Math.PI/12)
  };
  const scene = height < -9 ? night : height < -3 ? twilight : hours < 12
    ? height < 8 ? dawn : hours < 10 ? morning : day
    : height < 8 ? dusk : hours >= 15 ? late : day;
  const [label, words, tint] = condition(weather?.weather_code ?? 0);
  const cloud = (weather?.cloud_cover ?? 0) / 100;
  const warmth = weather ? clamp((weather.temperature_2m - 12) / 35, -.6, .6) : 0;
  const mix = (a:string,b:string,t:number) => sample(a,b,"oklab",t);
  const observation=observationAt(observations,+now);
  const tones = scene.tones.map((base,i) => {
    const light = mix(base, hours < 12 ? "#BCEBFF" : "#FFBF96", .12*clamp((height+12)/70));
    const atmosphere = weather ? mix(light, tint, (.08 + cloud*.32) * (i === 0 ? .35 : 1)) : light;
    const reflected = mix(atmosphere, seed, [.15,.5,.36,.06,0][i]);
    const model=mix(reflected, warmth < 0 ? "#AAF1FF" : "#FFD271", Math.abs(warmth) * (i/4));
    // Keep the middle swatch (default seed) a real pixel. Preserve contrast
    // in the darkest and lightest stops for the illustrated surfaces.
    return observation ? mix(model,observation.colours[i],[.48,.76,1,.76,.48][i]) : model;
  });
  return {
    title: scene.title,
    story: weather ? scene.story.split(". ")[0]+". "+words : scene.story,
    observation, label, tones, height, hours, azimuth, cloud,
    speed: weather ? .4 + clamp(weather.wind_speed_10m / 42)*1.6 : .85
  };
}
