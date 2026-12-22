import assert from "node:assert/strict";
import { rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { SEARCH_SETTINGS } from "../scripts/lib/search-settings.mjs";
import { writeMarker } from "../scripts/lib/vault-state.mjs";
import { put, root, runScript, snapshot, tmp } from "./helpers/vault.mjs";

const vaultScript = (...args) => runScript("vault.mjs", args);

const ALL = ["_system/vault.json", "notes/", "maps/", "sources/", "attachments/", "_system/", ".qmd/index.yml"];

const plan = (vault) => {
  const result = vaultScript("plan", vault);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "");
  return JSON.parse(result.stdout);
};

const refused = (args, code, exit = 1) => {
  const result = vaultScript(...args);
  assert.equal(result.status, exit, result.stderr);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, new RegExp(`^second-brain: ${code.replace(".", "\\.")}: [^\\n]+\\n$`));
  return result.stderr;
};

const healthy = () => {
  const vault = tmp();
  writeMarker(vault, "ready");
  for (const area of ["notes", "maps", "sources", "attachments"]) put(vault, `${area}/keep.md`, area);
  put(vault, ".qmd/index.yml", SEARCH_SETTINGS);
  put(vault, "_system/agreements.md", "mine");
  put(vault, "_system/style-profile.md", "mine too");
  return vault;
};

const newPlan = (vault) => ({
  vault,
  kind: "new",
  state: null,
  create: ALL,
  settings: { action: "create", diff: null },
  agreements: { path: "_system/agreements.md", exists: false },
  styleProfile: { path: "_system/style-profile.md", exists: false },
});

test("an empty or missing folder is planned as new, and nothing is written", () => {
  const empty = tmp();
  assert.deepEqual(plan(empty), newPlan(empty));
  assert.deepEqual(snapshot(empty), {});

  const parent = tmp();
  const missing = join(parent, "my vault");
  assert.deepEqual(plan(missing), newPlan(missing));
  assert.deepEqual(snapshot(parent), {});
});

test("only .DS_Store, .obsidian and .git are ignored", () => {
  const vault = tmp();
  put(vault, ".DS_Store", "x");
  put(vault, ".obsidian/app.json", "{}");
  put(vault, ".git/HEAD", "ref");
  const before = snapshot(vault);
  assert.equal(plan(vault).kind, "new");
  assert.deepEqual(snapshot(vault), before);
});

test("a non-empty folder without a marker is refused", () => {
  for (const file of ["Welcome.md", "photos/a.jpg", ".qmd/index.yml", "_system/vault.json"]) {
    const vault = tmp();
    put(vault, file, "{}");
    const before = snapshot(vault);
    refused(["plan", vault], "vault.not_empty");
    assert.deepEqual(snapshot(vault), before, file);
  }
});

test("a folder inside a vault is refused and the vault is named", () => {
  const vault = healthy();
  const before = snapshot(vault);
  for (const inner of [join(vault, "notes"), join(vault, "new", "vault")]) {
    assert.ok(refused(["plan", inner], "vault.nested").includes(vault));
  }
  assert.deepEqual(snapshot(vault), before);
});

test("a marker that cannot be read is refused", () => {
  for (const marker of ["{", '{"plugin":"second-brain","format":2,"state":"ready"}']) {
    const vault = tmp();
    put(vault, "_system/vault.json", marker);
    const before = snapshot(vault);
    refused(["plan", vault], "vault.bad_marker");
    assert.deepEqual(snapshot(vault), before);
  }
});

test("a relative path, a file and a folder inside the plugin are refused", () => {
  const dir = tmp();
  put(dir, "file");
  symlinkSync(root, join(dir, "plugin"));
  for (const path of [
    "relative/vault",
    join(dir, "file"),
    join(dir, "file", "under"),
    root,
    join(root, "tests", "x"),
  ]) {
    refused(["plan", path], "vault.bad_path");
  }
  refused(["plan", join(dir, "plugin", "x")], "vault.bad_path");
});

test("wrong usage exits 2", () => {
  for (const args of [[], ["plan"], ["nope", "/tmp/x"], ["plan", "/tmp/x", "--rewrite-settings"]]) {
    refused(args, "cli.usage", 2);
  }
});

test("a healthy vault needs nothing", () => {
  const vault = healthy();
  const before = snapshot(vault);
  assert.deepEqual(plan(vault), {
    vault,
    kind: "existing",
    state: "ready",
    create: [],
    settings: { action: "none", diff: null },
    agreements: { path: "_system/agreements.md", exists: true },
    styleProfile: { path: "_system/style-profile.md", exists: true },
  });
  assert.deepEqual(snapshot(vault), before);
});

test("an incomplete vault plans only what is missing or differs", () => {
  const vault = healthy();
  writeMarker(vault, "unfinished");
  rmSync(join(vault, "maps"), { recursive: true });
  rmSync(join(vault, "_system", "agreements.md"));
  put(vault, ".qmd/index.yml", `${SEARCH_SETTINGS}# mine\n`);
  const before = snapshot(vault);
  const result = plan(vault);
  assert.equal(result.state, "unfinished");
  assert.deepEqual(result.create, ["maps/"]);
  assert.deepEqual(result.settings, { action: "rewrite", diff: "- # mine" });
  assert.equal(result.agreements.exists, false);
  assert.deepEqual(snapshot(vault), before);
});

test("an index.yaml that would shadow the settings is refused", () => {
  const vault = healthy();
  put(vault, ".qmd/index.yaml", "collections: {}\n");
  assert.match(refused(["plan", vault], "vault.settings_differ"), /index\.yaml/);
});
