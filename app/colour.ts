type RGB = { r: number; g: number; b: number };
type OKLCH = { l: number; c: number; h: number };
const DEFAULT_SEED = "#2457E6";

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function normalizeHex(value: string) {
  const clean = value.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    return `#${clean
      .split("")
      .map((char) => char + char)
      .join("")
      .toUpperCase()}`;
  }
  if (/^[0-9a-f]{6}$/i.test(clean)) return `#${clean.toUpperCase()}`;
  return null;
}

function hexToRgb(hex: string): RGB {
  const value = normalizeHex(hex) ?? DEFAULT_SEED;
  return {
    r: parseInt(value.slice(1, 3), 16),
    g: parseInt(value.slice(3, 5), 16),
    b: parseInt(value.slice(5, 7), 16),
  };
}

function channelToHex(value: number) {
  return Math.round(clamp(value, 0, 255))
    .toString(16)
    .padStart(2, "0");
}

function rgbToHex({ r, g, b }: RGB) {
  return `#${channelToHex(r)}${channelToHex(g)}${channelToHex(b)}`.toUpperCase();
}

function srgbToLinear(channel: number) {
  const value = channel / 255;
  return value <= 0.04045
    ? value / 12.92
    : Math.pow((value + 0.055) / 1.055, 2.4);
}

function linearToSrgb(channel: number) {
  const value =
    channel <= 0.0031308
      ? 12.92 * channel
      : 1.055 * Math.pow(channel, 1 / 2.4) - 0.055;
  return clamp(value) * 255;
}

function rgbToOklch(rgb: RGB): OKLCH {
  const r = srgbToLinear(rgb.r);
  const g = srgbToLinear(rgb.g);
  const b = srgbToLinear(rgb.b);
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
  const lRoot = Math.cbrt(l);
  const mRoot = Math.cbrt(m);
  const sRoot = Math.cbrt(s);
  const lightness =
    0.2104542553 * lRoot + 0.793617785 * mRoot - 0.0040720468 * sRoot;
  const a =
    1.9779984951 * lRoot - 2.428592205 * mRoot + 0.4505937099 * sRoot;
  const bAxis =
    0.0259040371 * lRoot + 0.7827717662 * mRoot - 0.808675766 * sRoot;
  const chroma = Math.sqrt(a * a + bAxis * bAxis);
  const hue = ((Math.atan2(bAxis, a) * 180) / Math.PI + 360) % 360;
  return chroma < 1e-6 ? { l: lightness, c: 0, h: 0 } : { l: lightness, c: chroma, h: hue };
}

function oklchToLinear({ l, c, h }: OKLCH) {
  const angle = (h * Math.PI) / 180;
  const a = c * Math.cos(angle);
  const b = c * Math.sin(angle);
  return labToLinear(l, a, b);
}

function labToLinear(l: number, a: number, b: number) {
  const lRoot = l + 0.3963377774 * a + 0.2158037573 * b;
  const mRoot = l - 0.1055613458 * a - 0.0638541728 * b;
  const sRoot = l - 0.0894841775 * a - 1.291485548 * b;
  const ll = lRoot ** 3;
  const mm = mRoot ** 3;
  const ss = sRoot ** 3;
  return [
    4.0767416621 * ll - 3.3077115913 * mm + 0.2309699292 * ss,
    -1.2684380046 * ll + 2.6097574011 * mm - 0.3413193965 * ss,
    -0.0041960863 * ll - 0.7034186147 * mm + 1.707614701 * ss,
  ];
}

function encodeRgb([r, g, b]: number[]): RGB {
  return { r: linearToSrgb(r), g: linearToSrgb(g), b: linearToSrgb(b) };
}

function oklchToRgb(value: OKLCH) {
  return encodeRgb(oklchToLinear(value));
}

// Linear-light sRGB to Display P3 with the same D65 white point.
function linearP3([r, g, b]: number[]) {
  return [
    0.822461969 * r + 0.177538031 * g,
    0.033194199 * r + 0.966805801 * g,
    0.017082631 * r + 0.072397441 * g + 0.910519928 * b,
  ];
}

function rgbToDisplayP3({r, g, b}: RGB) {
  return linearP3([r, g, b].map(srgbToLinear)).map(v => linearToSrgb(v) / 255);
}

function chromaLimit(l: number, h: number, p3 = false) {
  let low = 0, high = 0.5;
  for (let i = 0; i < 18; i++) {
    const c = (low + high) / 2;
    const rgb = oklchToLinear({l, c, h});
    if ((p3 ? linearP3(rgb) : rgb).every(v => v >= 0 && v <= 1)) low = c;
    else high = c;
  }
  return low;
}

function edgeColours(l: number, h: number) {
  const srgb = chromaLimit(l, h);
  const p3 = chromaLimit(l, h, true);
  const hex = rgbToHex(oklchToRgb({l, h, c: srgb}));
  const channels = linearP3(oklchToLinear({l, h, c: p3}));
  const wide = "color(display-p3 " + channels.map(v => (linearToSrgb(v) / 255).toFixed(5)).join(" ") + ")";
  return {srgb, p3, hex, wide};
}

function toLab(hex: string) {
  const {l,c,h} = rgbToOklch(hexToRgb(hex));
  const angle = h * Math.PI / 180;
  return [l, c * Math.cos(angle), c * Math.sin(angle)];
}

function mixLab(labs: number[][], weights: number[]) {
  const coordinates = [0,1,2].map(axis => labs.reduce((sum, lab, i) => sum + lab[axis] * weights[i], 0));
  return encodeRgb(labToLinear(coordinates[0], coordinates[1], coordinates[2]));
}

const paths = ["srgb", "oklab", "oklch shorter hue", "oklch longer hue"] as const;
type Path = typeof paths[number];

function sample(start: string, end: string, path: Path, t: number) {
  if (t === 0) return start;
  if (t === 1) return end;
  const a = hexToRgb(start), b = hexToRgb(end);
  const lerp = (x: number, y: number) => x + (y - x) * t;
  if (path === "srgb") return rgbToHex({r: lerp(a.r,b.r), g: lerp(a.g,b.g), b: lerp(a.b,b.b)});
  if (path === "oklab") return rgbToHex(mixLab([toLab(start), toLab(end)], [1-t,t]));
  const from = rgbToOklch(a), to = rgbToOklch(b);
  if (!from.c) from.h = to.h;
  if (!to.c) to.h = from.h;
  let delta = to.h - from.h;
  if (path === "oklch shorter hue") {
    if (delta > 180) delta -= 360;
    else if (delta < -180) delta += 360;
  } else {
    if (delta > 0 && delta < 180) delta -= 360;
    else if (delta > -180 && delta <= 0) delta += 360;
  }
  const l = lerp(from.l,to.l), h = from.h + delta*t;
  const c = Math.min(lerp(from.c,to.c), chromaLimit(l,h));
  return rgbToHex(oklchToRgb({l,c,h}));
}

export { clamp, normalizeHex, hexToRgb, rgbToHex, srgbToLinear, rgbToOklch, oklchToRgb, rgbToDisplayP3,
  paths, sample, toLab, mixLab, edgeColours, chromaLimit, DEFAULT_SEED };
export type { RGB, OKLCH, Path };
