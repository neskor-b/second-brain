// The two scripts together against the real qmd and models. Skipped, never downloading, when
// they are absent.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, renameSync, symlinkSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { MODELS } from "../scripts/lib/search-settings.mjs";
import { put, runScript, snapshot, tmp } from "./helpers/vault.mjs";

const cached = join(homedir(), ".cache", "qmd", "models");
const skip =
  (spawnSync("qmd", ["--version"]).status !== 0 ||
    Object.values(MODELS).some((m) => !existsSync(join(cached, m.file)))) &&
  "real qmd or its models are absent";

// An isolated HOME, so anything written outside the vault shows; only the models are shared.
const isolated = () => {
  const home = tmp();
  put(home, ".cache/qmd/keep");
  symlinkSync(cached, join(home, ".cache", "qmd", "models"));
  const env = { ...process.env, HOME: home };
  for (const name of ["XDG_CONFIG_HOME", "XDG_CACHE_HOME", "QMD_CONFIG_DIR", "INDEX_PATH"]) delete env[name];
  return { home, env };
};

const run = (env, script, ...args) => {
  const result = runScript(script, args, { env, timeout: 600_000 });
  assert.equal(result.status, 0, `${script} ${args[0]}: ${result.stderr}`);
  return JSON.parse(result.stdout);
};

const WORDING = "Квантовий крокодил читає газету про фотосинтез.";
const SEARCHED = ["notes/idea.md", "maps/topics.md", "sources/book.md"];
const EXCLUDED = ["_system/agreements.md", "_system/style-profile.md", "attachments/clip.md"];
const OWNER_FILES = [...SEARCHED, ...EXCLUDED];

// Searches the vault with qmd directly: there is no search command yet.
const search = (env, vault, mode) => {
  const result = spawnSync("qmd", [mode, "--json", "-n", "50", "крокодил фотосинтез"], {
    cwd: vault,
    encoding: "utf8",
    env: { ...env, PWD: vault, QMD_TRUST_LOCAL_CONFIG: "1" },
  });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout)
    .map((hit) => decodeURIComponent(hit.file).replace("qmd://vault/", ""))
    .sort();
};

test("setup, search scope, a moved vault and self-containment", { skip }, () => {
  const { home, env } = isolated();
  const parent = tmp();
  const vault = join(parent, "vault");

  assert.equal(run(env, "vault.mjs", "apply", vault).state, "unfinished");
  for (const path of OWNER_FILES) put(vault, path, `# Крокодил\n\n${WORDING}\n\n${path}\n`);
  const before = snapshot(vault);
  assert.equal(run(env, "qmd.mjs", "trial", vault).state, "ready");

  for (const mode of ["search", "vsearch", "query"]) {
    assert.deepEqual(search(env, vault, mode), [...SEARCHED].sort(), mode);
  }

  const moved = join(parent, "moved");
  renameSync(vault, moved);
  const plan = run(env, "vault.mjs", "plan", moved);
  assert.deepEqual(plan.create, []);
  assert.equal(plan.settings.action, "none");
  assert.equal(run(env, "qmd.mjs", "check", moved).index, "ok");
  assert.equal(run(env, "qmd.mjs", "trial", moved).state, "ready");
  assert.deepEqual(search(env, moved, "query"), [...SEARCHED].sort());

  const after = snapshot(moved);
  for (const path of OWNER_FILES) assert.equal(after[path], before[path], `${path} is unchanged`);
  assert.deepEqual(readdirSync(join(moved, "notes")), ["idea.md"], "no sample left");
  // Self-containment: nothing about the vault outside it, only the shared model cache.
  assert.deepEqual(Object.keys(snapshot(home)).sort(), [
    ".cache/",
    ".cache/qmd/",
    ".cache/qmd/keep",
    ".cache/qmd/models",
  ]);
});
