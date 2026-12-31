import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  archiveName, checkPackage, checkUpgrade, digest, endpoint, maxArchive, maxIndex,
  maxPackage, nshPublicRoot, packageName, readIndex, splitArchive,
} from "./catalog.mjs";

const dist = fileURLToPath(new URL("../v1/", import.meta.url));
const local = name => join(dist, name);

function read(path, limit) {
  const stat = lstatSync(path);
  assert.ok(stat.isFile() && stat.size > 0 && stat.size <= limit, "Invalid file " + path);
  const bytes = readFileSync(path);
  assert.equal(stat.size, bytes.length);
  return bytes;
}

function verifyNSH(packages) {
  const temp = mkdtempSync(join(tmpdir(), "toneply-verify-"));
  try {
    const root = join(temp, "host.pub");
    writeFileSync(root, nshPublicRoot + "\n");
    for (const { item, content } of packages) {
      const path = join(temp, item.key + ".nshpkg");
      writeFileSync(path, content);
      execFileSync(process.env.NSH || "nsh", ["--offline", "verify", path, "--root", root],
        { stdio: ["ignore", "pipe", "inherit"], timeout: 30000 });
      console.log("Verified", item.key, item.version, "build", item.build, item.size, "bytes");
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

function stage(path) {
  const bytes = read(path, maxArchive);
  const { index, packages } = splitArchive(bytes);
  verifyNSH(packages);
  if (existsSync(local("index.tpr"))) {
    checkUpgrade(readIndex(read(local("index.tpr"), maxIndex)), packages.map(pkg => pkg.item));
  }
  mkdirSync(local("packages"), { recursive: true });
  assert.ok(lstatSync(dist).isDirectory() && lstatSync(local("packages")).isDirectory());
  for (const pkg of packages) {
    if (existsSync(local(pkg.path))) {
      assert.ok(read(local(pkg.path), maxPackage).equals(pkg.content), "Immutable object changed");
    }
  }
  const temp = mkdtempSync(join(dist, ".publish-"));
  try {
    function replace(name, content) {
      const input = join(temp, "new");
      writeFileSync(input, content, { flag: "wx" });
      renameSync(input, local(name));
    }
    for (const pkg of packages) {
      if (!existsSync(local(pkg.path))) replace(pkg.path, pkg.content);
    }
    replace(archiveName, bytes);
    replace("index.tpr", index);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

async function download(name, limit) {
  const url = new URL(name, endpoint);
  assert.ok(url.href === endpoint + name && url.href.startsWith(endpoint));
  const response = await fetch(url, {
    redirect: "error", credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(30000),
  });
  assert.ok(response.status === 200 && response.body, "Failed GET " + name + " (" + response.status + ")");
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    assert.ok(size <= limit, "Oversized download " + name);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function check(remote) {
  const get = async (name, limit) => {
    const localBytes = read(local(name), limit);
    if (!remote) return localBytes;
    const bytes = await download(name, limit);
    assert.ok(bytes.equals(localBytes), "Remote bytes differ for " + name);
    return bytes;
  };
  const index = await get("index.tpr", maxIndex);
  const entries = readIndex(index);
  const packages = [];
  for (const item of entries) {
    const content = await get(packageName(item.sha256), item.size);
    checkPackage(item, content);
    packages.push({ item, content });
  }
  verifyNSH(packages);
  const archive = await get(archiveName, maxArchive);
  assert.ok(Buffer.concat([index, ...packages.map(pkg => pkg.content)]).equals(archive),
    "Offline archive differs from the online index and packages");
  console.log(remote ? "Remote" : "Local", index.length, "index bytes,", archive.length, "archive bytes", digest(archive));
}

const [command, ...args] = process.argv.slice(2);
if (command === "stage" && args.length === 1) {
  stage(args[0]);
} else if (["check", "check-remote"].includes(command) && !args.length) {
  await check(command === "check-remote");
} else {
  throw new Error("Usage: node tools/registry.mjs stage <file.toneplyrepo> | check | check-remote");
}
