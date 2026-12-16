import { writeFile } from "node:fs/promises";
import worker from "../dist/server/index.js";

const response = await worker.fetch(
  new Request("https://shimm3r.com/", {
    headers: { accept: "text/html", host: "shimm3r.com" },
  }),
  { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
  { waitUntil() {}, passThroughOnException() {} },
);

if (!response.ok) throw new Error(`Static rendering failed: ${response.status}`);
const html = await response.text();
if (!html.includes("CHROMATIC")) throw new Error("Rendered page is missing the Chromatic marker");
await writeFile(new URL("../dist/client/index.html", import.meta.url), html);
