import assert from "node:assert/strict";
import { chmodSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { SEARCH_SETTINGS } from "../scripts/lib/search-settings.mjs";
import { readMarker, writeMarker } from "../scripts/lib/vault-state.mjs";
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
  for (const args of [
    [],
    ["plan"],
    ["nope", "/tmp/x"],
    ["plan", "/tmp/x", "--rewrite-settings"],
    ["apply", "/tmp/x", "--force"],
  ]) {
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

const apply = (vault, ...flags) => {
  const result = vaultScript("apply", vault, ...flags);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
};

// Everything that was there before is still there, unchanged, apart from `changed`.
const assertPreserved = (before, after, changed = []) => {
  for (const [path, content] of Object.entries(before)) {
    if (!changed.includes(path)) assert.equal(after[path], content, `${path} is unchanged`);
  }
};

test("apply turns a new folder into an unfinished vault", () => {
  const vault = join(tmp(), "vault");
  assert.deepEqual(apply(vault), { vault, state: "unfinished", created: ALL, rewritten: [] });
  assert.deepEqual(readMarker(vault), { kind: "vault", state: "unfinished" });
  assert.deepEqual(Object.keys(snapshot(vault)).sort(), [
    ".qmd/",
    ".qmd/index.yml",
    "_system/",
    "_system/vault.json",
    "attachments/",
    "maps/",
    "notes/",
    "sources/",
  ]);
  assert.equal(snapshot(vault)[".qmd/index.yml"], SEARCH_SETTINGS);
});

test("apply keeps the ignored items", () => {
  const vault = tmp();
  put(vault, ".obsidian/app.json", "{}");
  put(vault, ".git/HEAD", "ref");
  const before = snapshot(vault);
  apply(vault);
  assertPreserved(before, snapshot(vault));
});

test("running apply twice creates and rewrites nothing the second time", () => {
  const vault = tmp();
  apply(vault);
  const before = snapshot(vault);
  assert.deepEqual(apply(vault), { vault, state: "unfinished", created: [], rewritten: [] });
  assert.deepEqual(snapshot(vault), before);
});

test("an interrupted or incomplete vault gets only what is missing, and owner files are kept", () => {
  const vault = healthy();
  writeMarker(vault, "unfinished");
  rmSync(join(vault, "maps"), { recursive: true });
  rmSync(join(vault, ".qmd"), { recursive: true });
  rmSync(join(vault, "_system", "style-profile.md"));
  const before = snapshot(vault);
  const result = apply(vault);
  assert.deepEqual(result.created, ["maps/", ".qmd/index.yml"]);
  const after = snapshot(vault);
  assertPreserved(before, after);
  assert.ok(!("_system/style-profile.md" in after), "the skill writes it, not the script");
});

test("a moved vault keeps every file and waits for a new proof", () => {
  const moved = join(tmp(), "moved");
  renameSync(healthy(), moved);
  const before = snapshot(moved);
  assert.deepEqual(apply(moved), { vault: moved, state: "unfinished", created: [], rewritten: [] });
  assertPreserved(before, snapshot(moved), ["_system/vault.json"]);
});

test("edited settings are rewritten only with --rewrite-settings", () => {
  const vault = healthy();
  put(vault, ".qmd/index.yml", `${SEARCH_SETTINGS}# mine\n`);
  const before = snapshot(vault);
  refused(["apply", vault], "vault.settings_differ");
  assert.deepEqual(snapshot(vault), before, "nothing changed, the marker included");

  assert.deepEqual(apply(vault, "--rewrite-settings").rewritten, [".qmd/index.yml"]);
  const after = snapshot(vault);
  assert.equal(after[".qmd/index.yml"], SEARCH_SETTINGS);
  assertPreserved(before, after, [".qmd/index.yml", "_system/vault.json"]);
});

test("rewriting symlinked settings leaves the link's target alone", () => {
  const vault = healthy();
  const outside = join(tmp(), "other.yml");
  put(dirname(outside), "other.yml", "collections: {}\n");
  rmSync(join(vault, ".qmd", "index.yml"));
  symlinkSync(outside, join(vault, ".qmd", "index.yml"));
  apply(vault, "--rewrite-settings");
  assert.equal(readFileSync(outside, "utf8"), "collections: {}\n");
  assert.ok(lstatSync(join(vault, ".qmd", "index.yml")).isFile());
});

test("the marker is unfinished before the first area is created", () => {
  const vault = healthy();
  rmSync(join(vault, "notes"), { recursive: true });
  rmSync(join(vault, "maps"), { recursive: true });
  put(vault, "notes", "a file where the folder should be");
  refused(["apply", vault], "vault.write_failed");
  assert.equal(readMarker(vault).state, "unfinished");
  assert.ok(!("maps/" in snapshot(vault)), "stopped at the first area");
});

test("an unwritable folder fails and stays as it was", () => {
  const vault = tmp();
  chmodSync(vault, 0o500);
  try {
    refused(["apply", vault], "vault.write_failed");
    assert.deepEqual(snapshot(vault), {});
  } finally {
    chmodSync(vault, 0o700);
  }
});

test("apply refuses what plan refuses", () => {
  const vault = tmp();
  put(vault, "Welcome.md", "hi");
  const before = snapshot(vault);
  refused(["apply", vault], "vault.not_empty");
  assert.deepEqual(snapshot(vault), before);
});

test("a linked system folder, area or index is refused and nothing outside changes", () => {
  for (const path of [".qmd", "_system", "notes", "attachments", ".qmd/index.sqlite"]) {
    const vault = healthy();
    const outside = tmp();
    put(outside, "keep.md", "not the vault's");
    put(outside, "vault.json", JSON.stringify({ plugin: "second-brain", format: 1, state: "ready" }));
    put(outside, "index.yml", "someone else's\n");
    rmSync(join(vault, path), { recursive: true, force: true });
    symlinkSync(path.endsWith(".sqlite") ? join(outside, "keep.md") : outside, join(vault, path));
    const before = snapshot(outside);
    for (const args of [["plan"], ["apply"], ["apply", "--rewrite-settings"]]) {
      const [command, ...flags] = args;
      assert.match(
        refused([command, vault, ...flags], "vault.linked_folder"),
        new RegExp(`${path.replaceAll(".", "\\.")} `),
      );
    }
    assert.deepEqual(snapshot(outside), before, path);
  }
});

test("a run killed before the first marker was written can be continued", () => {
  for (const leftovers of [[], ["vault.json.4242.tmp"]]) {
    const vault = tmp();
    mkdirSync(join(vault, "_system"));
    for (const name of leftovers) put(vault, `_system/${name}`, "{");
    assert.equal(plan(vault).kind, "new");
    assert.equal(vaultScript("apply", vault).status, 0);
    assert.equal(readMarker(vault).state, "unfinished");
  }
  for (const other of ["_system/agreements.md", "_system/vault.json.old", "notes/a.md"]) {
    const vault = tmp();
    put(vault, other, "mine");
    refused(["plan", vault], "vault.not_empty");
  }
});

test("a marker that cannot be opened is refused as a bad marker", () => {
  const vault = tmp();
  mkdirSync(join(vault, "_system", "vault.json"), { recursive: true });
  refused(["plan", vault], "vault.bad_marker");
});
