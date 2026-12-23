import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { MODELS, SEARCH_SETTINGS, writeSettings } from "../scripts/lib/search-settings.mjs";
import { readMarker, writeMarker } from "../scripts/lib/vault-state.mjs";
import { fakeQmd, homeWithModels, interrupt, writeIndex } from "./helpers/qmd.mjs";
import { put, root, runScript, snapshot, tmp } from "./helpers/vault.mjs";

const LEFTOVER = "notes/second-brain-trial-00000000-0000-4000-8000-000000000000.md";
const STAND_IN = join(root, "tests", "helpers", "stand-in-qmd.mjs");

const acceptedVault = (state = "unfinished") => {
  const vault = tmp();
  writeMarker(vault, state);
  writeSettings(vault);
  put(vault, "notes/mine.md", "mine");
  put(vault, "notes/second-brain-trial-plan.md", "also mine");
  put(vault, "_system/agreements.md");
  put(vault, "_system/style-profile.md", "mine too");
  return vault;
};

const run = (vault, { behaviour = {}, home = homeWithModels() } = {}) => {
  const qmd = fakeQmd(`exec "${process.execPath}" "${STAND_IN}" "$@"`);
  const result = runScript("qmd.mjs", ["trial", vault], {
    env: { ...process.env, PATH: qmd.dir, HOME: home, FAKE_QMD: JSON.stringify(behaviour) },
  });
  return { ...result, calls: existsSync(qmd.log) ? readFileSync(qmd.log, "utf8").trim().split("\n") : [] };
};

const OWNER_FILES = [
  "_system/agreements.md",
  "_system/style-profile.md",
  "notes/mine.md",
  "notes/second-brain-trial-plan.md",
];

// Nothing but the plugin's own marker and index may differ, so no sample can be left.
const assertOnlyPluginFilesChanged = (before, after) => {
  const owned = (tree) =>
    Object.keys(tree)
      .filter((path) => !path.startsWith(".qmd/"))
      .sort();
  assert.deepEqual(
    owned(after),
    owned(before).filter((path) => path !== LEFTOVER),
  );
  for (const path of OWNER_FILES.filter((path) => path in before)) assert.equal(after[path], before[path], path);
};

const refused = (result, code) => {
  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stdout, "");
  const last = result.stderr.trimEnd().split("\n").at(-1);
  assert.ok(last.startsWith(`second-brain: ${code}: `), result.stderr);
  return last;
};

test("a passed trial marks the vault ready, names the model and leaves no sample", () => {
  const vault = acceptedVault();
  put(vault, LEFTOVER, "left by a killed run");
  const before = snapshot(vault);
  const result = run(vault);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { state: "ready", embeddingModel: "Qwen3-Embedding-0.6B" });
  assert.match(result.stderr, /^second-brain: progress: /);
  assert.equal(readMarker(vault).state, "ready");
  assertOnlyPluginFilesChanged(before, snapshot(vault));
  assert.deepEqual(
    result.calls.map((call) => call.split(" ")[0]),
    ["update", "embed", "vsearch", "query", "update", "cleanup"],
  );
  // Without an intent, qmd skips the expansion model when keywords already match well.
  assert.match(result.calls[3], /--intent /);
});

const failures = {
  "trial.model_not_proven": [{ model: "hf:other/model.gguf" }],
  "trial.search_failed": [
    { fail: "update" },
    { fail: "embed" },
    { fail: "vsearch" },
    { fail: "query" },
    { fail: "cleanup" },
    { noVectors: true },
    { expansionFails: true },
    { rerankFails: true },
  ],
  "trial.sample_not_found": [{ miss: "vsearch" }, { miss: "query" }],
};

for (const [code, behaviours] of Object.entries(failures)) {
  test(`${code} leaves the vault unfinished and no sample`, () => {
    for (const behaviour of behaviours) {
      const vault = acceptedVault("ready");
      const before = snapshot(vault);
      const line = refused(run(vault, { behaviour }), code);
      if (code === "trial.model_not_proven") assert.match(line, /"search uses the chosen model"/);
      assert.equal(readMarker(vault).state, "unfinished", JSON.stringify(behaviour));
      assertOnlyPluginFilesChanged(before, snapshot(vault));
    }
  });
}

test("a trial that cannot start changes nothing and runs no qmd", () => {
  const cases = {
    "vault.not_vault": [(vault) => rmSync(join(vault, "_system", "vault.json"))],
    "vault.files_missing": [
      (vault) => rmSync(join(vault, "_system", "agreements.md")),
      (vault) => rmSync(join(vault, "_system", "style-profile.md")),
    ],
    "vault.settings_differ": [(vault) => writeFileSync(join(vault, ".qmd", "index.yml"), `${SEARCH_SETTINGS}# x\n`)],
    "models.missing": [() => {}],
  };
  for (const [code, damages] of Object.entries(cases)) {
    for (const damage of damages) {
      const vault = acceptedVault("ready");
      damage(vault);
      const before = snapshot(vault);
      const result = run(vault, code === "models.missing" ? { home: homeWithModels(["embed"]) } : {});
      refused(result, code);
      assert.deepEqual(result.calls, [], code);
      assert.deepEqual(snapshot(vault), before, code);
    }
  }
});

// A host stops a command that runs too long with SIGTERM.
test("a terminated trial stops qmd, removes its sample and does not report ready", async () => {
  for (const hang of ["embed", "query"]) {
    const vault = acceptedVault("ready");
    const before = snapshot(vault);
    const result = await interrupt("trial", vault, { hang, home: homeWithModels() });
    assert.equal(result.status, 1, `${hang}: ${result.signal} ${result.stderr}`);
    assert.match(result.stderr, /^second-brain: trial\.search_failed: .*SIGTERM/m);
    assert.equal(result.alive, false, hang);
    assert.equal(readMarker(vault).state, "unfinished");
    assertOnlyPluginFilesChanged(before, snapshot(vault));
  }
});

test("a note whose name holds a percent sign does not fail the trial", () => {
  const vault = acceptedVault();
  put(vault, "notes/50% heron.md", "mine");
  const result = run(vault);
  assert.equal(result.status, 0, result.stderr);
});

// The real tool and models. Skipped, never downloaded, when they are absent.
const cached = join(homedir(), ".cache", "qmd", "models");
const realQmd = spawnSync("qmd", ["--version"]).status === 0;
const missing = !realQmd || Object.values(MODELS).some((model) => !existsSync(join(cached, model.file)));
const skip = missing && "real qmd or its models are absent";

const isolatedHome = () => {
  const home = tmp();
  put(home, ".cache/qmd/keep");
  symlinkSync(cached, join(home, ".cache", "qmd", "models"));
  return home;
};

const realRun = (command, vault, home) =>
  runScript("qmd.mjs", [command, vault], { env: { ...process.env, HOME: home }, timeout: 600_000 });

test("the real qmd proves a good vault", { skip }, () => {
  const vault = acceptedVault();
  const home = isolatedHome();
  const before = snapshot(vault);
  const result = realRun("trial", vault, home);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readMarker(vault).state, "ready");
  assertOnlyPluginFilesChanged(before, snapshot(vault));
  assert.ok(!readdirSync(join(vault, "notes")).some((name) => /trial-[0-9a-f]{8}-/.test(name)));
});

const DEFAULT_EMBED = "hf_ggml-org_embeddinggemma-300M-Q8_0.gguf";

test("the real qmd does not accept an index built with another model", {
  skip: skip || (!existsSync(join(cached, DEFAULT_EMBED)) && "the default model is absent"),
}, () => {
  const vault = acceptedVault();
  const home = isolatedHome();
  const other = SEARCH_SETTINGS.replace(
    MODELS.embed.uri,
    "hf:ggml-org/embeddinggemma-300M-GGUF/embeddinggemma-300M-Q8_0.gguf",
  );
  writeFileSync(join(vault, ".qmd", "index.yml"), other);
  const env = { ...process.env, HOME: home, PWD: vault, QMD_TRUST_LOCAL_CONFIG: "1" };
  for (const command of ["update", "embed"]) {
    assert.equal(spawnSync("qmd", [command], { cwd: vault, env }).status, 0);
  }
  writeSettings(vault);
  assert.equal(JSON.parse(realRun("check", vault, home).stdout).index, "wrong_model");
  assert.match(refused(realRun("trial", vault, home), "trial.model_not_proven"), /"search uses the chosen model"/);
  assert.equal(readMarker(vault).state, "unfinished");

  assert.equal(realRun("rebuild", vault, home).status, 0);
  assert.equal(realRun("trial", vault, home).status, 0);
});

// An index brought from elsewhere: QMD takes the folders to read from it, not only from the settings.
const withCollections = (vault, ...rows) => {
  writeIndex(vault, []);
  const db = new DatabaseSync(join(vault, ".qmd", "index.sqlite"));
  db.exec(
    "CREATE TABLE store_collections (name TEXT, path TEXT, pattern TEXT, ignore_patterns TEXT, update_command TEXT)",
  );
  for (const row of rows) db.prepare("INSERT INTO store_collections VALUES (?, ?, ?, ?, ?)").run(...row);
  db.close();
};

const GENERATED = ["vault", ".", "**/*.md", '["_system/**","attachments/**"]', null];

test("an index with other collections is not searched and is offered for rebuilding", () => {
  const cases = {
    "a second collection": [GENERATED, ["more", "/Users", "**/*.md", null, null]],
    "another folder": [["vault", "/Users", "**/*.md", GENERATED[3], null]],
    "nothing ignored": [["vault", ".", "**/*.md", null, null]],
    "a command": [[...GENERATED.slice(0, 4), "touch pwned"]],
  };
  for (const [name, rows] of Object.entries(cases)) {
    const vault = acceptedVault("ready");
    withCollections(vault, ...rows);
    const before = snapshot(vault);
    const checked = runScript("qmd.mjs", ["check", vault], { env: { ...process.env, HOME: homeWithModels() } });
    assert.equal(JSON.parse(checked.stdout).index, "unreadable", name);
    const result = run(vault);
    refused(result, "index.foreign_collections");
    assert.deepEqual(result.calls, [], name);
    assert.deepEqual(snapshot(vault), before, name);
  }

  const vault = acceptedVault();
  withCollections(vault, GENERATED);
  assert.equal(run(vault).status, 0);
});

test("download, rebuild and trial refuse a linked folder or index before qmd runs", () => {
  for (const path of [".qmd", "_system", "notes", "attachments", ".qmd/index.sqlite"]) {
    const vault = acceptedVault();
    put(vault, "attachments/a.txt");
    put(vault, ".qmd/index.sqlite", "mine");
    const outside = tmp();
    // The link's target holds what the vault had there, so only the link itself can be the reason.
    const target = join(outside, "target");
    renameSync(join(vault, path), target);
    symlinkSync(target, join(vault, path));
    const before = snapshot(outside);
    const qmd = fakeQmd();
    for (const command of ["download", "rebuild", "trial"]) {
      const result = runScript("qmd.mjs", [command, vault], {
        env: { ...process.env, PATH: qmd.dir, HOME: homeWithModels([]) },
      });
      refused(result, "vault.linked_folder");
    }
    assert.deepEqual(snapshot(outside), before, path);
    assert.equal(existsSync(qmd.log), false, path);
  }
});

test("a trial whose progress pipe closes still finishes and leaves no sample", async () => {
  const vault = acceptedVault();
  const before = snapshot(vault);
  const qmd = fakeQmd(`sleep 0.2; exec "${process.execPath}" "${STAND_IN}" "$@"`);
  const env = { ...process.env, PATH: qmd.dir, HOME: homeWithModels() };
  const child = spawn(process.execPath, [join(root, "scripts", "qmd.mjs"), "trial", vault], { env });
  child.stderr.destroy();
  child.stdout.resume();
  const status = await new Promise((resolve) => child.on("close", resolve));
  assert.equal(status, 0);
  assert.equal(readMarker(vault).state, "ready");
  assertOnlyPluginFilesChanged(before, snapshot(vault));
});
