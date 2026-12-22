import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { MODELS, SEARCH_SETTINGS, writeSettings } from "../scripts/lib/search-settings.mjs";
import { readMarker, writeMarker } from "../scripts/lib/vault-state.mjs";
import { fakeQmd, homeWithModels, interrupt } from "./helpers/qmd.mjs";
import { put, root, runScript, snapshot, tmp } from "./helpers/vault.mjs";

const acceptedVault = (state = "unfinished") => {
  const vault = tmp();
  writeMarker(vault, state);
  writeSettings(vault);
  put(vault, "notes/mine.md", "mine");
  return vault;
};

const run = (command, vault, { qmd = fakeQmd(), home = homeWithModels(), env = {} } = {}) =>
  runScript("qmd.mjs", [command, vault], { env: { ...process.env, PATH: qmd.dir, HOME: home, ...env } });

const refused = (result, code) => {
  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stdout, "");
  const lines = result.stderr.trimEnd().split("\n");
  for (const line of lines.slice(0, -1)) assert.match(line, /^second-brain: progress: /);
  assert.ok(lines.at(-1).startsWith(`second-brain: ${code}: `), result.stderr);
  return lines.at(-1);
};

const calls = (qmd) => (existsSync(qmd.log) ? readFileSync(qmd.log, "utf8").trim().split("\n") : []);

const CACHE = "$HOME/.cache/qmd/models";
const pull = (...names) =>
  `[ "$1" = pull ] && { mkdir -p "${CACHE}"; ${names.map((name) => `: > "${CACHE}/${MODELS[name].file}"`).join("; ")}; }`;

test("download fetches the missing models and changes nothing in the vault", () => {
  const vault = acceptedVault();
  const before = snapshot(vault);
  const home = homeWithModels(["embed"]);
  const qmd = fakeQmd(pull("rerank", "expand"));
  const result = run("download", vault, { qmd, home });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {
    downloaded: ["rerank", "expand"],
    downloadBytes: MODELS.rerank.bytes + MODELS.expand.bytes,
  });
  assert.match(result.stderr, /^second-brain: progress: /);
  assert.deepEqual(calls(qmd), ["pull --progress", "pull --progress"]);
  assert.deepEqual(snapshot(vault), before);
});

test("nothing is downloaded when every model is cached", () => {
  const qmd = fakeQmd();
  const result = run("download", acceptedVault(), { qmd });
  assert.deepEqual(JSON.parse(result.stdout), { downloaded: [], downloadBytes: 0 });
  assert.deepEqual(calls(qmd), []);
});

test("a failed download keeps the vault unfinished and can be continued", () => {
  const vault = acceptedVault();
  const home = homeWithModels([]);
  const failing = fakeQmd(`${pull("embed")}; echo "network down" >&2; exit 1`);
  assert.match(
    refused(run("download", vault, { qmd: failing, home }), "models.download_failed"),
    /rerank.*run setup again/,
  );
  assert.equal(readMarker(vault).state, "unfinished");

  const again = run("download", vault, { qmd: fakeQmd(pull("rerank", "expand")), home });
  assert.deepEqual(JSON.parse(again.stdout).downloaded, ["rerank", "expand"]);
});

test("a failed pull reports why and leaves every cached model in place", () => {
  const home = homeWithModels(["embed", "rerank"]);
  const standIn = fakeQmd(`exec "${process.execPath}" "${join(root, "tests", "helpers", "stand-in-qmd.mjs")}" "$@"`);
  const temporary = tmp();
  const result = run("download", acceptedVault(), {
    qmd: standIn,
    home,
    env: { TMPDIR: temporary, FAKE_QMD: JSON.stringify({ offline: Object.values(MODELS).map((model) => model.file) }) },
  });
  assert.match(
    refused(result, "models.download_failed"),
    /expand model: .*StatusCodeError: no network \(Status code: 403\); run setup again/,
  );
  assert.deepEqual(
    readdirSync(join(home, ".cache", "qmd", "models")).sort(),
    [MODELS.rerank.file, MODELS.embed.file].sort(),
  );
  assert.deepEqual(readdirSync(temporary), []);
});

test("a terminated download stops qmd and removes its temporary folder", async () => {
  const result = await interrupt("download", acceptedVault(), { hang: "pull", home: homeWithModels([]) });
  assert.equal(result.status, 1, `${result.signal} ${result.stderr}`);
  assert.match(result.stderr, /^second-brain: models\.download_failed: .*SIGTERM/m);
  assert.equal(result.alive, false);
  assert.deepEqual(readdirSync(result.temporary), []);
});

test("a download stopped after the model file arrived fetches nothing more", async () => {
  const home = homeWithModels([]);
  const result = await interrupt("download", acceptedVault(), { hang: "pulled", home });
  assert.equal(result.status, 1, `${result.signal} ${result.stderr}`);
  assert.match(result.stderr, /^second-brain: models\.download_failed: .*SIGTERM.*run setup again$/m);
  assert.deepEqual(readFileSync(result.log, "utf8").trim().split("\n"), ["pull --progress"]);
});

test("a pull that exits 0 without the models is a failure", () => {
  refused(run("download", acceptedVault(), { home: homeWithModels([]) }), "models.download_failed");
});

test("a silent download still reports that it is waiting, and a talking one its last line", () => {
  const env = { SECOND_BRAIN_PROGRESS_MS: "50" };
  const silent = run("download", acceptedVault(), {
    qmd: fakeQmd(`sleep 0.4; ${pull("embed", "rerank", "expand")}`),
    home: homeWithModels([]),
    env,
  });
  assert.ok(silent.stderr.split("\n").filter((line) => /progress: still downloading/.test(line)).length >= 2);

  const talking = run("download", acceptedVault(), {
    qmd: fakeQmd(`printf 'model 10%%\\r\\033[2Kmodel 42%%\\r'; sleep 0.4; ${pull("embed", "rerank", "expand")}`),
    home: homeWithModels([]),
    env,
  });
  assert.match(talking.stderr, /^second-brain: progress: model 42%$/m);
});

test("download and rebuild refuse a folder that is not an accepted vault", () => {
  const qmd = fakeQmd();
  const edited = acceptedVault("ready");
  put(edited, ".qmd/index.yml", `${SEARCH_SETTINGS}# mine\n`);
  put(edited, ".qmd/index.sqlite", "old");
  for (const command of ["download", "rebuild"]) {
    refused(run(command, tmp(), { qmd }), "vault.not_vault");
    refused(run(command, edited, { qmd, home: homeWithModels([]) }), "vault.settings_differ");
  }
  assert.deepEqual(calls(qmd), []);
  assert.equal(readMarker(edited).state, "ready");
  assert.equal(snapshot(edited)[".qmd/index.sqlite"], "old");
});

test("rebuild replaces the index and touches nothing outside .qmd and the marker", () => {
  const vault = acceptedVault("ready");
  put(vault, ".qmd/index.sqlite", "broken");
  put(vault, ".qmd/index.sqlite-wal", "broken");
  const before = snapshot(vault);
  const qmd = fakeQmd(
    `[ -e .qmd/index.sqlite ] && [ "$1" = update ] && exit 9; if [ "$1" = embed ]; then echo new > .qmd/index.sqlite; fi`,
  );
  const result = run("rebuild", vault, { qmd });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { rebuilt: true });
  assert.deepEqual(calls(qmd), ["update", "embed --timeout 0"]);
  const after = snapshot(vault);
  assert.equal(after[".qmd/index.sqlite"], "new\n");
  assert.ok(!(".qmd/index.sqlite-wal" in after));
  assert.equal(readMarker(vault).state, "unfinished");
  for (const [path, content] of Object.entries(before)) {
    if (!path.startsWith(".qmd/index.sqlite") && path !== "_system/vault.json")
      assert.equal(after[path], content, path);
  }
});

test("rebuild without the models downloads nothing", () => {
  const vault = acceptedVault("ready");
  put(vault, ".qmd/index.sqlite", "old");
  const qmd = fakeQmd();
  refused(run("rebuild", vault, { qmd, home: homeWithModels(["embed"]) }), "models.missing");
  assert.deepEqual(calls(qmd), []);
  assert.equal(snapshot(vault)[".qmd/index.sqlite"], "old");
});

test("a failed rebuild leaves the vault unfinished", () => {
  const vault = acceptedVault("ready");
  const result = run("rebuild", vault, {
    qmd: fakeQmd(`if [ "$1" = embed ]; then echo "out of memory" >&2; exit 1; fi`),
  });
  assert.match(refused(result, "index.rebuild_failed"), /out of memory/);
  assert.equal(readMarker(vault).state, "unfinished");
});

test("a failure qmd reports itself names the cause, not its closing advice", () => {
  const standIn = fakeQmd(`exec "${process.execPath}" "${join(root, "tests", "helpers", "stand-in-qmd.mjs")}" "$@"`);
  const result = run("rebuild", acceptedVault(), {
    qmd: standIn,
    env: { FAKE_QMD: JSON.stringify({ htmlModel: "embed" }) },
  });
  const line = refused(result, "index.rebuild_failed");
  assert.match(line, /: Downloaded model file is an HTML page, not a GGUF model/);
  assert.doesNotMatch(line, /qmd doctor/);
});

test("a pull never looks again at the model it has just downloaded", () => {
  const home = homeWithModels(["embed", "rerank"]);
  const standIn = fakeQmd(`exec "${process.execPath}" "${join(root, "tests", "helpers", "stand-in-qmd.mjs")}" "$@"`);
  const result = run("download", acceptedVault(), {
    qmd: standIn,
    home,
    env: { FAKE_QMD: JSON.stringify({ dropsAfterDownload: true }) },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readdirSync(join(home, ".cache", "qmd", "models")).length, 3);
});
