import assert from "node:assert/strict";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("renders the appearance picker with system selected by default", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html[^>]*lang="en-CA"/);
  assert.match(html, /<legend[^>]*>Appearance<\/legend>/);
  const options = html.match(/<input[^>]*name="appearance"[^>]*>/g) ?? [];
  assert.equal(options.length, 3);
  for (const value of ["system", "light", "dark"]) {
    const input = options.find(option => option.includes(`value="${value}"`));
    assert.ok(input);
    assert.match(input, /type="radio"/);
    assert.equal(input.includes("checked"), value === "system");
  }
});
