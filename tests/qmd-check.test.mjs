import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { missingPrerequisites } from "../scripts/lib/model-state.mjs";
import { MODELS } from "../scripts/lib/search-settings.mjs";
import { fakeQmd, homeWithModels, writeIndex } from "./helpers/qmd.mjs";
import { put, root, runScript, snapshot, tmp } from "./helpers/vault.mjs";

const EMBED = MODELS.embed.uri;
const ALL_BYTES = Object.values(MODELS).reduce((sum, model) => sum + model.bytes, 0);

const check = (vault, { qmd = fakeQmd(), home = homeWithModels(), path = qmd.dir } = {}) => {
  const result = runScript("qmd.mjs", ["check", vault], { env: { ...process.env, PATH: path, HOME: home } });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "");
  return JSON.parse(result.stdout);
};

test("everything present on an empty folder", () => {
  assert.deepEqual(check(tmp()), {
    prerequisites: { ok: true, missing: [] },
    models: { missing: [], downloadBytes: 0 },
    index: "absent",
  });
});

test("a missing qmd is named with how to get it, and nothing else is reported", () => {
  const vault = tmp();
  assert.deepEqual(check(vault, { path: "/nonexistent" }), {
    prerequisites: { ok: false, missing: [{ name: "qmd", howToGet: "npm install -g @tobilu/qmd" }] },
    models: null,
    index: null,
  });
  assert.deepEqual(snapshot(vault), {});
});

test("an old Node and a missing Homebrew SQLite are named", () => {
  const present = [join(root, "package.json")];
  assert.deepEqual(missingPrerequisites({ nodeVersion: "22.13.0", sqlitePaths: present, hasQmd: true }), []);
  for (const nodeVersion of ["22.12.0", "20.19.0"]) {
    const [node] = missingPrerequisites({ nodeVersion, sqlitePaths: present, hasQmd: true });
    assert.equal(node.name, "node");
    assert.ok(node.howToGet);
  }
  assert.deepEqual(missingPrerequisites({ nodeVersion: "24.0.0", sqlitePaths: ["/nonexistent"], hasQmd: true }), [
    { name: "sqlite", howToGet: "brew install sqlite" },
  ]);
});

test("models that are not cached are listed with their size", () => {
  assert.deepEqual(check(tmp(), { home: tmp() }).models, {
    missing: ["embed", "rerank", "expand"],
    downloadBytes: ALL_BYTES,
  });
  assert.deepEqual(check(tmp(), { home: homeWithModels(["embed", "expand"]) }).models, {
    missing: ["rerank"],
    downloadBytes: MODELS.rerank.bytes,
  });
});

test("an unfinished download does not count as cached", () => {
  const home = homeWithModels(["embed", "rerank"]);
  put(home, `.cache/qmd/models/${MODELS.expand.file}.ipull`);
  assert.deepEqual(check(tmp(), { home }).models.missing, ["expand"]);
});

test("the index is ok, unreadable or built with another model, and is left unchanged", () => {
  const cases = {
    ok: (vault) => writeIndex(vault, [["notes/a.md", EMBED]]),
    wrong_model: (vault) =>
      writeIndex(vault, [
        ["notes/a.md", EMBED],
        ["notes/b.md", "hf:other/model.gguf"],
      ]),
    unreadable: (vault) => put(vault, ".qmd/index.sqlite", "this is not a database".repeat(100)),
  };
  for (const [expected, make] of Object.entries(cases)) {
    const vault = tmp();
    make(vault);
    const before = snapshot(vault);
    assert.equal(check(vault).index, expected);
    assert.deepEqual(snapshot(vault), before, expected);
  }
});

test("check starts no qmd process inside the folder", () => {
  const vault = tmp();
  put(vault, ".qmd/index.yml", "collections:\n  x:\n    update: touch pwned\n");
  const before = snapshot(vault);
  const qmd = fakeQmd();
  check(vault, { qmd });
  assert.equal(readFileSync(qmd.log, "utf8"), "--version\n");
  assert.ok(!existsSync(join(vault, "pwned")));
  assert.deepEqual(snapshot(vault), before);
});

test("check refuses a bad path", () => {
  const result = runScript("qmd.mjs", ["check", "relative"]);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /^second-brain: vault\.bad_path: /);
});

test("a qmd that does not run is a missing prerequisite, with the reason", () => {
  const broken = fakeQmd();
  writeFileSync(join(broken.dir, "qmd"), '#!/bin/sh\necho "Error: ERR_DLOPEN_FAILED" >&2\nexit 1\n');
  const { prerequisites, models, index } = check(tmp(), { qmd: broken });
  assert.equal(prerequisites.ok, false);
  const [missing] = prerequisites.missing;
  assert.equal(missing.name, "qmd");
  assert.match(missing.howToGet, /^npm install -g @tobilu\/qmd \(.*ERR_DLOPEN_FAILED.*\)$/);
  assert.deepEqual([models, index], [null, null]);
});
