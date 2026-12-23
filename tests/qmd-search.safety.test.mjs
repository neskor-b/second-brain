// Real qmd: a search writes nothing but the index, and reads nothing behind a nested link.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { MODELS, writeSettings } from "../scripts/lib/search-settings.mjs";
import { writeMarker } from "../scripts/lib/vault-state.mjs";
import { cached, isolatedHome, skipWithoutQmd as skip } from "./helpers/qmd.mjs";
import { put, runScript, snapshot, tmp } from "./helpers/vault.mjs";

const SECRET = "The walrus password is kept behind the lighthouse.";

const search = (vault, home) =>
  runScript("qmd.mjs", ["search", vault], {
    input: "where is the walrus password",
    env: { ...process.env, HOME: home },
    timeout: 600_000,
  });

// The vault without qmd's derived databases (the index and its embed lock), links not followed.
const owned = (vault) =>
  Object.fromEntries(Object.entries(snapshot(vault)).filter(([path]) => !/^\.qmd\/[^/]*\.sqlite/.test(path)));

const indexed = (vault) => {
  const db = new DatabaseSync(join(vault, ".qmd", "index.sqlite"), { readOnly: true });
  try {
    return db
      .prepare("SELECT path FROM documents WHERE active = 1 ORDER BY path")
      .all()
      .map((row) => row.path);
  } finally {
    db.close();
  }
};

// A home whose reranker cannot load, so that a search fails after it has refreshed the index.
const homeWithBrokenReranker = () => {
  const home = tmp();
  for (const [name, model] of Object.entries(MODELS)) {
    put(home, `.cache/qmd/models/${model.file}`, "GGUF");
    if (name === "rerank") continue;
    rmSync(join(home, ".cache/qmd/models", model.file));
    symlinkSync(join(cached, model.file), join(home, ".cache/qmd/models", model.file));
  }
  return home;
};

test("a search changes no note and follows no link inside a vault folder", { skip }, () => {
  const outside = tmp();
  put(outside, "secret.md", `# Secret\n\n${SECRET}\n`);
  put(outside, "folder/deeper.md", `# Deeper\n\n${SECRET}\n`);
  const vault = tmp();
  writeMarker(vault, "ready");
  writeSettings(vault);
  put(vault, "notes/heron.md", "# Heron\n\nA heron counts blue umbrellas.\n");
  put(vault, "maps/birds.md", "# Birds\n\n[[heron]]\n");
  symlinkSync(join(outside, "secret.md"), join(vault, "notes", "linked.md"));
  symlinkSync(join(outside, "folder"), join(vault, "notes", "linked-folder"));
  const home = isolatedHome();
  // Search needs an index that setup made; qmd makes it here as it would there.
  const made = spawnSync("qmd", ["update"], {
    cwd: vault,
    env: { ...process.env, HOME: home, PWD: vault, QMD_TRUST_LOCAL_CONFIG: "1" },
  });
  assert.equal(made.status, 0);
  const before = owned(vault);
  const linkedTo = snapshot(outside);

  const result = search(vault, home);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(!result.stdout.includes("walrus"), result.stdout);
  assert.deepEqual(indexed(vault), ["maps/birds.md", "notes/heron.md"]);
  assert.deepEqual(owned(vault), before);

  put(vault, "notes/new.md", "# New\n\nThe index has to read this.\n");
  const changed = owned(vault);
  const failed = search(vault, homeWithBrokenReranker());
  assert.equal(failed.status, 1, failed.stdout);
  assert.equal(failed.stdout, "");
  assert.match(failed.stderr, /^second-brain: search\.(not_proven|query_failed): /m);
  assert.ok(indexed(vault).includes("notes/new.md"), "it failed after the refresh");
  assert.deepEqual(owned(vault), changed);
  assert.deepEqual(snapshot(outside), linkedTo);
});

test("a changed note that qmd cannot read stops the search", { skip }, () => {
  const vault = tmp();
  writeMarker(vault, "ready");
  writeSettings(vault);
  put(vault, "notes/walrus.md", `# Walrus\n\n${SECRET}\n`);
  const home = isolatedHome();
  const made = spawnSync("qmd", ["update"], {
    cwd: vault,
    env: { ...process.env, HOME: home, PWD: vault, QMD_TRUST_LOCAL_CONFIG: "1" },
  });
  assert.equal(made.status, 0);
  put(vault, "notes/walrus.md", "# Walrus\n\nChanged since it was indexed.\n");
  chmodSync(join(vault, "notes", "walrus.md"), 0o000);
  try {
    const result = search(vault, home);
    assert.equal(result.status, 1, result.stdout);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^second-brain: index\.refresh_failed: .*notes\/walrus\.md/m);
  } finally {
    chmodSync(join(vault, "notes", "walrus.md"), 0o644);
  }
});

test("any punctuation in a thought is searched as plain text", { skip }, () => {
  const vault = tmp();
  writeMarker(vault, "ready");
  writeSettings(vault);
  put(vault, "notes/heron.md", "# Heron\n\nA heron counts blue umbrellas.\n");
  const home = isolatedHome();
  const made = spawnSync("qmd", ["update"], {
    cwd: vault,
    env: { ...process.env, HOME: home, PWD: vault, QMD_TRUST_LOCAL_CONFIG: "1" },
  });
  assert.equal(made.status, 0);
  const thoughts = ['a 5" heron', '-vec: heron "blue"-umbrellas', "lex: heron\nvec: -blue\nintent: x", "чапля — 'blue' $(x)"];
  for (const input of thoughts) {
    const result = runScript("qmd.mjs", ["search", vault], {
      input,
      env: { ...process.env, HOME: home },
      timeout: 600_000,
    });
    assert.equal(result.status, 0, `${input}: ${result.stderr}`);
    assert.doesNotMatch(result.stderr, /Expanding query/, input);
    assert.equal(JSON.parse(result.stdout).results[0].path, "notes/heron.md", input);
  }
});
