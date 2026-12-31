import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { archiveName, checkPackage, checkUpgrade, digest, maxArchive, maxIndex, packageName, readIndex, splitArchive } from "./catalog.mjs";

const file = name => readFileSync(new URL("../v1/" + name, import.meta.url));
const archive = file(archiveName);
const index = file("index.tpr");
const items = readIndex(index);
const first = items[0], bytes = file(packageName(first.sha256));

test("the published files are an exact lossless split of the signed archive", () => {
  const result = splitArchive(archive);
  assert.ok(result.index.equals(index));
  assert.equal(72 + index.readUInt32LE(4), index.length);
  assert.deepEqual(result.packages.map(p => p.item), items);
  for (const pack of result.packages) {
    assert.ok(pack.content.equals(file(pack.path)));
    assert.equal(digest(pack.content), pack.item.sha256);
  }
  assert.ok(index.length < archive.length);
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
