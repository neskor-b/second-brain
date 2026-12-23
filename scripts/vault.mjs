#!/usr/bin/env node
// Creates and repairs the structure of a vault (vault-setup ADR-0002). `plan` only reads; `apply`
// adds what is missing and never writes notes or removes a file. Skills call `node <plugin-root>/scripts/vault.mjs <command> <vault>` and own the approval.
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { CliError, printJson, runMain } from "./lib/cli.mjs";
import { diffSettings, SETTINGS_PATH, settingsStatus, writeSettings } from "./lib/search-settings.mjs";
import { vaultPath } from "./lib/vault-path.mjs";
import {
  findEnclosingVault,
  isMarkerLeftover,
  linkedPath,
  linkedRefusal,
  MARKER_PATH,
  readMarker,
  writeMarker,
} from "./lib/vault-state.mjs";

const AREAS = ["notes", "maps", "sources", "attachments", "_system"];
const AGREEMENTS_PATH = "_system/agreements.md";
const STYLE_PROFILE_PATH = "_system/style-profile.md";
// What may already be there in a folder that still counts as empty (spec AC-01).
const IGNORED = { ".DS_Store": "isFile", ".obsidian": "isDirectory", ".git": "isDirectory" };

// A `_system/` without even a marker is what a run killed during its first write leaves behind.
const isLeftover = (vault, entry) =>
  entry.name === "_system" && entry.isDirectory() && readdirSync(join(vault, entry.name)).every(isMarkerLeftover);

const isEmpty = (vault) =>
  !existsSync(vault) ||
  readdirSync(vault, { withFileTypes: true }).every(
    (entry) => (Object.hasOwn(IGNORED, entry.name) && entry[IGNORED[entry.name]]()) || isLeftover(vault, entry),
  );

const isFolder = (path) => existsSync(path) && statSync(path).isDirectory();

// Refuses the wrong folder, otherwise reports what setup would do to its structure.
function inspect(vault) {
  const enclosing = findEnclosingVault(vault);
  if (enclosing) throw new CliError(`vault.nested: folder is inside the vault ${enclosing}`);

  const linked = linkedPath(vault);
  if (linked) throw new CliError(linkedRefusal(linked));

  const marker = readMarker(vault);
  if (marker.kind === "bad") {
    throw new CliError(`vault.bad_marker: ${MARKER_PATH} cannot be read or has an unknown format`);
  }
  if (marker.kind === "none" && !isEmpty(vault)) {
    throw new CliError(`vault.not_empty: the folder has content and is not a vault: ${vault}`);
  }

  const settings = settingsStatus(vault);
  if (settings === "shadowed") {
    throw new CliError(
      "vault.settings_differ: .qmd/index.yaml overrides the plugin's search settings; remove it and run setup again",
    );
  }

  const create = [
    ...(marker.kind === "none" ? [MARKER_PATH] : []),
    ...AREAS.filter((area) => !isFolder(join(vault, area))).map((area) => `${area}/`),
    ...(settings === "missing" ? [SETTINGS_PATH] : []),
  ];
  const file = (path) => ({ path, exists: existsSync(join(vault, path)) });
  return {
    vault,
    kind: marker.kind === "none" ? "new" : "existing",
    state: marker.kind === "none" ? null : marker.state,
    create,
    settings: {
      action: { missing: "create", differs: "rewrite", identical: "none" }[settings],
      diff: settings === "differs" ? diffSettings(vault) : null,
    },
    agreements: file(AGREEMENTS_PATH),
    styleProfile: file(STYLE_PROFILE_PATH),
  };
}

const REWRITE = "--rewrite-settings";

function apply(vault, flags) {
  const { create, settings } = inspect(vault);
  const rewrite = settings.action === "rewrite";
  // Checked before the marker is written, so a refusal changes nothing.
  if (rewrite && !flags.includes(REWRITE)) {
    throw new CliError("vault.settings_differ: .qmd/index.yml differs from the generated settings");
  }
  try {
    // First of all changes: whatever happens next, the vault is not reported ready (spec AC-08).
    writeMarker(vault, "unfinished");
    for (const area of AREAS) mkdirSync(join(vault, area), { recursive: true });
    if (settings.action !== "none") writeSettings(vault);
  } catch (error) {
    throw new CliError(`vault.write_failed: ${error.message}`);
  }
  return { vault, state: "unfinished", created: create, rewritten: rewrite ? [SETTINGS_PATH] : [] };
}

const commands = {
  plan: { flags: [], run: (vault) => printJson(inspect(vault)) },
  apply: { flags: [REWRITE], run: (vault, flags) => printJson(apply(vault, flags)) },
};

const usage = () => new CliError(`cli.usage: vault.mjs <${Object.keys(commands).join("|")}> <vault>`, 2);

await runMain(async ([name, path, ...flags]) => {
  const command = Object.hasOwn(commands, name ?? "") ? commands[name] : undefined;
  if (!command || !path || flags.some((flag) => !command.flags.includes(flag))) throw usage();
  command.run(vaultPath(path), flags);
});
