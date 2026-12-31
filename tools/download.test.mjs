import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { archiveName, packageName, readIndex } from "./catalog.mjs";
import { download } from "./download.mjs";

const index = readFileSync(new URL("../v1/index.tpr", import.meta.url));
const pkg = packageName(readIndex(index)[0].sha256);
for (const channel of ["contents", "raw"]) {
  test(channel + " serves only the fixed repository and sends no credentials", async () => {
    for (const name of ["index.tpr", pkg, archiveName]) {
      const expected = readFileSync(new URL("../v1/" + name, import.meta.url));
      const bytes = await download(channel, name, expected.length, async (url, options) => {
        assert.equal(options.credentials, "omit");
        assert.equal(options.redirect, "error");
        assert.ok(options.signal instanceof AbortSignal);
        if (channel === "contents") {
          assert.equal(url, "https://api.github.com/repos/Kindness-Net/toneply-plugins/contents/v1/" + name + "?ref=main");
          assert.deepEqual(options.headers, { Accept: "application/vnd.github.raw+json" });
        } else {
          assert.equal(url, "https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/v1/" + name);
          assert.equal(options.headers, undefined);
        }
        return new Response(expected);
      });
      assert.ok(bytes.equals(expected));
    }
  });
}

test("invalid endpoints and paths are rejected before any request", async () => {
  let count = 0;
  const fail = () => { ++count; throw new Error("unexpected request"); };
  for (const name of ["../index.tpr", "https://example.invalid/file", pkg + "?ref=other", pkg.toUpperCase()]) {
    await assert.rejects(download("raw", name, 1, fail), /Unexpected registry path/);
  }
  await assert.rejects(download("other", "index.tpr", 1, fail), /Unknown download channel/);
  assert.equal(count, 0);
});

test("release verification surfaces redirects, rate limits and stream overruns without retrying", async () => {
  let count = 0;
  for (const status of [302, 403, 404, 429, 500]) {
    const response = new Response("error", { status });
    await assert.rejects(download("contents", "index.tpr", index.length, async () => {
      ++count;
      return response;
    }), /Failed GET/);
    assert.equal(response.bodyUsed, true);
  }
  assert.equal(count, 5);
  const body = new ReadableStream({
    start(c) { c.enqueue(index); c.enqueue(Uint8Array.of(1)); c.close(); },
  });
  await assert.rejects(download("raw", "index.tpr", index.length, async () => new Response(body)), /Oversized/);
  await assert.rejects(download("raw", "index.tpr", index.length, async () => ({
    redirected: true, body: null,
  })), /Unexpected redirect/);
});
