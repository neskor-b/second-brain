import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { findEnclosingVault, readMarker, writeMarker } from "../scripts/lib/vault-state.mjs";

const tmp = () => realpathSync(mkdtempSync(join(tmpdir(), "second-brain-state-")));

const putMarker = (dir, text) => {
  mkdirSync(join(dir, "_system"), { recursive: true });
  writeFileSync(join(dir, "_system", "vault.json"), text);
};

test("a folder without a marker is not a vault", () => {
  const dir = tmp();
  assert.deepEqual(readMarker(dir), { kind: "none" });
  assert.deepEqual(readMarker(join(dir, "missing")), { kind: "none" });
});

test("writing the marker creates _system and reads back", () => {
  const dir = tmp();
  writeMarker(dir, "unfinished");
  assert.deepEqual(readMarker(dir), { kind: "vault", state: "unfinished" });
  writeMarker(dir, "ready");
  assert.deepEqual(readMarker(dir), { kind: "vault", state: "ready" });
  assert.deepEqual(JSON.parse(readFileSync(join(dir, "_system", "vault.json"), "utf8")), {
    plugin: "second-brain",
    format: 1,
    state: "ready",
  });
  assert.deepEqual(readdirSync(join(dir, "_system")), ["vault.json"], "no temporary file left");
});

test("an unknown state is never written", () => {
  const dir = tmp();
  assert.throws(() => writeMarker(dir, "done"));
  assert.ok(!existsSync(join(dir, "_system", "vault.json")));
});

test("a marker that is not JSON is bad", () => {
  const dir = tmp();
  putMarker(dir, '{"plugin": "second-br');
  assert.equal(readMarker(dir).kind, "bad");
});

test("an unknown format or state is bad", () => {
  for (const marker of [
    { format: 2, state: "ready" },
    { format: 1, state: "done" },
  ]) {
    const dir = tmp();
    putMarker(dir, JSON.stringify({ plugin: "second-brain", ...marker }));
    assert.equal(readMarker(dir).kind, "bad");
  }
});

test("a vault.json written by something else is not this plugin's marker", () => {
  for (const text of ['{"name":"other"}', "[1]", "null"]) {
    const dir = tmp();
    putMarker(dir, text);
    assert.deepEqual(readMarker(dir), { kind: "none" });
  }
});

test("enclosing vault is found for a nested path, also one that does not exist yet", () => {
  const vault = tmp();
  writeMarker(vault, "ready");
  mkdirSync(join(vault, "notes"));
  assert.equal(findEnclosingVault(join(vault, "notes")), vault);
  assert.equal(findEnclosingVault(join(vault, "new", "deeper")), vault);
});

test("a vault does not enclose itself or its siblings", () => {
  const root = tmp();
  const vault = join(root, "vault");
  writeMarker(vault, "unfinished");
  assert.equal(findEnclosingVault(vault), null);
  assert.equal(findEnclosingVault(join(root, "sibling")), null);
});

test("the nearest enclosing vault wins, also through a symlink", () => {
  const root = tmp();
  writeMarker(root, "ready");
  const inner = join(root, "inner");
  writeMarker(inner, "ready");
  const link = join(tmp(), "link");
  symlinkSync(inner, link);
  assert.equal(findEnclosingVault(join(inner, "a")), inner);
  assert.equal(findEnclosingVault(join(link, "a")), inner);
});

test("an enclosing marker of an unknown format still counts, an unrelated vault.json does not", () => {
  const ours = tmp();
  putMarker(ours, JSON.stringify({ plugin: "second-brain", format: 9 }));
  assert.equal(findEnclosingVault(join(ours, "a")), ours);
  const other = tmp();
  putMarker(other, "not json");
  assert.equal(findEnclosingVault(join(other, "a")), null);
});
