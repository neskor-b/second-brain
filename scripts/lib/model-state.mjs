// What search needs on this machine and what the vault's index was built with. Read-only, and
// QMD is never started on the folder here: it is not yet accepted (vault-setup SAD §6).
import { existsSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";
import { SAMPLE_NAME } from "./search.mjs";
import { COLLECTION, COLLECTION_PATTERN, IGNORED_PATTERNS, MODELS } from "./search-settings.mjs";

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

// Opens the index read-only and hands it to `read`.
async function withIndex(vaultDir, read) {
  const { DatabaseSync } = await loadSqlite();
  const path = join(vaultDir, INDEX_PATH);
  // Without a pending write-ahead log, `immutable` keeps SQLite from creating files beside the index.
  const pending = existsSync(`${path}-wal`) && statSync(`${path}-wal`).size > 0;
  const db = new DatabaseSync(pending ? path : `${pathToFileURL(path).href}?immutable=1`, { readOnly: true });
  try {
    return read(db);
  } finally {
    db.close();
  }
}

/** The embedding models recorded for the vault's indexed documents, or for one of them. */
export const indexModels = (vaultDir, documentPath) =>
  withIndex(vaultDir, (db) =>
    db
      .prepare(
        `SELECT DISTINCT v.model AS model FROM documents d JOIN content_vectors v ON v.hash = d.hash
         WHERE d.collection = ? AND d.active = 1${documentPath ? " AND d.path = ?" : ""}`,
      )
      .all(...[COLLECTION, documentPath].filter(Boolean))
      .map((row) => row.model),
  );

// QMD reads folders from this table and skips syncing it while the settings hash matches, so an
// index from elsewhere could point it at any folder or give it a command to run.
const isGenerated = (row) =>
  row.name === COLLECTION &&
  row.path === "." &&
  row.pattern === COLLECTION_PATTERN &&
  row.ignore_patterns === JSON.stringify(IGNORED_PATTERNS) &&
  !row.update_command;

/** Whether the index holds a collection other than the generated one; false if it cannot be read. */
export async function hasForeignCollections(vaultDir) {
  if (!existsSync(join(vaultDir, INDEX_PATH))) return false;
  try {
    return await withIndex(vaultDir, (db) => {
      const table = db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'store_collections'").get();
      return Boolean(table) && !db.prepare("SELECT * FROM store_collections").all().every(isGenerated);
    });
  } catch {
    return false;
  }
}

/** @returns {Promise<"absent"|"ok"|"unreadable"|"wrong_model">} */
export async function indexState(vaultDir) {
  if (!existsSync(join(vaultDir, INDEX_PATH))) return "absent";
  if (await hasForeignCollections(vaultDir)) return "unreadable";
  try {
    const models = await indexModels(vaultDir);
    return models.every((model) => model === MODELS.embed.uri) ? "ok" : "wrong_model";
  } catch {
    return "unreadable";
  }
}

/**
 * The non-empty indexed notes that search by meaning would not fully see: a chunk without a vector,
 * or a vector of another model. `hasNotes` says whether there is any note besides a trial sample.
 * Throws when the index cannot be read.
 */
export const vectorCoverage = (vaultDir) =>
  withIndex(vaultDir, (db) => {
    const notes = db
      .prepare(
        // A document without vectors joins one empty row, which counts as neither.
        `SELECT d.path AS path, COUNT(DISTINCT CASE WHEN v.model = ?1 THEN v.seq END) AS embedded,
                MAX(v.total_chunks) AS total, COUNT(CASE WHEN v.model <> ?1 THEN 1 END) AS foreign_vectors
         FROM documents d
         JOIN content c ON c.hash = d.hash
         LEFT JOIN content_vectors v ON v.hash = d.hash
         WHERE d.collection = ?2 AND d.active = 1 AND trim(c.doc, ' ' || char(9, 10, 13)) <> ''
         GROUP BY d.path
         ORDER BY d.path`,
      )
      .all(MODELS.embed.uri, COLLECTION);
    return {
      incomplete: notes
        .filter((note) => note.foreign_vectors > 0 || note.embedded === 0 || note.embedded < note.total)
        .map((note) => note.path),
      hasNotes: notes.some((note) => !SAMPLE_NAME.test(basename(note.path))),
    };
  });
