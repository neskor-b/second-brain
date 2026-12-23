import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { MODELS } from "../../scripts/lib/search-settings.mjs";
import { put, root, tmp } from "./vault.mjs";

// The real tool and models. Tests that need them are skipped, never downloading, when they are absent.
export const cached = join(homedir(), ".cache", "qmd", "models");
export const skipWithoutQmd =
  (spawnSync("qmd", ["--version"]).status !== 0 ||
    Object.values(MODELS).some((model) => !existsSync(join(cached, model.file)))) &&
  "real qmd or its models are absent";

/** A HOME of its own that shares the machine's model cache. */
export const isolatedHome = () => {
  const home = tmp();
  put(home, ".cache/qmd/keep");
  symlinkSync(cached, join(home, ".cache", "qmd", "models"));
  return home;
};

/** A HOME whose QMD model cache holds empty stand-ins for the named models. */
export const homeWithModels = (names = Object.keys(MODELS)) => {
  const home = tmp();
  for (const name of names) put(home, `.cache/qmd/models/${MODELS[name].file}`);
  return home;
};

/** A stand-in `qmd` in its own folder; `body` is shell run after the call is logged. */
export const fakeQmd = (body = "") => {
  const dir = tmp();
  const log = join(dir, "calls");
  writeFileSync(
    join(dir, "qmd"),
    `#!/bin/sh\nPATH=/usr/bin:/bin\necho "$@" >> "${log}"\n[ "$1" = "--version" ] && { echo "qmd 2.9.0"; exit 0; }\n${body}\n`,
  );
  chmodSync(join(dir, "qmd"), 0o755);
  return { dir, log };
};

/**
 * Runs `qmd.mjs` against a stand-in that hangs in `hang`, sends SIGTERM once it does, and resolves
 * with the result and whether the hanging process is still alive.
 */
export const interrupt = async (command, vault, { hang, home }) => {
  const qmd = fakeQmd(`exec "${process.execPath}" "${join(root, "tests", "helpers", "stand-in-qmd.mjs")}" "$@"`);
  const pidFile = join(tmp(), "pid");
  const temporary = tmp();
  const env = {
    ...process.env,
    PATH: qmd.dir,
    HOME: home,
    TMPDIR: temporary,
    FAKE_QMD: JSON.stringify({ hang, pidFile }),
  };
  const child = spawn(process.execPath, [join(root, "scripts", "qmd.mjs"), command, vault], { env });
  let stderr = "";
  child.stderr.on("data", (chunk) => {
    stderr += chunk;
  });
  const closed = new Promise((resolve) => child.on("close", (status, signal) => resolve({ status, signal })));
  while (!existsSync(pidFile) || !readFileSync(pidFile, "utf8")) await setTimeout(20);
  child.kill("SIGTERM");
  const result = await closed;
  let alive = true;
  try {
    process.kill(Number(readFileSync(pidFile, "utf8")), "SIGKILL");
  } catch {
    alive = false;
  }
  return { ...result, stderr, alive, temporary, log: qmd.log };
};

/**
 * A minimal QMD index: one document per `[path, embedding model, options]`. A null model leaves the
 * document without vectors; `chunks` of its `total` chunks are embedded.
 */
export const writeIndex = (vault, documents) => {
  const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
  put(vault, ".qmd/keep");
  const db = new DatabaseSync(join(vault, ".qmd", "index.sqlite"));
  db.exec(`CREATE TABLE IF NOT EXISTS documents (collection TEXT, path TEXT, hash TEXT, active INTEGER);
           CREATE TABLE IF NOT EXISTS content (hash TEXT PRIMARY KEY, doc TEXT);
           CREATE TABLE IF NOT EXISTS content_vectors (hash TEXT, seq INTEGER, model TEXT, total_chunks INTEGER)`);
  for (const [path, model, { text = "A note.", total = 1, chunks = total, active = 1 } = {}] of documents) {
    db.prepare("INSERT INTO documents VALUES ('vault', ?, ?, ?)").run(path, path, active);
    db.prepare("INSERT INTO content VALUES (?, ?)").run(path, text);
    for (let seq = 0; model !== null && seq < chunks; seq++) {
      db.prepare("INSERT INTO content_vectors VALUES (?, ?, ?, ?)").run(path, seq, model, total);
    }
  }
  db.close();
};
