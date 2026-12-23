import assert from "node:assert/strict";
import { existsSync, readFileSync, renameSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { writeSettings } from "../scripts/lib/search-settings.mjs";
import { writeMarker } from "../scripts/lib/vault-state.mjs";
import { fakeQmd, homeWithModels, writeIndex } from "./helpers/qmd.mjs";
import { put, root, runScript, snapshot, tmp } from "./helpers/vault.mjs";

const STAND_IN = join(root, "tests", "helpers", "stand-in-qmd.mjs");
const SAMPLE = "second-brain-trial-00000000-0000-4000-8000-000000000000";

const readyVault = (notes = { heron: "A heron counts umbrellas.", owl: "An owl sleeps." }) => {
  const vault = tmp();
  writeMarker(vault, "ready");
  writeSettings(vault);
  writeIndex(vault, []);
  put(vault, "notes/.keep");
  for (const [name, text] of Object.entries(notes)) put(vault, `notes/${name}.md`, text);
  return vault;
};

const search = (
  vault,
  { input = "a thought", behaviour = {}, home = homeWithModels(), qmd, path, args = [vault], env = {} } = {},
) => {
  const fake = qmd ?? fakeQmd(`exec "${process.execPath}" "${STAND_IN}" "$@"`);
  const result = runScript("qmd.mjs", ["search", ...args], {
    input,
    env: { ...process.env, PATH: path ?? fake.dir, HOME: home, FAKE_QMD: JSON.stringify(behaviour), ...env },
  });
  const calls = existsSync(fake.log) ? readFileSync(fake.log, "utf8").trim().split("\n") : [];
  return { ...result, calls: calls.filter((call) => call !== "--version") };
};

// The vault without the derived index: what search must never change.
const owned = (vault) =>
  Object.fromEntries(Object.entries(snapshot(vault)).filter(([path]) => !path.startsWith(".qmd/")));

const succeeded = (result) => {
  assert.equal(result.status, 0, result.stderr);
  for (const line of result.stderr.trimEnd().split("\n")) assert.match(line, /^second-brain: progress: /);
  return JSON.parse(result.stdout).results;
};

const refused = (result, code, status = 1) => {
  assert.equal(result.status, status, result.stderr);
  assert.equal(result.stdout, "");
  const errors = result.stderr
    .trimEnd()
    .split("\n")
    .filter((line) => !line.startsWith("second-brain: progress: "));
  assert.equal(errors.length, 1, result.stderr);
  assert.ok(errors[0].startsWith(`second-brain: ${code}: `), result.stderr);
  return errors[0];
};

const commands = (result) => result.calls.map((call) => call.split(" ")[0]);

test("a search refreshes, queries and returns related notes without changing the vault", () => {
  const vault = readyVault();
  const before = owned(vault);
  const result = search(vault, { input: 'lex: a "heron"\nunder $(a) bridge' });
  assert.deepEqual(succeeded(result), [
    { path: "notes/heron.md", title: "heron", score: 1, snippet: "A heron counts umbrellas." },
    { path: "notes/owl.md", title: "owl", score: 0.5, snippet: "An owl sleeps." },
  ]);
  assert.deepEqual(result.calls, [
    "update",
    "embed --timeout 0",
    // One argument of two lines: keywords and meaning, and nothing for qmd to expand.
    'query --json --explain -n 10 -c vault -- lex: a "heron" under $(a) bridge',
    'vec: a "heron" under $(a) bridge',
  ]);
  assert.match(result.stderr, /progress: indexing the notes\n[\s\S]*progress: embedding[\s\S]*progress: searching/);
  assert.deepEqual(owned(vault), before);
});

test("the search sees notes added, renamed and removed since the last one", () => {
  const vault = readyVault();
  succeeded(search(vault));
  rmSync(join(vault, "notes/owl.md"));
  renameSync(join(vault, "notes/heron.md"), join(vault, "notes/Чапля.md"));
  put(vault, "notes/new.md", "New.");
  assert.deepEqual(
    succeeded(search(vault)).map((result) => result.path),
    ["notes/new.md", "notes/Чапля.md"],
  );
});

test("a leftover trial sample is never returned", () => {
  const vault = readyVault({ [SAMPLE]: "A sample.", heron: "A heron." });
  assert.deepEqual(
    succeeded(search(vault)).map((result) => result.path),
    ["notes/heron.md"],
  );
});

test("a wrong call or a blank thought exits 2 and runs no qmd", () => {
  const vault = readyVault();
  for (const input of ["", " \n\t", "lex:\n"]) {
    const result = search(vault, { input });
    refused(result, "search.empty_query", 2);
    assert.deepEqual(result.calls, []);
  }
  assert.match(refused(search(vault, { args: [] }), "cli.usage", 2), /qmd\.mjs search <vault>/);
  refused(search(vault, { args: ["relative"] }), "vault.bad_path");
});

const unaccepted = {
  "vault.linked_folder": (vault) => {
    renameSync(join(vault, "notes"), join(vault, "elsewhere"));
    symlinkSync(join(vault, "elsewhere"), join(vault, "notes"));
  },
  "vault.not_vault": (vault) => rmSync(join(vault, "_system/vault.json")),
  "vault.settings_differ": (vault) => put(vault, ".qmd/index.yml", "collections: {}\n"),
  "search.not_ready": (vault) => writeMarker(vault, "unfinished"),
  "index.absent": (vault) => rmSync(join(vault, ".qmd/index.sqlite")),
  "index.unreadable": (vault) => put(vault, ".qmd/index.sqlite", "not a database".repeat(100)),
  "index.wrong_model": (vault) => writeIndex(vault, [["notes/a.md", "hf:other/model.gguf"]]),
  "index.foreign_collections": (vault) => {
    const db = new DatabaseSync(join(vault, ".qmd/index.sqlite"));
    db.exec(`CREATE TABLE store_collections (name TEXT, path TEXT, pattern TEXT, ignore_patterns TEXT, update_command TEXT);
             INSERT INTO store_collections VALUES ('more', '/Users', '**/*.md', NULL, NULL)`);
    db.close();
  },
};

test("each unmet precondition names its code and fix, runs no qmd and changes nothing", () => {
  for (const [code, spoil] of Object.entries(unaccepted)) {
    const vault = readyVault();
    spoil(vault);
    const before = snapshot(vault);
    const result = search(vault);
    assert.match(refused(result, code), code === "vault.linked_folder" ? /replace it/ : /run vault setup/);
    assert.deepEqual(result.calls, [], code);
    assert.deepEqual(snapshot(vault), before, code);
  }
});

test("a missing prerequisite or model is named and nothing is downloaded", () => {
  const vault = readyVault();
  assert.match(
    refused(search(vault, { path: "/nonexistent" }), "search.prerequisite_missing"),
    /npm install -g @tobilu\/qmd/,
  );
  const result = search(vault, { home: homeWithModels(["embed", "expand"]) });
  assert.match(refused(result, "models.missing"), /rerank.*run vault setup/);
  assert.deepEqual(result.calls, []);
});

test("a failed refresh stops before the query", () => {
  for (const command of ["update", "embed"]) {
    const result = search(readyVault(), { behaviour: { fail: command } });
    assert.match(refused(result, "index.refresh_failed"), /model failed to load.*retry/);
    assert.ok(!commands(result).includes("query"), command);
  }
});

test("a failed or unreadable query shows no results", () => {
  const vault = readyVault();
  assert.match(
    refused(search(vault, { behaviour: { fail: "query" } }), "search.query_failed"),
    /model failed to load.*retry/,
  );
  refused(search(vault, { behaviour: { garbage: "query" } }), "search.query_failed");
});

test("a failed query does not repeat the thought in its error", () => {
  const line = refused(
    search(readyVault(), { input: "a private thought", behaviour: { fail: "query" } }),
    "search.query_failed",
  );
  assert.match(line, /qmd query exited 1/);
  assert.doesNotMatch(line, /private/);
});

test("qmd's query banner is not given as the reason of a failure", () => {
  const behaviour = { warns: { query: "Structured search: 2 queries (lex+vec)" }, killed: "query" };
  const line = refused(search(readyVault(), { behaviour }), "search.query_failed");
  assert.match(line, /qmd query exited 137; retry$/);
});

test("a thought too long to search whole is refused and the fix is named", () => {
  const overflow =
    "Error: The input lengths of some of the given documents exceed the context size. Try to increase the context size to at least 4324 or use another model that supports longer contexts.";
  const cases = [
    { warns: { query: "Embedding 1 query...⚠ Batch text truncated to fit embedding context (2048 tokens)" } },
    { warns: { query: "⚠ Text truncated to fit embedding context (2048 tokens)" } },
    { crashes: { query: overflow } },
  ];
  for (const behaviour of cases) {
    const line = refused(search(readyVault(), { behaviour }), "search.thought_too_long");
    assert.match(line, /shorten it or split it/, line);
  }
});

test("a thought that quotes qmd's own messages is searched like any other", () => {
  const thoughts = [
    "When an answer is cut off, increase the context size of the model",
    "Semantic search systems need embeddings of every note",
    "Reranker unavailable errors should fail closed",
    "Text truncated to fit embedding context is a warning",
  ];
  for (const input of thoughts) succeeded(search(readyVault(), { input }));
});

// Over the system's limit for the arguments of one process.
test("a thought too long to hand to qmd is refused as too long", () => {
  const result = search(readyVault(), { input: "a".repeat(2_000_000) });
  assert.match(refused(result, "search.thought_too_long"), /shorten it or split it/);
});

// qmd crashes on some texts the system still hands to it, so the length is limited before that.
test("a thought over 100,000 characters is refused before qmd searches it", () => {
  const result = search(readyVault(), { input: "а".repeat(100_001) });
  assert.match(refused(result, "search.thought_too_long"), /shorten it or split it/);
  assert.ok(!commands(result).includes("query"));
  succeeded(search(readyVault(), { input: "а".repeat(100_000) }));
});

test("a note qmd could not read is named and nothing is searched", () => {
  const warnings = {
    "owl.md": "⚠ Skipped unreadable file: notes/owl.md (EACCES)",
    "huge.md": "⚠ Skipped file over 10 MB: notes/huge.md",
    "Collection root": "⚠ Collection root not found, index left unchanged: notes",
  };
  for (const [named, warning] of Object.entries(warnings)) {
    const result = search(readyVault(), { behaviour: { warns: { update: warning } } });
    assert.match(refused(result, "index.refresh_failed"), new RegExp(`${named}.*retry`));
    assert.ok(!commands(result).includes("query"), named);
  }
  const outside = "⚠ Skipped file outside collection: notes/link.md";
  succeeded(search(readyVault(), { behaviour: { warns: { update: outside } } }));
});

test("a search that overlaps another one says so and blames no note", () => {
  const result = search(readyVault(), { behaviour: { embedBusy: true } });
  assert.match(refused(result, "index.refresh_failed"), /another search is refreshing.*retry/);
  assert.ok(!commands(result).includes("query"));
});

// Runs for real time: the interval is the contract's, not one a test chose.
test("a long step reports progress at intervals of at most 15 seconds", () => {
  const result = search(readyVault(), {
    behaviour: { slow: { command: "update", ms: 16_000 } },
    env: { SECOND_BRAIN_PROGRESS_MS: "" },
  });
  succeeded(result);
  assert.match(result.stderr, /progress: still indexing the notes \(15 s\)/);
});

test("a weakened search returns no results, though qmd succeeds", () => {
  const cases = {
    reranker: { rerankFails: true },
    "reranker did not score": { rerankScores: [0.9, 0] },
    "reranker did not run": { rerankScores: [0.5, 0.5] },
    "could not be embedded": { warns: { query: "Embedding error for text: Error: no memory" } },
    "did not score every": { noExplain: true },
    "search by meaning": { vectorScores: [[], []] },
    "no result": { miss: "query" },
  };
  for (const [part, behaviour] of Object.entries(cases)) {
    const line = refused(search(readyVault(), { behaviour }), "search.not_proven");
    assert.match(line, new RegExp(`${part}.*run vault setup again`), line);
  }
});

test("a note that could not be embedded is named and nothing is searched", () => {
  const result = search(readyVault(), { behaviour: { unembedded: "owl.md" } });
  assert.match(refused(result, "index.incomplete_vectors"), /notes\/owl\.md.*retry/);
  assert.ok(!commands(result).includes("query"));
});

test("an empty result is accepted only when there is no note to find", () => {
  for (const notes of [{}, { [SAMPLE]: "A sample." }, { empty: "" }]) {
    const behaviour = notes.empty === "" ? { miss: "query", unembedded: "empty.md" } : { miss: "query" };
    assert.deepEqual(succeeded(search(readyVault(notes), { behaviour })), []);
  }
});
