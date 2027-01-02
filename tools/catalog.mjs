// Read and verify the signed envelope without loading extension code.
import assert from "node:assert/strict";
import { createHash, createPublicKey, verify } from "node:crypto";

export const archiveName = "Toneply-Plugins.toneplyrepo";
export const maxArchive = 16 * 1024 * 1024;
export const maxPackage = 2 * 1024 * 1024;
const maxJSON = 256 * 1024;
export const maxIndex = 72 + maxJSON;
const host = "io.github.kiritoxdone.toneply";
const runtime = "sources";
const minBuild = 2;
// Public verification material pinned by Toneply 0.1.0 (src/repositoryKey.ts and nsh.json).
const publicKey = createPublicKey({
  type: "spki", format: "der",
  key: Buffer.from("MCowBQYDK2VwAyEAjw6XLFmnSxbPhT4LmwycfpNg/KDb2gwD6JEXGkBxMDg=", "base64"),
});
export const nshPublicRoot = "gKpxWekeTzC8NlCYKo9PLlnAAJbAroTdi6LoSQdIUO8=";
const reserved = new Set(["local", "toneply", "file", "blob", "data", "http", "https", "nsh", "constructor", "prototype"]);
const uint = (n, max) => Number.isSafeInteger(n) && n > 0 && n <= max;
const text = (s, max) => typeof s === "string" && s.trim().length > 0 && s.length <= max &&
  !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(s);
const json = bytes => JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
export const digest = bytes => createHash("sha256").update(bytes).digest("hex");

function wildcardHTTPSRule(rule) {
  if (!rule || typeof rule !== "object" || Array.isArray(rule) || rule.host !== "*") return false;
  if (rule.scheme !== undefined && rule.schemes !== undefined) return false;
  if (rule.pathPrefix !== undefined || rule.pathPrefixes !== undefined) return false;
  const keys = Object.keys(rule);
  if (!keys.every(k => k === "host" || k === "methods" || k === "scheme" || k === "schemes" || k === "port")) return false;
  if (!Array.isArray(rule.methods) || rule.methods.length !== 3 ||
      rule.methods[0] !== "GET" || rule.methods[1] !== "HEAD" || rule.methods[2] !== "POST") return false;
  const schemes = rule.schemes !== undefined ? rule.schemes : rule.scheme !== undefined ? [rule.scheme] : [];
  if (!Array.isArray(schemes) || schemes.length !== 1 || schemes[0] !== "https") return false;
  return rule.port === 443;
}

function checkBuild(build) {
  assert.ok(uint(build, 0xffffffff) && build >= minBuild, "Expected source build >= " + minBuild);
}

export function packageName(hash) {
  assert.equal(typeof hash, "string");
  assert.match(hash, /^[a-f0-9]{64}$/, "Invalid package digest");
  return "packages/" + hash + ".nshpkg";
}

function indexEnd(bytes) {
  assert.ok(bytes.length >= 73 && bytes.toString("latin1", 0, 4) === "TPR1", "Invalid TPR1 envelope");
  const length = bytes.readUInt32LE(4);
  assert.ok(uint(length, maxJSON) && length + 72 <= bytes.length, "Invalid index length");
  return length + 72;
}

// The CLI always uses the pinned exports. Tests can exercise the same envelope
// with an ephemeral public key without changing the CLI's trust root.
export function catalogReader(key) {
  return {
    readIndex: bytes => verifyIndex(bytes, key),
    splitArchive: bytes => unpack(bytes, key),
  };
}
export const { readIndex, splitArchive } = catalogReader(publicKey);

function verifyIndex(bytes, key) {
  assert.equal(indexEnd(bytes), bytes.length, "Unexpected bytes after signed index");
  const body = bytes.subarray(72);
  assert.ok(verify(null, body, key, bytes.subarray(8, 72)), "Invalid catalog signature");
  const index = json(body);
  assert.equal(index.format, "toneply.repository.v1");
  assert.equal(index.host, host);
  assert.equal(index.runtime, runtime, "Incompatible catalog: expected runtime 'sources'");
  assert.ok(Array.isArray(index.entries) && uint(index.entries.length, 64), "Invalid entry count");
  const seen = new Set();
  let size = bytes.length;
  for (const item of index.entries) {
    assert.ok(text(item.key, 32) && /^[a-z][a-z0-9]*$/.test(item.key) && !reserved.has(item.key)
      && !seen.has(item.key), "Invalid or duplicate source key");
    seen.add(item.key);
    assert.ok(text(item.name, 32) && text(item.summary, 100), "Invalid display metadata");
    assert.ok(["native", "catalog"].includes(item.playback));
    assert.equal(item.api, "1.0");
    assert.match(item.version, /^(?:0|[1-9]\d{0,5})(?:\.(?:0|[1-9]\d{0,5})){2}$/);
    checkBuild(item.build);
    assert.ok(uint(item.size, maxPackage), "Invalid package size");
    const { hosts, http } = item.capabilities.network;
    assert.ok(Array.isArray(hosts) && Array.isArray(http));
    for (const name of hosts) {
      assert.ok(text(name, 253) && /^(?:\*\.)?[a-z0-9.-]+$/.test(name), "Invalid network host");
    }
    for (const rule of http) {
      if (rule && typeof rule === "object" && rule.host === "*") {
        assert.ok(wildcardHTTPSRule(rule), "Invalid wildcard HTTP rule");
        continue;
      }
      const name = rule?.host;
      assert.ok(text(name, 253) && /^(?:\*\.)?[a-z0-9.-]+$/.test(name), "Invalid network host");
    }
    packageName(item.sha256);
    size += item.size;
    assert.ok(size <= maxArchive, "Archive exceeds 16 MiB");
  }
  return index.entries;
}

export function checkPackage(item, bytes) {
  assert.equal(bytes.length, item.size, "Package length mismatch");
  assert.equal(digest(bytes), item.sha256, "Package digest mismatch");
  assert.ok(bytes.length >= 12 && bytes.toString("latin1", 0, 4) === "NSHP" &&
    bytes.readUInt16LE(4) === 2, "Invalid NSHP v2 envelope");
  const length = bytes.readUInt32LE(8);
  assert.ok(uint(length, maxJSON) && 12 + length < bytes.length, "Invalid package manifest length");
  const header = json(bytes.subarray(12, 12 + length));
  checkBuild(header.app.build);
  assert.deepEqual(header.app, {
    id: host + "." + item.key, name: item.name, version: item.version, build: item.build,
  }, "Package identity mismatch");
  assert.deepEqual(header.extension, { host, api: item.api }, "Host or API mismatch");
  assert.deepEqual(header.capabilities, item.capabilities, "Permission mismatch");
}

function unpack(bytes, key) {
  assert.ok(bytes.length <= maxArchive, "Archive exceeds 16 MiB");
  const index = bytes.subarray(0, indexEnd(bytes));
  const entries = verifyIndex(index, key);
  let offset = index.length;
  const packages = entries.map(item => {
    const content = bytes.subarray(offset, offset + item.size);
    checkPackage(item, content);
    offset += item.size;
    return { item, content, path: packageName(item.sha256) };
  });
  assert.equal(offset, bytes.length, "Unexpected bytes after last package");
  return { index, packages };
}

// GitHub may still serve the previous signed index to some clients. Keep
// package objects immutable and insist on a new build for changed bytes.
export function checkUpgrade(previous, next) {
  const latest = new Map(previous.map(item => [item.key, item]));
  for (const item of next) {
    const old = latest.get(item.key);
    if (!old) continue;
    const from = old.version.split(".").map(Number), to = item.version.split(".").map(Number);
    const diff = to.map((n, i) => n - from[i]).find(n => n !== 0) ?? 0;
    assert.ok(diff >= 0 && item.build >= old.build, "Refusing to downgrade " + item.key);
    if (item.build === old.build) {
      assert.ok(diff === 0 && item.sha256 === old.sha256, "Increase build for " + item.key);
    }
  }
}
