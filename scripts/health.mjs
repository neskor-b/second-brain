#!/usr/bin/env node
// The read-only health check of a vault (vault-health ADR-0001, contracts/cli.md). It reads the
// vault, prints one JSON report and writes nothing. Skills call `node <plugin-root>/scripts/health.mjs <vault>`.
import { lstatSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { CliError, printJson, runMain } from "./lib/cli.mjs";
import { vaultPath } from "./lib/vault-path.mjs";
import { linkedRefusal, MARKER_PATH, readMarker } from "./lib/vault-state.mjs";

const byCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const isNote = (path) => path.toLowerCase().endsWith(".md");

function isLink(path) {
  try {
    return lstatSync(path).isSymbolicLink();
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return false;
    throw error;
  }
}

function listFolder(path) {
  return readdirSync(path, { withFileTypes: true }).sort((a, b) => byCode(a.name, b.name));
}

// Refuses a folder that is not our vault, otherwise lists what it holds.
function openVault(vault) {
  let top;
  try {
    top = listFolder(vault);
  } catch (error) {
    if (error.code === "ENOENT") throw new CliError(`vault.not_vault: no vault marker in ${vault}`);
    throw new CliError(`vault.unreadable: ${vault} cannot be read (${error.code})`);
  }
  // Not `linkedPath`: a linked area such as `notes/` is only left unchecked.
  const linked = ["_system", MARKER_PATH].find((path) => isLink(join(vault, path)));
  if (linked) throw new CliError(linkedRefusal(linked));
  const marker = readMarker(vault);
  if (marker.kind === "none") throw new CliError(`vault.not_vault: no vault marker in ${vault}`);
  if (marker.kind === "bad") {
    throw new CliError(`vault.bad_marker: ${MARKER_PATH} cannot be read or has an unknown format`);
  }
  return top;
}

const pointsAtFolder = (path) => {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
};

/**
 * Every file name a link can reach, the text of every note that could be read, and what could not be
 * checked. Symbolic links are never followed. The system folder is listed only.
 */
function walk(vault, top) {
  const files = [];
  const notes = new Map();
  const unchecked = [];
  let notChecked = 0;

  const visit = (entries, prefix, system) => {
    for (const entry of entries) {
      const path = prefix + entry.name;
      const full = join(vault, path);
      const skipped = (type, reason) => {
        if (system) return;
        unchecked.push({ path, type, reason });
        if (type === "file" && isNote(path)) notChecked++;
      };
      const inSystem = system || (prefix === "" && entry.name === "_system" && entry.isDirectory());

      if (entry.isDirectory()) {
        if (entry.name.startsWith(".")) continue;
        let inner;
        try {
          inner = listFolder(full);
        } catch {
          if (!inSystem) skipped("folder", "unreadable");
          continue;
        }
        visit(inner, `${path}/`, inSystem);
      } else if (entry.isSymbolicLink()) {
        if (pointsAtFolder(full)) {
          if (!entry.name.startsWith(".")) skipped("folder", "symlink");
        } else {
          files.push(path);
          skipped("file", "symlink");
        }
      } else {
        files.push(path);
        if (system || !isNote(path)) continue;
        try {
          notes.set(path, readFileSync(full, "utf8"));
        } catch {
          skipped("file", "unreadable");
        }
      }
    }
  };
  visit(top, "", false);
  unchecked.sort((a, b) => byCode(a.path, b.path));
  return { files, notes, unchecked, notChecked };
}

function check(vault) {
  const { notes, unchecked, notChecked } = walk(vault, openVault(vault));
  return {
    vault,
    complete: unchecked.length === 0,
    counts: { notes: { checked: notes.size, notChecked }, unchecked: unchecked.length },
    unchecked,
  };
}

const usage = () => new CliError("cli.usage: health.mjs <vault> [--page N]", 2);

function parse([path, ...flags]) {
  const page = flags.length === 0 ? 1 : Number(flags[1]);
  const wellFormed = flags.length === 0 || (flags.length === 2 && flags[0] === "--page" && /^[1-9]\d*$/.test(flags[1]));
  if (!path || path.startsWith("--") || !wellFormed) throw usage();
  return { path, page };
}

await runMain(async (args) => {
  const { path } = parse(args);
  printJson(check(vaultPath(path)));
});
