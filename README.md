# Chromatic

A Canadian colour tool by Kyle D. Robinson. Start with a hex value or the colour picker, explore a tone scale and harmonies, check text contrast, and export CSS custom properties.

## Run locally

Use Node.js 22.13 or later and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by the development server. Run `npm run build` for a production build.

## Project guide

- `app/page.tsx` contains the colour conversions, palette generation, previews and export controls.
- `app/globals.css` defines the responsive layout and appearance.
- `app/layout.tsx` sets Canadian English and the page metadata.

The repository includes a neutral hosting configuration for local development. The hosted project's private settings and original reference documents are excluded.

CMYK values are estimates. Use the printer's ICC profile for final press values. The colour vision simulations are approximate.
