// The vault marker (`_system/vault.json`) is how the plugin recognises its vault and records
// whether its search has been proven (vault-setup SAD §8).
import { lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

export const MARKER_PATH = "_system/vault.json";

const PLUGIN = "second-brain";
const FORMAT = 1;
const STATES = ["unfinished", "ready"];

/**
 * @returns {{kind: "none"} | {kind: "vault", state: "unfinished"|"ready"} | {kind: "bad", ours: boolean}}
 * `ours` tells a damaged or newer marker of this plugin from a file nobody can attribute.
 */
export function readMarker(vaultDir) {
  let text;
  try {
    text = readFileSync(join(vaultDir, MARKER_PATH), "utf8");
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return { kind: "none" };
    return { kind: "bad", ours: false };
  }
  let marker;
  try {
    marker = JSON.parse(text);
  } catch {
    return { kind: "bad", ours: false };
  }
  if (marker?.plugin !== PLUGIN) return { kind: "none" };
  if (marker.format !== FORMAT || !STATES.includes(marker.state)) return { kind: "bad", ours: true };
  return { kind: "vault", state: marker.state };
}

/** A temporary file a killed `writeMarker` can leave beside the marker. */
export const isMarkerLeftover = (name) => /^vault\.json\.\d+\.tmp$/.test(name);

// Writes through a temporary file, so a killed run never leaves a half marker.
export function writeMarker(vaultDir, state) {
  if (!STATES.includes(state)) throw new TypeError(`unknown marker state "${state}"`);
  const path = join(vaultDir, MARKER_PATH);
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  try {
    writeFileSync(temporary, `${JSON.stringify({ plugin: PLUGIN, format: FORMAT, state }, null, 2)}\n`);
    renameSync(temporary, path);
  } finally {
    rmSync(temporary, { force: true });
  }
}

// The real path of a folder that may not exist yet: resolve what exists, keep the rest.
export function realPath(path) {
  const absolute = resolve(path);
  try {
    return realpathSync.native(absolute);
  } catch (error) {
    if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
    const parent = dirname(absolute);
    return parent === absolute ? absolute : join(realPath(parent), basename(absolute));
  }
}

// Everything setup or QMD writes into or deletes from; a link there would lead outside the vault.
// A folder comes before what is inside it.
const OWN_PATHS = [".qmd", ".qmd/index.sqlite", "_system", "notes", "maps", "sources", "attachments"];

/** The first of them that is a symbolic link, or undefined. */
export const linkedPath = (vaultDir) =>
  OWN_PATHS.find((path) => {
    try {
      return lstatSync(join(vaultDir, path)).isSymbolicLink();
    } catch (error) {
      if (error.code === "ENOENT" || error.code === "ENOTDIR") return false;
      throw error;
    }
  });

export const linkedRefusal = (path) =>
  `vault.linked_folder: ${path} is a link; the plugin writes only inside the vault, so replace it with a real one`;

/** The nearest vault strictly above `path`, or null. */
export function findEnclosingVault(path) {
  let current = realPath(path);
  while (dirname(current) !== current) {
    current = dirname(current);
    const marker = readMarker(current);
    if (marker.kind === "vault" || (marker.kind === "bad" && marker.ours)) return current;
  }
  return null;
}
