// What search needs on this machine and what the vault's index was built with. Read-only, and
// QMD is never started on the folder here: it is not yet accepted (vault-setup SAD §6).
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { COLLECTION, MODELS } from "./search-settings.mjs";

const MIN_NODE = [22, 13];
const SQLITE_PATHS = [process.env.BREW_PREFIX, "/opt/homebrew", "/usr/local"]
  .filter(Boolean)
  .map((prefix) => join(prefix, "opt", "sqlite", "lib", "libsqlite3.dylib"));

const INDEX_PATH = ".qmd/index.sqlite";

export function missingPrerequisites({ nodeVersion = process.versions.node, sqlitePaths = SQLITE_PATHS, hasQmd }) {
  const [major, minor] = nodeVersion.split(".").map(Number);
  const missing = [];
  if (major < MIN_NODE[0] || (major === MIN_NODE[0] && minor < MIN_NODE[1])) {
    missing.push({ name: "node", howToGet: "brew install node (version 22.13 or newer)" });
  }
  if (!hasQmd) missing.push({ name: "qmd", howToGet: "npm install -g @tobilu/qmd" });
  if (!sqlitePaths.some((path) => existsSync(path))) missing.push({ name: "sqlite", howToGet: "brew install sqlite" });
  return missing;
}

/** Which models are not in QMD's shared cache. A partial download has another file name. */
export function modelState(home) {
  const cache = join(home, ".cache", "qmd", "models");
  const missing = Object.entries(MODELS).filter(([, model]) => !existsSync(join(cache, model.file)));
  return {
    missing: missing.map(([name]) => name),
    downloadBytes: missing.reduce((sum, [, model]) => sum + model.bytes, 0),
  };
}

// Loaded on first use, so an old Node can still report itself as a missing prerequisite.
// The warning some Node 22 releases print would break the one-line stderr contract.
async function loadSqlite() {
  const emitWarning = process.emitWarning;
  process.emitWarning = () => {};
  try {
    return await import("node:sqlite");
  } finally {
    process.emitWarning = emitWarning;
  }
}

/** The embedding models recorded for the vault's indexed documents, or for one of them. */
export async function indexModels(vaultDir, documentPath) {
  const { DatabaseSync } = await loadSqlite();
  const path = join(vaultDir, INDEX_PATH);
  // Without a pending write-ahead log, `immutable` keeps SQLite from creating files beside the index.
  const pending = existsSync(`${path}-wal`) && statSync(`${path}-wal`).size > 0;
  const db = new DatabaseSync(pending ? path : `${pathToFileURL(path).href}?immutable=1`, { readOnly: true });
  try {
    const rows = db
      .prepare(
        `SELECT DISTINCT v.model AS model FROM documents d JOIN content_vectors v ON v.hash = d.hash
         WHERE d.collection = ? AND d.active = 1${documentPath ? " AND d.path = ?" : ""}`,
      )
      .all(...[COLLECTION, documentPath].filter(Boolean));
    return rows.map((row) => row.model);
  } finally {
    db.close();
  }
}

/** @returns {Promise<"absent"|"ok"|"unreadable"|"wrong_model">} */
export async function indexState(vaultDir) {
  if (!existsSync(join(vaultDir, INDEX_PATH))) return "absent";
  try {
    const models = await indexModels(vaultDir);
    return models.every((model) => model === MODELS.embed.uri) ? "ok" : "wrong_model";
  } catch {
    return "unreadable";
  }
}
