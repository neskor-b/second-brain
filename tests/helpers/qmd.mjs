import { chmodSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { MODELS } from "../../scripts/lib/search-settings.mjs";
import { put, tmp } from "./vault.mjs";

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

/** A minimal QMD index: one active document per `[path, embedding model]`. */
export const writeIndex = (vault, documents) => {
  const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
  put(vault, ".qmd/keep");
  const db = new DatabaseSync(join(vault, ".qmd", "index.sqlite"));
  db.exec(`CREATE TABLE IF NOT EXISTS documents (collection TEXT, path TEXT, hash TEXT, active INTEGER);
           CREATE TABLE IF NOT EXISTS content_vectors (hash TEXT, seq INTEGER, model TEXT)`);
  for (const [path, model] of documents) {
    db.prepare("INSERT INTO documents VALUES ('vault', ?, ?, 1)").run(path, path);
    db.prepare("INSERT INTO content_vectors VALUES (?, 0, ?)").run(path, model);
  }
  db.close();
};
