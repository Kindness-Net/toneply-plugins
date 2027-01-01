import assert from "node:assert/strict";
import { archiveName } from "./catalog.mjs";

const contents = "https://api.github.com/repos/Kindness-Net/toneply-plugins/contents/sources/";
const raw = "https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/sources/";

// Verify each channel independently. Automatic fallback would hide
// propagation delays and outages during release checks.
export async function download(channel, name, limit, request = fetch) {
  assert.ok(channel === "contents" || channel === "raw", "Unknown download channel");
  assert.ok(name === "index.tpr" || name === archiveName || /^packages\/[0-9a-f]{64}\.nshpkg$/.test(name),
    "Unexpected registry path");
  const useAPI = channel === "contents";
  const url = useAPI ? contents + name + "?ref=main" : raw + name;
  const response = await request(url, {
    headers: useAPI ? { Accept: "application/vnd.github.raw+json" } : undefined,
    redirect: "error", credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(30000),
  });
  try {
    assert.ok(!response.redirected && (!response.url || response.url === url), "Unexpected redirect");
    assert.ok(response.status === 200 && response.body, "Failed GET " + name + " (" + response.status + ")");
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.byteLength;
      assert.ok(size <= limit, "Oversized download " + name);
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  } finally {
    if (response.body && !response.body.locked) await response.body.cancel().catch(() => {});
  }
}
