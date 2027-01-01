import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import {
  archiveName, catalogReader, checkPackage, checkUpgrade, digest, maxArchive, maxIndex, packageName,
  readIndex as readPublished, splitArchive as splitPublished,
} from "./catalog.mjs";

// Only the test index is signed. The modeled packages have no executable code
// or NSH signatures, and these tests never invoke the NSH installer.
const { privateKey, publicKey } = generateKeyPairSync("ed25519");
const { readIndex, splitArchive } = catalogReader(publicKey);
const host = "io.github.kiritoxdone.toneply";
function fixture(key, build = 2) {
  const app = { id: host + "." + key, name: "示例曲库", version: "0.1.0", build };
  const extension = { host, api: "1.0" };
  const capabilities = { network: { hosts: ["demo.example.invalid"], http: [] } };
  const manifest = Buffer.from(JSON.stringify({ app, extension, capabilities }));
  const header = Buffer.alloc(12);
  header.write("NSHP");
  header.writeUInt16LE(2, 4);
  header.writeUInt32LE(manifest.length, 8);
  const bytes = Buffer.concat([header, manifest, Buffer.of(0)]);
  const item = {
    key, name: app.name, version: app.version, build, api: extension.api, playback: "catalog",
    summary: "离线测试", capabilities, size: bytes.length, sha256: digest(bytes),
  };
  return { item, bytes };
}
function seal(entries, changes = {}) {
  const data = Buffer.from(JSON.stringify({ format: "toneply.repository.v1", host, runtime: "sources", entries, ...changes }));
  const header = Buffer.alloc(8);
  header.write("TPR1");
  header.writeUInt32LE(data.length, 4);
  return Buffer.concat([header, sign(null, data, privateKey), data]);
}
const rows = [fixture("demo"), fixture("second", 3)];
const index = seal(rows.map(row => row.item));
const archive = Buffer.concat([index, ...rows.map(row => row.bytes)]);
const items = readIndex(index);
const first = items[0], bytes = rows[0].bytes;

test("split a signed sources archive in catalog order and keep the CLI trust root pinned", () => {
  const result = splitArchive(archive);
  assert.ok(result.index.equals(index));
  assert.equal(72 + index.readUInt32LE(4), index.length);
  assert.deepEqual(result.packages.map(p => p.item), rows.map(row => row.item));
  for (const [i, pack] of result.packages.entries()) {
    assert.ok(pack.content.equals(rows[i].bytes));
    assert.equal(pack.path, packageName(pack.item.sha256));
    assert.equal(digest(pack.content), pack.item.sha256);
  }
  assert.ok(index.length < archive.length);
  assert.throws(() => readPublished(index), /signature/);
  assert.throws(() => splitPublished(archive), /signature/);
});

// A checkout can run the protocol suite before its first release. Once staged,
// the same command also checks every published byte with the production key.
const published = new URL("../sources/", import.meta.url);
if (existsSync(published)) test("published sources exactly match the signed offline archive", () => {
  const file = name => readFileSync(new URL(name, published));
  const result = splitPublished(file(archiveName));
  assert.ok(result.index.equals(file("index.tpr")));
  assert.deepEqual(result.packages.map(pack => pack.item), readPublished(result.index));
  for (const pack of result.packages) assert.ok(pack.content.equals(file(pack.path)));
});

test("the signed catalog pins the runtime, host, format, API and minimum build", () => {
  for (const runtime of [undefined, null, "other", "Sources", ["sources"]]) {
    assert.throws(() => readIndex(seal(items, { runtime })), /runtime/);
  }
  for (const change of [{ format: "toneply.repository.v0" }, { host: host + ".other" }])
    assert.throws(() => readIndex(seal(items, change)));
  for (const build of [0, 1, 2.5, "2", 2 ** 32]) {
    assert.throws(() => readIndex(seal([first, { ...items[1], build }])), /build/);
  }
  assert.throws(() => readIndex(seal([{ ...first, api: "2.0" }])));
  const old = fixture("demo", 1);
  assert.throws(() => checkPackage(old.item, old.bytes), /build/);
  const misleading = { ...old.item, build: 2 };
  assert.throws(() => splitArchive(Buffer.concat([seal([misleading]), old.bytes])), /build/);
});

test("signed metadata and logical package sizes stay within the host limits", () => {
  for (const change of [
    { key: "local" }, { key: "constructor" }, { key: "prototype" }, { key: "demo.other" },
    { version: "01.0.0" }, { playback: "web" },
    { name: " " }, { summary: "bad\u202evalue" }, { size: 0 }, { size: 2 * 1024 * 1024 + 1 },
    { sha256: "A".repeat(64) }, { capabilities: { network: { hosts: ["https://invalid"], http: [] } } },
  ]) assert.throws(() => readIndex(seal([{ ...first, ...change }])));
  assert.throws(() => readIndex(seal([])), /entry count/);
  assert.throws(() => readIndex(seal([first, first])), /duplicate/);
  const many = count => Array.from({ length: count }, (_, i) => ({ ...first, key: "source" + i, size: 2 * 1024 * 1024 }));
  assert.throws(() => readIndex(seal(many(8))), /exceeds/);
  assert.throws(() => readIndex(seal(many(65))), /entry count/);
});

test("the index must have the exact TPR1 size and a valid signature", () => {
  for (const part of [0, 4, 71, 72, index.length - 1]) {
    assert.throws(() => readIndex(index.subarray(0, part)));
  }
  for (const offset of [0, 4, 8, 71, 72, index.length - 1]) {
    const changed = Buffer.from(index);
    changed[offset] ^= 1;
    assert.throws(() => readIndex(changed));
  }
  const oversized = Buffer.from(index);
  oversized.writeUInt32LE(maxIndex, 4);
  assert.throws(() => readIndex(oversized), /index length/);
  assert.throws(() => readIndex(archive), /Unexpected bytes/);
});

test("reject oversized, truncated, extended, or tampered archives", () => {
  const changed = Buffer.from(archive);
  changed[changed.length - 1] ^= 1;
  assert.throws(() => splitArchive(changed), /digest/);
  assert.throws(() => splitArchive(archive.subarray(0, -1)), /length/);
  assert.throws(() => splitArchive(Buffer.concat([archive, Buffer.alloc(1)])), /Unexpected bytes/);
  assert.throws(() => splitArchive(Buffer.alloc(maxArchive + 1)), /exceeds/);
});

test("the only allowed object name is the full lowercase SHA-256 digest", () => {
  for (const name of ["A".repeat(64), "0".repeat(63), "0".repeat(65), "../x", "https://example.invalid", "", null]) {
    assert.throws(() => packageName(name));
  }
  assert.equal(packageName("0".repeat(64)), "packages/" + "0".repeat(64) + ".nshpkg");
});

test("size, identity, version, permissions and API must agree with the package", () => {
  for (const override of [
    { size: bytes.length + 1 }, { key: "other" }, { build: first.build + 1 },
    { name: first.name + "!" }, { version: first.version + ".1" }, { api: "99.0" }, { capabilities: {} },
  ]) assert.throws(() => checkPackage({ ...first, ...override }, bytes));
  const altered = Buffer.from(bytes);
  altered.writeUInt32LE(0xffffffff, 8);
  assert.throws(() => checkPackage({ ...first, sha256: digest(altered) }, altered), /manifest length/);
});

test("updating requires a monotonic build and version, without replacing a binary", () => {
  const a = { key: "example", version: "1.9.0", build: 5, sha256: "a".repeat(64) };
  const b = { ...a, version: "1.10.0", build: 6, sha256: "b".repeat(64) };
  checkUpgrade([a], [a]);
  checkUpgrade([a], [b]);
  checkUpgrade([a], [{ ...b, version: a.version }]);
  checkUpgrade([a], [{ ...a, key: "another" }]);
  assert.throws(() => checkUpgrade([b], [a]), /downgrade/);
  assert.throws(() => checkUpgrade([a], [{ ...b, version: "1.8.0" }]), /downgrade/);
  assert.throws(() => checkUpgrade([a], [{ ...b, build: 5 }]), /Increase build/);
  assert.throws(() => checkUpgrade([a], [{ ...a, sha256: b.sha256 }]), /Increase build/);
});
