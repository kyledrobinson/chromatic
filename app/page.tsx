"use client";

import { useEffect, useMemo, useState, useRef, createContext, useContext } from "react";

type RGB = { r: number; g: number; b: number };
type HSL = { h: number; s: number; l: number };
type OKLCH = { l: number; c: number; h: number };
type CMYK = { c: number; m: number; y: number; k: number };
type Harmony = "analogous" | "complementary" | "triadic" | "split";
type Context = "interface" | "editorial" | "packaging" | "data";
type ContrastLevel = "text" | "large";

const DEFAULT_SEED = "#2457E6";

const ARCHIVE_SEEDS = [
  { name: "Burgundy", value: "#800020", note: "ColorHexa archive" },
  { name: "Forest", value: "#455936", note: "Conversion archive" },
  { name: "Dark olive", value: "#556B2F", note: "ColorsWall archive" },
  { name: "Beige", value: "#DDC7A0", note: "Print proof archive" },
] as const;

const THEORY: Record<
  Harmony,
  { label: string; note: string; offsets: number[] }
> = {
  analogous: {
    label: "Analogous",
    note: "Neighbouring hues create continuity with controlled variation.",
    offsets: [-34, -17, 0, 17, 34],
  },
  complementary: {
    label: "Complementary",
    note: "Opposing hues maximise distinction and visual energy.",
    offsets: [0, 180, -20, 160, 200],
  },
  triadic: {
    label: "Triadic",
    note: "Three evenly spaced hues balance variety with stability.",
    offsets: [0, 120, 240, 18, 138],
  },
  split: {
    label: "Split complement",
    note: "A softer high-contrast system with two opposing neighbours.",
    offsets: [0, 150, 210, -18, 18],
  },
};

const RESEARCH_REFERENCES = [
  {
    type: "Archive",
    name: "ColorHexa",
    strength: "Deep single-colour anatomy",
    gap: "Dense tables without a design-system outcome",
  },
  {
    type: "Archive",
    name: "Converting Colors",
    strength: "17 formats, harmony, preview and CSS",
    gap: "Comprehensive, but fragmented and utilitarian",
  },
  {
    type: "Archive",
    name: "Coolors + ColorXS",
    strength: "Discovery, names and broad libraries",
    gap: "Swatches stop before product decisions begin",
  },
  {
    type: "Archive",
    name: "Colornerd / Dunn-Edwards",
    strength: "Large, named commercial paint library",
    gap: "A catalogue rather than an applied digital system",
  },
  {
    type: "Archive",
    name: "Gradient Magic",
    strength: "A large CSS-pattern collection",
    gap: "Inspiration-first; print export loses the gradients",
  },
  {
    type: "Current",
    name: "Feral UI Gradients",
    strength: "Mesh, grain and motion with export-ready output",
    gap: "A focused gradient studio rather than a complete colour system",
  },
  {
    type: "Archive",
    name: "Hex Color Tool + ColorsWall",
    strength: "Quick ramps, saved colours and exports",
    gap: "Channel math is not perceptually uniform",
  },
  {
    type: "Current",
    name: "MDN + W3Schools",
    strength: "Standards coverage and approachable education",
    gap: "Learning is separated from a shippable token workflow",
  },
  {
    type: "Systems",
    name: "Apple, Material, Radix, USWDS",
    strength: "Semantic roles, dynamic modes and accessible scales",
    gap: "Each system optimises for its own ecosystem",
  },
];

const INSPIRATION_SOURCES: Array<{
  category: string;
  name: string;
  note: string;
  href: string;
  accent: string;
  featured?: boolean;
}> = [
  {
    category: "Anatomy",
    name: "ColorHexa",
    note: "Conversions, schemes, tints, shades and vision simulation.",
    href: "https://www.colorhexa.com/",
    accent: "#800020",
  },
  {
    category: "Anatomy",
    name: "Converting Colors",
    note: "A deep, multi-format reference for one colour at a time.",
    href: "https://convertingcolors.com/",
    accent: "#455936",
  },
  {
    category: "Discovery",
    name: "Coolors",
    note: "Fast palette discovery and a broad named-colour library.",
    href: "https://coolors.co/colors",
    accent: "#2457E6",
  },
  {
    category: "Discovery",
    name: "ColorXS",
    note: "Colour search, names, families, conversion and palettes.",
    href: "https://www.colorxs.com/",
    accent: "#7828C8",
  },
  {
    category: "Library",
    name: "Colornerd",
    note: "A large collection of commercial colour-book swatches.",
    href: "https://jpederson.com/colornerd/",
    accent: "#E14C32",
  },
  {
    category: "Library",
    name: "Dunn-Edwards",
    note: "Paint colour tools and the Perfect Palette reference system.",
    href: "https://www.dunnedwards.com/colors/color-tools/",
    accent: "#C6673F",
  },
  {
    category: "Gradients",
    name: "Gradient Magic",
    note: "A gallery of CSS gradients, patterns and textures.",
    href: "https://www.gradientmagic.com/browse",
    accent: "#00A98F",
  },
  {
    category: "Gradients",
    name: "Feral UI Gradients",
    note: "Mesh, grainy and animated gradients with SVG, PNG and MP4 export.",
    href: "https://feralui.dev/gradients",
    accent: "#FF5C8A",
    featured: true,
  },
  {
    category: "Utility",
    name: "HTML Color Codes",
    note: "A direct picker for HEX, RGB, HSL, shades and complements.",
    href: "https://htmlcolorcodes.com/color-picker/",
    accent: "#F1B827",
  },
  {
    category: "Utility",
    name: "ColorsWall",
    note: "Focused shade ramps, palettes and colour-value exports.",
    href: "https://colorswall.com/",
    accent: "#556B2F",
  },
  {
    category: "Learning",
    name: "W3Schools Colors",
    note: "Approachable coverage of colour values, theory and gradients.",
    href: "https://www.w3schools.com/colors/default.asp",
    accent: "#04AA6D",
  },
  {
    category: "Standards",
    name: "MDN CSS Colors",
    note: "Authoritative syntax for modern CSS colour on the web.",
    href: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value",
    accent: "#6D5DFB",
  },
  {
    category: "Systems",
    name: "Apple HIG",
    note: "Semantic, adaptive colour across modes, contrast and Display P3.",
    href: "https://developer.apple.com/design/human-interface-guidelines/color",
    accent: "#6E6E73",
  },
  {
    category: "Systems",
    name: "Material Color Utilities",
    note: "Dynamic schemes, tonal palettes and semantic roles using HCT.",
    href: "https://github.com/material-foundation/material-color-utilities",
    accent: "#6750A4",
  },
  {
    category: "Systems",
    name: "Radix Colors",
    note: "Twelve-step scales mapped clearly to interface jobs.",
    href: "https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale",
    accent: "#8E4EC6",
  },
  {
    category: "Systems",
    name: "U.S. Web Design System",
    note: "Accessible colour grades mapped into role-based tokens.",
    href: "https://designsystem.digital.gov/design-tokens/color/overview/",
    accent: "#005EA8",
  },
  {
    category: "Systems",
    name: "Atlassian Design System",
    note: "Practical semantic tokens for roles, emphasis and interaction.",
    href: "https://atlassian.design/foundations/color-new/",
    accent: "#1868DB",
  },
  {
    category: "Production",
    name: "Tailwind CSS Colors",
    note: "A mainstream production palette expressed in OKLCH.",
    href: "https://tailwindcss.com/docs/colors",
    accent: "#06B6D4",
  },
  {
    category: "Accessibility",
    name: "WCAG 2.2",
    note: "The contrast requirements behind CHROMATIC's inclusive checks.",
    href: "https://www.w3.org/TR/WCAG22/",
    accent: "#C43D16",
  },
];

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

function rgbToHsl({ r, g, b }: RGB): HSL {
  const [red, green, blue] = [r, g, b].map((value) => value / 255);
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  const l = (max + min) / 2;
  let h = 0;
  if (delta) {
    if (max === red) h = ((green - blue) / delta) % 6;
    else if (max === green) h = (blue - red) / delta + 2;
    else h = (red - green) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
  return { h, s: s * 100, l: l * 100 };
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

function oklchToRgb({ l, c, h }: OKLCH): RGB {
  const angle = (h * Math.PI) / 180;
  const a = c * Math.cos(angle);
  const b = c * Math.sin(angle);
  const lRoot = l + 0.3963377774 * a + 0.2158037573 * b;
  const mRoot = l - 0.1055613458 * a - 0.0638541728 * b;
  const sRoot = l - 0.0894841775 * a - 1.291485548 * b;
  const ll = lRoot ** 3;
  const mm = mRoot ** 3;
  const ss = sRoot ** 3;
  return {
    r: linearToSrgb(4.0767416621 * ll - 3.3077115913 * mm + 0.2309699292 * ss),
    g: linearToSrgb(-1.2684380046 * ll + 2.6097574011 * mm - 0.3413193965 * ss),
    b: linearToSrgb(-0.0041960863 * ll - 0.7034186147 * mm + 1.707614701 * ss),
  };
}

function rgbToDisplayP3(rgb: RGB) {
  const r = srgbToLinear(rgb.r);
  const g = srgbToLinear(rgb.g);
  const b = srgbToLinear(rgb.b);
  const x = 0.4124564 * r + 0.3575761 * g + 0.1804375 * b;
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  const z = 0.0193339 * r + 0.119192 * g + 0.9503041 * b;
  const p3Linear = [
    2.4934969 * x - 0.9313836 * y - 0.4027107 * z,
    -0.829489 * x + 1.762664 * y + 0.0236247 * z,
    0.0358458 * x - 0.0761724 * y + 0.9568845 * z,
  ];
  const encode = (channel: number) =>
    channel <= 0.003018
      ? channel * 12.92
      : 1.055 * Math.pow(Math.max(channel, 0), 1 / 2.4) - 0.055;
  return p3Linear.map((channel) => clamp(encode(channel)));
}

function rgbToCmyk({ r, g, b }: RGB): CMYK {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const k = 1 - Math.max(red, green, blue);

  if (k >= 0.9999) return { c: 0, m: 0, y: 0, k: 100 };

  return {
    c: ((1 - red - k) / (1 - k)) * 100,
    m: ((1 - green - k) / (1 - k)) * 100,
    y: ((1 - blue - k) / (1 - k)) * 100,
    k: k * 100,
  };
}

function relativeLuminance(rgb: RGB) {
  const r = srgbToLinear(rgb.r);
  const g = srgbToLinear(rgb.g);
  const b = srgbToLinear(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: RGB, b: RGB) {
  const lighter = Math.max(relativeLuminance(a), relativeLuminance(b));
  const darker = Math.min(relativeLuminance(a), relativeLuminance(b));
  return (lighter + 0.05) / (darker + 0.05);
}

function bestInk(rgb: RGB) {
  const black = contrast(rgb, { r: 0, g: 0, b: 0 });
  const white = contrast(rgb, { r: 255, g: 255, b: 255 });
  return black >= white ? "#000000" : "#FFFFFF";
}

function simulateVision(rgb: RGB, mode: "protan" | "deutan" | "tritan") {
  const matrices = {
    protan: [
      [0.567, 0.433, 0],
      [0.558, 0.442, 0],
      [0, 0.242, 0.758],
    ],
    deutan: [
      [0.625, 0.375, 0],
      [0.7, 0.3, 0],
      [0, 0.3, 0.7],
    ],
    tritan: [
      [0.95, 0.05, 0],
      [0, 0.433, 0.567],
      [0, 0.475, 0.525],
    ],
  };
  const matrix = matrices[mode];
  return {
    r: matrix[0][0] * rgb.r + matrix[0][1] * rgb.g + matrix[0][2] * rgb.b,
    g: matrix[1][0] * rgb.r + matrix[1][1] * rgb.g + matrix[1][2] * rgb.b,
    b: matrix[2][0] * rgb.r + matrix[2][1] * rgb.g + matrix[2][2] * rgb.b,
  };
}

function hueName(hue: number, lightness: number, chroma: number) {
  if (chroma < 0.025) {
    if (lightness > 0.9) return "Paper";
    if (lightness < 0.22) return "Near black";
    return "Neutral";
  }
  const names = [
    "Red", "Orange", "Yellow", "Lime", "Green", "Jade",
    "Cyan", "Azure", "Blue", "Violet", "Magenta", "Rose",
  ];
  return names[Math.round(hue / 30) % 12];
}

function buildContrastOptions(
  background: RGB,
  seed: OKLCH,
  threshold: number,
) {
  const useLightCandidates = bestInk(background) === "#FFFFFF";
  const relationships = [
    { label: "Neutral", offset: 0, chroma: 0 },
    { label: "Complement", offset: 180, chroma: 0.08 },
    { label: "Cool offset", offset: 110, chroma: 0.09 },
    { label: "Warm offset", offset: -70, chroma: 0.09 },
    { label: "Analogous +", offset: 28, chroma: 0.07 },
    { label: "Analogous −", offset: -28, chroma: 0.07 },
    { label: "Triad A", offset: 120, chroma: 0.08 },
    { label: "Triad B", offset: 240, chroma: 0.08 },
  ];
  const lightnesses = useLightCandidates
    ? [0.99, 0.94, 0.9, 0.86, 0.82, 0.96, 0.88, 0.92]
    : [0.07, 0.12, 0.16, 0.2, 0.24, 0.1, 0.18, 0.14];

  const options = [];
  const used = new Set<string>();
  for (const [index, relationship] of relationships.entries()) {
    // Fade toward the higher-contrast endpoint until the rounded hex passes.
    for (let step = 0; step <= 32; step++) {
      const weight = step / 32;
      const hex = rgbToHex(oklchToRgb({
        l: lightnesses[index] * (1 - weight) + (useLightCandidates ? weight : 0),
        c: relationship.chroma * (1 - weight),
        h: (seed.h + relationship.offset + 360) % 360,
      }));
      const ratio = contrast(background, hexToRgb(hex));
      if (ratio >= threshold && !used.has(hex)) {
        used.add(hex);
        options.push({ ...relationship, hex, ratio });
        break;
      }
    }
  }
  return options;
}

const CopyContext = createContext<(value: string, description?: string) => void>(() => {});

function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const copy = useContext(CopyContext);
  return (
    <button
      className="copy-button"
      type="button"
      onClick={() => copy(value, label === "Copy" ? value : "CSS")}
      aria-label={label === "Copy" ? `Copy ${value}` : label}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" stroke="currentColor" strokeWidth="1.8" fill="none">
        <rect x="8" y="8" width="13" height="13" rx="3" />
        <path d="M5 15H4a2 2 0 0 1-2-2V5a3 3 0 0 1 3-3h8a2 2 0 0 1 2 2v1" />
      </svg>
      {label}
    </button>
  );
}

function Metric({
  label,
  value,
  copy,
}: {
  label: string;
  value: string;
  copy?: string;
}) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
      {copy ? <CopyButton value={copy} /> : null}
    </div>
  );
}

const appearances = ["system", "light", "dark"] as const;
type Appearance = typeof appearances[number];

function AppearancePicker() {
  const [mode, setMode] = useState<Appearance>("system");
  useEffect(() => {
    const initial = document.documentElement.dataset.appearance;
    if (initial === "light" || initial === "dark") setMode(initial);
  }, []);

  function selectMode(next: Appearance) {
    setMode(next);
    const root = document.documentElement;
    if (next === "system") delete root.dataset.appearance;
    else root.dataset.appearance = next;
    try {
      if (next === "system") localStorage.removeItem("chromatic.appearance");
      else localStorage.setItem("chromatic.appearance", next);
    } catch {
      // Still apply the selection for this page when storage is unavailable.
    }
  }

  return (
    <fieldset className="appearance">
      <legend className="sr-only">Appearance</legend>
      {appearances.map(option => {
        const label = option === "system" ? "Use system appearance" : option === "light" ? "Light mode" : "Dark mode";
        return (
          <label key={option} title={label}>
            <input type="radio" name="appearance" value={option} aria-label={label}
              checked={mode === option} onChange={() => selectMode(option)} />
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {option === "system" ? (
                <><rect x="2" y="4" width="20" height="14" rx="3" /><path d="M12 18v3m-4 0h8" /></>
              ) : option === "light" ? (
                <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>
              ) : (
                <path d="M20.9 14.1A9.2 9.2 0 0 1 9.9 3.1a9.1 9.1 0 1 0 11 11Z" />
              )}
            </svg>
          </label>
        );
      })}
    </fieldset>
  );
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [notice, setNotice] = useState("");
  const timer = useRef<number | undefined>(undefined);
  function notify(message: string) {
    window.clearTimeout(timer.current);
    setNotice(message);
    timer.current = window.setTimeout(() => setNotice(""), 2100);
  }
  async function copy(value: string, description = value) {
    try {
      await navigator.clipboard.writeText(value);
      notify(`Copied ${description}`);
    } catch {
      notify("Couldn’t copy. Check clipboard permissions.");
    }
  }
  const [hex, setHex] = useState(DEFAULT_SEED);
  const [draft, setDraft] = useState(DEFAULT_SEED);
  const [harmony, setHarmony] = useState<Harmony>("split");
  const [context, setContext] = useState<Context>("interface");
  const [showResearch, setShowResearch] = useState(false);
  const [showContrastOptions, setShowContrastOptions] = useState(false);
  const [contrastLevel, setContrastLevel] = useState<ContrastLevel>("text");

  const data = useMemo(() => {
    const seed = normalizeHex(hex) ?? DEFAULT_SEED;
    const rgb = hexToRgb(seed);
    const hsl = rgbToHsl(rgb);
    const oklch = rgbToOklch(rgb);
    const value = Math.max(rgb.r, rgb.g, rgb.b);
    const radius = value ? 50 * (1 - Math.min(rgb.r, rgb.g, rgb.b) / value) : 0;
    const angle = hsl.h * Math.PI / 180;
    const wheel = {
      x: 50 + radius * Math.sin(angle),
      y: 50 - radius * Math.cos(angle),
      brightness: value / 255,
      saturation: radius * 2,
    };
    const p3 = rgbToDisplayP3(rgb);
    const cmyk = rgbToCmyk(rgb);
    const name = hueName(hsl.h, oklch.l, oklch.c);
    const toneLevels = [0.97, 0.93, 0.85, 0.75, 0.65, 0.55, 0.45, 0.35, 0.25, 0.17];
    const scale = toneLevels.map((lightness, index) => {
      const edge = Math.min(lightness, 1 - lightness) * 2;
      const chroma = Math.min(oklch.c * (0.35 + edge * 0.8), 0.22);
      return {
        step: [50, 100, 200, 300, 400, 500, 600, 700, 800, 900][index],
        hex: rgbToHex(oklchToRgb({ l: lightness, c: chroma, h: oklch.h })),
        l: lightness,
      };
    });
    const harmonyColors = THEORY[harmony].offsets.map((offset, index) => {
      if (offset === 0) return seed;
      const lightness = clamp(oklch.l + (index % 2 ? 0.09 : -0.06), 0.28, 0.84);
      return rgbToHex(
        oklchToRgb({
          l: lightness,
          c: Math.min(oklch.c * 0.86, 0.2),
          h: (oklch.h + offset + 360) % 360,
        }),
      );
    });
    const whiteRatio = contrast(rgb, { r: 255, g: 255, b: 255 });
    const blackRatio = contrast(rgb, { r: 0, g: 0, b: 0 });
    const contrastThreshold = contrastLevel === "text" ? 4.5 : 3;
    const contrastOptions = buildContrastOptions(
      rgb,
      oklch,
      contrastThreshold,
    );
    const ink = bestInk(rgb);
    const tokens = {
      canvas: scale[0].hex,
      surface: "#FFFFFF",
      primary: seed,
      onPrimary: ink,
      text: scale[9].hex,
      textMuted: scale[7].hex,
      border: scale[2].hex,
      subtle: scale[1].hex,
      accent: harmonyColors[1],
      accentAlt: harmonyColors[2],
    };
    const css = `:root {
  /* sRGB fallbacks */
  --colour-canvas: ${tokens.canvas};
  --colour-surface: ${tokens.surface};
  --colour-primary: ${seed};
  --colour-on-primary: ${tokens.onPrimary};
  --colour-text: ${tokens.text};
  --colour-text-muted: ${tokens.textMuted};
  --colour-border: ${tokens.border};
  --colour-accent: ${tokens.accent};

  /* perceptual source */
  --seed: oklch(${(oklch.l * 100).toFixed(1)}% ${oklch.c.toFixed(3)} ${oklch.h.toFixed(1)});
  --primary-hover: color-mix(in oklch, var(--seed), black 12%);
  --primary-soft: color-mix(in oklch, var(--seed), white 86%);
  --adaptive-ink: contrast-color(var(--seed));
  color-scheme: light dark;
}

@supports (color: color(display-p3 1 1 1)) {
  :root { --seed-p3: color(display-p3 ${p3.map((v) => v.toFixed(3)).join(" ")}); }
}

.surface {
  background: light-dark(var(--colour-surface), ${scale[9].hex});
  color: light-dark(var(--colour-text), ${scale[0].hex});
}`;
    return {
      seed,
      rgb,
      wheel,
      hsl,
      oklch,
      p3,
      cmyk,
      name,
      scale,
      harmonyColors,
      whiteRatio,
      blackRatio,
      contrastOptions,
      contrastThreshold,
      ink,
      tokens,
      css,
    };
  }, [hex, harmony, contrastLevel]);

  const commitDraft = () => {
    const normalized = normalizeHex(draft);
    if (normalized) {
      setHex(normalized);
      setDraft(normalized);
    } else {
      setDraft(data.seed);
      notify("Use a three- or six-digit hex code.");
    }
  };

  return (
    <CopyContext.Provider value={copy}>
      <main id="top" style={{ "--seed": data.seed } as React.CSSProperties}>
        <div role="status" className="notice">{notice}</div>
        <header className="site-header"
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
          }}
          onKeyDown={event => {
            if (event.key === "Escape" && menuOpen) {
              setMenuOpen(false);
              menuButton.current?.focus();
            }
          }}
        >
          <a className="brand" href="#top" aria-label="Chromatic home">
            <span className="brand-mark" aria-hidden="true" />
            Chromatic
          </a>
          <button ref={menuButton} className="mobile-menu" type="button"
            aria-expanded={menuOpen} aria-controls="navigation"
            onClick={() => setMenuOpen(open => !open)}>
            {menuOpen ? "Close" : "Menu"}
          </button>
          <nav id="navigation" aria-label="Main navigation" className={menuOpen ? "expanded" : ""}
            onClick={() => setMenuOpen(false)}>
            <a href="#lab">Lab</a>
            <a href="#system">System</a>
            <a href="#harmony">Harmony</a>
            <a href="#contrast">Contrast</a>
            <a href="#export">CSS</a>
            <a href="#research">Research</a>
            <a href="#sources">Sources</a>
          </nav>
          <div className="toolbar-actions" onClick={() => setMenuOpen(false)}>
            <label className="toolbar-seed" title={data.seed}>
              <i /><span>{data.seed}</span>
              <input type="color" value={data.seed} aria-label="Change colour anywhere"
                onChange={event => {
                  setHex(event.target.value.toUpperCase());
                  setDraft(event.target.value.toUpperCase());
                }} />
            </label>
            <AppearancePicker />
          </div>
        </header>

        <section className="hero">
          <div className="hero-copy">
            <h1>
              From a swatch
              <br />
              <em>to a system.</em>
            </h1>
            <p className="hero-lede">
              Pick a colour to build a palette, check contrast and copy the CSS for your interface.
            </p>
            <div className="seed-controller" aria-label="Seed colour controls">
              <label className="color-well">
                <input
                  type="color"
                  value={data.seed}
                  onChange={(event) => {
                    const value = event.target.value.toUpperCase();
                    setHex(value);
                    setDraft(value);
                  }}
                  aria-label="Choose a seed colour"
                />
                <span aria-hidden="true">+</span>
              </label>
              <label className="hex-field">
                <span>Seed colour</span>
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onBlur={commitDraft}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") commitDraft();
                    if (event.key === "Escape") setDraft(data.seed);
                  }}
                  spellCheck={false}
                  aria-label="Seed colour hex value"
                />
              </label>
              <CopyButton value={data.seed} />
            </div>
            <div className="archive-strip" aria-label="Archive colour seeds">
              <span className="archive-label">Try a sample</span>
              {ARCHIVE_SEEDS.map((seed) => (
                <button
                  className={data.seed === seed.value ? "active" : ""}
                  key={seed.value}
                  type="button"
                  onClick={() => {
                    setHex(seed.value);
                    setDraft(seed.value);
                  }}
                  title={`${seed.note} · ${seed.value}`}
                  aria-pressed={data.seed === seed.value}
                >
                  <i style={{ backgroundColor: seed.value }} />
                  <span>{seed.name}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="hero-color" style={{ color: data.ink }}>
            <div className="hero-color-top">
              <span>Live preview</span>
              <span>{data.name}{data.oklch.c > 0 && ` · ${Math.round(data.hsl.h)}°`}</span>
            </div>
            <div className="hero-glyph" aria-hidden="true">Aa</div>
            <div className="hero-color-bottom">
              <span>{data.seed}</span>
              <a href="#contrast">Contrast {Math.max(data.whiteRatio, data.blackRatio).toFixed(2)}:1</a>
            </div>
            <div className="hero-scale" aria-hidden="true">
              {data.scale.map(tone => <i key={tone.step} style={{ backgroundColor: tone.hex }} />)}
            </div>
          </div>
        </section>

        <section className="section colour-dna" id="lab">
          <div className="section-heading">
            <div>
              <h2>Colour values</h2>
            </div>
            <p>
              Copy a value for your design or stylesheet. The wheel shows hue and saturation at the selected brightness.
            </p>
          </div>

          <div className="dna-grid">
            <div className="metrics-panel">
              <Metric label="HEX / sRGB" value={data.seed} copy={data.seed} />
              <Metric
                label="RGB"
                value={`${Math.round(data.rgb.r)}  ${Math.round(data.rgb.g)}  ${Math.round(data.rgb.b)}`}
                copy={`rgb(${Math.round(data.rgb.r)} ${Math.round(data.rgb.g)} ${Math.round(data.rgb.b)})`}
              />
              <Metric
                label="HSL"
                value={`${data.hsl.h.toFixed(0)}°  ${data.hsl.s.toFixed(0)}%  ${data.hsl.l.toFixed(0)}%`}
                copy={`hsl(${data.hsl.h.toFixed(0)} ${data.hsl.s.toFixed(0)}% ${data.hsl.l.toFixed(0)}%)`}
              />
              <Metric
                label="OKLCH"
                value={`${(data.oklch.l * 100).toFixed(1)}%  ${data.oklch.c.toFixed(3)}  ${data.oklch.h.toFixed(1)}°`}
                copy={`oklch(${(data.oklch.l * 100).toFixed(1)}% ${data.oklch.c.toFixed(3)} ${data.oklch.h.toFixed(1)})`}
              />
              <Metric
                label="Display P3"
                value={data.p3.map((v) => v.toFixed(3)).join("  ")}
                copy={`color(display-p3 ${data.p3.map((v) => v.toFixed(3)).join(" ")})`}
              />
              <Metric
                label="CMYK (est.)"
                value={`C ${data.cmyk.c.toFixed(0)}%  M ${data.cmyk.m.toFixed(0)}%  Y ${data.cmyk.y.toFixed(0)}%  K ${data.cmyk.k.toFixed(0)}%`}
                copy={`C${data.cmyk.c.toFixed(0)} M${data.cmyk.m.toFixed(0)} Y${data.cmyk.y.toFixed(0)} K${data.cmyk.k.toFixed(0)}`}
              />
              <p className="conversion-note">
                CMYK is an estimate. Final press
                values depend on the ICC profile, ink, paper, and printing process.
              </p>
            </div>
            <div className="gamut-panel">
              <div className="gamut-visual" role="img" aria-label={`HSV wheel for ${data.seed}`}>
                <div className="wheel-shade" style={{ opacity: Number((1 - data.wheel.brightness).toFixed(4)) }} />
                <div className="gamut-cursor" style={{
                  left: `${data.wheel.x.toFixed(2)}%`, top: `${data.wheel.y.toFixed(2)}%`,
                }} />
              </div>
              <div className="gamut-legend">
                <strong>{data.name}</strong>
                <span>{data.oklch.c ? `Hue ${Math.round(data.hsl.h)}° · ` : ""}Saturation {Math.round(data.wheel.saturation)}% · Value {Math.round(data.wheel.brightness * 100)}%</span>
              </div>
            </div>
          </div>
        </section>

        <section className="section tone-section" id="system">
          <div className="section-heading inverse">
            <div>
              <h2>Tone scale</h2>
            </div>
            <p>
              Select a swatch to copy its hex code. Each step uses a different OKLCH lightness, with less chroma near white and black.
            </p>
          </div>
          <div className="tone-ramp">
            {data.scale.map((tone) => (
              <button
                key={tone.step}
                type="button"
                style={{ backgroundColor: tone.hex, color: bestInk(hexToRgb(tone.hex)) }}
                onClick={() => copy(tone.hex)}
                aria-label={`Copy tone ${tone.step}, ${tone.hex}`}
              >
                <span>Tone {tone.step}</span>
                <strong>{tone.hex}</strong>
                <small>Lightness {Math.round(tone.l * 100)}%</small>
              </button>
            ))}
          </div>
        </section>

        <section className="section roles-section">
          <div className="section-heading">
            <div>
              <h2>Interface colours</h2>
            </div>
            <p>
              See your colours in a sample dashboard. Copy individual CSS variables for text, backgrounds and accents.
            </p>
          </div>

          <div className="role-board">
            <div className="role-preview" style={{ backgroundColor: data.tokens.canvas }}>
              <div className="preview-nav" style={{ color: data.tokens.text }}>
                <strong>Northstar</strong>
                <span>Overview</span>
                <span>Signals</span>
                <span className="example-action" style={{ backgroundColor: data.tokens.primary, color: data.tokens.onPrimary }}>
                  New report
                </span>
              </div>
              <div className="preview-layout">
                <aside style={{ backgroundColor: data.tokens.subtle, color: data.tokens.textMuted }}>
                  <span className="selected" style={{ backgroundColor: data.tokens.primary, color: data.tokens.onPrimary }}>
                    Dashboard
                  </span>
                  <span>Activity</span>
                  <span>Collections</span>
                  <span>Settings</span>
                </aside>
                <div className="preview-content" style={{ color: data.tokens.text }}>
                  <p>MONDAY / 09:41</p>
                  <h3>Good morning, Kyle.</h3>
                  <div className="preview-cards">
                    <article style={{ backgroundColor: data.tokens.surface, borderColor: data.tokens.border }}>
                      <span>Active systems</span>
                      <strong>24</strong>
                      <i style={{ backgroundColor: data.tokens.primary }} />
                    </article>
                    <article style={{ backgroundColor: data.tokens.surface, borderColor: data.tokens.border }}>
                      <span>Contrast health</span>
                      <strong>96%</strong>
                      <i style={{ backgroundColor: data.tokens.accent }} />
                    </article>
                  </div>
                  <div className="mini-chart" aria-label="Decorative performance chart">
                    {[43, 62, 52, 78, 68, 92, 84, 100].map((height, index) => (
                      <i
                        key={index}
                        style={{
                          height: `${height}%`,
                          backgroundColor: index === 7 ? data.tokens.accent : data.tokens.primary,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="token-list">
              {[
                ["canvas", data.tokens.canvas],
                ["surface", data.tokens.surface],
                ["primary", data.tokens.primary],
                ["on-primary", data.tokens.onPrimary],
                ["text", data.tokens.text],
                ["text-muted", data.tokens.textMuted],
                ["border", data.tokens.border],
                ["accent", data.tokens.accent],
              ].map(([name, value]) => (
                <div className="token-row" key={name}>
                  <i style={{ backgroundColor: value }} />
                  <span>--colour-{name}</span>
                  <code>{value}</code>
                  <CopyButton value={`--colour-${name}: ${value};`} />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section harmony-section" id="harmony">
          <div className="harmony-copy">
            <h2>Colour harmonies</h2>
            <p>{THEORY[harmony].note}</p>
            <div className="segmented" aria-label="Harmony model">
              {(Object.keys(THEORY) as Harmony[]).map((key) => (
                <button
                  key={key}
                  aria-pressed={key === harmony}
                  className={key === harmony ? "active" : ""}
                  type="button"
                  onClick={() => setHarmony(key)}
                >
                  {THEORY[key].label}
                </button>
              ))}
            </div>
          </div>
          <div className="harmony-field">
            {data.harmonyColors.map((colour, index) => (
              <button
                key={`${colour}-${index}`}
                type="button"
                style={{ backgroundColor: colour, color: bestInk(hexToRgb(colour)) }}
                onClick={() => copy(colour)}
                aria-label={`Copy harmony colour ${colour}`}
              >
                <strong>{colour}</strong>
                <small>
                  {THEORY[harmony].offsets[index] === 0 ? "Seed" : `${THEORY[harmony].offsets[index]}°`}
                </small>
              </button>
            ))}
          </div>
        </section>

        <section className="section context-section">
          <div className="section-heading">
            <div>
              <h2>In context</h2>
            </div>
            <p>
              Compare the same palette across four applications, from a digital interface to printed packaging.
            </p>
          </div>
          <div className="context-tabs" role="group" aria-label="Preview context">
            {(["interface", "editorial", "packaging", "data"] as Context[]).map((item) => (
              <button
                aria-pressed={context === item}
                className={context === item ? "active" : ""}
                key={item}
                type="button"
                onClick={() => setContext(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <div className={`context-canvas context-${context}`} style={{ backgroundColor: data.tokens.canvas }}>
            {context === "interface" ? (
              <div className="context-interface" style={{ color: data.tokens.text }}>
                <span className="context-kicker">ACCOUNT / 04</span>
                <h3>Make the next<br />decision visible.</h3>
                <span className="example-action" style={{ backgroundColor: data.tokens.primary, color: data.tokens.onPrimary }}>
                  Begin review
                </span>
                <div className="context-panel" style={{ backgroundColor: data.tokens.surface, borderColor: data.tokens.border }}>
                  <span>Readiness score</span>
                  <strong>8.6</strong>
                  <i style={{ backgroundColor: data.tokens.accent }} />
                </div>
              </div>
            ) : null}
            {context === "editorial" ? (
              <div className="context-editorial" style={{ color: data.tokens.text }}>
                <span>FIELD NOTES / ISSUE 07</span>
                <h3>The intelligence<br />of colour.</h3>
                <p>
                  Meaning happens between the measured value, the material,
                  the surrounding light, and the person looking.
                </p>
                <i style={{ backgroundColor: data.tokens.primary }} />
              </div>
            ) : null}
            {context === "packaging" ? (
              <div className="context-packaging">
                <div className="package-card" style={{ backgroundColor: data.tokens.primary, color: data.tokens.onPrimary }}>
                  <small>KDR / STUDY 04</small>
                  <strong>{data.name}</strong>
                  <span>Chromatic field notes<br />Volume one</span>
                  <b>◌</b>
                </div>
                <div className="package-card offset" style={{ backgroundColor: data.tokens.accent, color: bestInk(hexToRgb(data.tokens.accent)) }}>
                  <small>COLOUR / CONTEXT</small>
                  <strong>{data.oklch.c ? `${Math.round(data.hsl.h)}°` : data.seed}</strong>
                  <span>Designed in Toronto<br />2026</span>
                  <b>+</b>
                </div>
              </div>
            ) : null}
            {context === "data" ? (
              <div className="context-data" style={{ color: data.tokens.text }}>
                <div>
                  <span>SIGNAL QUALITY</span>
                  <strong>84.7</strong>
                  <small>+12.4% period over period</small>
                </div>
                <div className="data-bars">
                  {data.harmonyColors.concat(data.scale.slice(3, 8).map((tone) => tone.hex)).map((colour, index) => (
                    <i key={`${colour}-${index}`} style={{ height: `${25 + ((index * 17) % 68)}%`, background: colour }} />
                  ))}
                </div>
                <p>
                  <i style={{ backgroundColor: data.tokens.primary }} /> Direct
                  <i style={{ backgroundColor: data.tokens.accent }} /> Organic
                  <i style={{ backgroundColor: data.tokens.accentAlt }} /> Referral
                </p>
              </div>
            ) : null}
          </div>
        </section>

        <section className="section access-section" id="contrast">
          <div className="access-heading">
            <h2>Contrast checker</h2>
          </div>
          <div className="contrast-grid">
            {[
              { label: "White", colour: "#FFFFFF", ratio: data.whiteRatio },
              { label: "Black", colour: "#000000", ratio: data.blackRatio },
            ].map(({ label, colour, ratio }) => (
              <div className="contrast-card" key={label} style={{ backgroundColor: data.seed, color: data.ink }}>
                <span>{label} on {data.seed}</span>
                <strong>{ratio.toFixed(2)}:1</strong>
                <p>{ratio >= 4.5 ? "AA normal text" : ratio >= 3 ? "AA large text only" : "Below AA"}</p>
                <b aria-hidden="true" style={{ color: colour }}>Aa</b>
              </div>
            ))}
          </div>
          <div className="contrast-explorer">
            <div>
              <span>Foreground colours</span>
              <p>
                Choose a contrast target, then select a colour to copy its hex code.
              </p>
            </div>
            <div className="contrast-level" aria-label="Contrast target">
              <button
                type="button"
                aria-pressed={contrastLevel === "text"}
                className={contrastLevel === "text" ? "active" : ""}
                onClick={() => setContrastLevel("text")}
              >
                AA text · 4.5:1
              </button>
              <button
                type="button"
                aria-pressed={contrastLevel === "large"}
                className={contrastLevel === "large" ? "active" : ""}
                onClick={() => setContrastLevel("large")}
              >
                Large / UI · 3:1
              </button>
            </div>
            <button
              type="button"
              className="contrast-toggle"
              onClick={() => setShowContrastOptions((value) => !value)}
              aria-expanded={showContrastOptions}
            >
              {showContrastOptions ? "Hide colours" : "See more colours"}
              <span>{showContrastOptions ? "−" : "+"}</span>
            </button>
          </div>
          {showContrastOptions ? (
            <div className="contrast-options">
              {data.contrastOptions.map((candidate) => (
                <button
                  type="button"
                  key={`${candidate.label}-${candidate.hex}`}
                  style={{ backgroundColor: data.seed, color: candidate.hex }}
                  onClick={() => copy(candidate.hex)}
                  aria-label={`Copy ${candidate.label} contrast colour ${candidate.hex}`}
                >
                  <span>
                    {candidate.label}
                    <small>PASS {data.contrastThreshold}:1</small>
                  </span>
                  <strong>Aa</strong>
                  <span>
                    {candidate.hex}
                    <small>{candidate.ratio.toFixed(2)}:1</small>
                  </span>
                </button>
              ))}
            </div>
          ) : null}
          <div className="vision-grid">
            {[
              ["Typical vision", data.rgb],
              ["Protan preview", simulateVision(data.rgb, "protan")],
              ["Deutan preview", simulateVision(data.rgb, "deutan")],
              ["Tritan preview", simulateVision(data.rgb, "tritan")],
            ].map(([name, value]) => {
              const colour = rgbToHex(value as RGB);
              return (
                <div key={name as string}>
                  <i style={{ backgroundColor: colour }} />
                  <span>{name as string}</span>
                  <code>{colour}</code>
                </div>
              );
            })}
          </div>
          <p className="access-note">
            Colour vision previews are approximate. Check your design with people who use it.
          </p>
        </section>

        <section className="section code-section" id="export">
          <div className="code-copy">
            <h2>Export CSS</h2>
            <p>
              Copy the complete stylesheet with sRGB values, OKLCH, Display P3 and light and dark surfaces.
            </p>
            <CopyButton value={data.css} label="Copy all CSS" />
          </div>
          <pre aria-label="Generated CSS">
            <code>{data.css}</code>
          </pre>
        </section>

        <section className="section research-section" id="research">
          <div className="research-intro">
            <h2>Design research</h2>
            <p>
              This comparison draws on eleven PDFs, colour tools and design systems. It follows the steps from a single swatch to working CSS.
            </p>
            <button
              type="button"
              className="research-toggle"
              onClick={() => setShowResearch((value) => !value)}
              aria-expanded={showResearch}
            >
              {showResearch ? "Hide findings" : "Show findings"} <span>{showResearch ? "−" : "+"}</span>
            </button>
          </div>
          <div className="research-table" hidden={!showResearch}>
            {RESEARCH_REFERENCES.map((reference, index) => (
              <article key={reference.name}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <small>{reference.type}</small>
                  <h3>{reference.name}</h3>
                </div>
                <p><strong>Excels:</strong> {reference.strength}</p>
                <p><strong>Opportunity:</strong> {reference.gap}</p>
              </article>
            ))}

          </div>
        </section>

        <section className="section sources-section" id="sources">
          <div className="sources-heading">
            <div>
              <h2>Sources</h2>
            </div>
            <p>
              Explore the colour libraries, developer tools and accessibility standards behind Chromatic.
            </p>
          </div>
          <div className="source-grid">
            {INSPIRATION_SOURCES.map((source) => (
              <a
                className={`source-card ${source.featured ? "featured" : ""}`}
                href={source.href}
                key={source.name}
                rel="noreferrer"
                style={{ "--source-accent": source.accent } as React.CSSProperties}
                target="_blank"
              >
                <small>{source.category}</small>
                <h3>{source.name}</h3>
                <p>{source.note}</p>
              </a>
            ))}
          </div>
          <p className="sources-note">
            Each link opens the original publisher in a new tab.
          </p>
        </section>

        <footer>
          <div>
            <span className="brand-mark" aria-hidden="true" />
            <p>
              CHROMATIC
              <small><a href="https://kyledrobinson.com">Kyle D. Robinson</a></small>
            </p>
          </div>
          <p>
            Proudly Canadian · Designed in Toronto / 2026
          </p>
          <a href="#top">Back to top</a>
        </footer>
      </main>
    </CopyContext.Provider>
  );
}
