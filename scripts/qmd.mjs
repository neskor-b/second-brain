#!/usr/bin/env node
// The only entry point to QMD (ADR-0003). Skills call
// `node <plugin-root>/scripts/qmd.mjs <command> [vault]`. Search and refresh arrive in step 4.
import { rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { CliError, printJson, runMain } from "./lib/cli.mjs";
import { indexState, missingPrerequisites, modelState } from "./lib/model-state.mjs";
import { assertAcceptedVault, parseVersion, runQmd, runQmdWithProgress } from "./lib/qmd-process.mjs";
import { MODELS } from "./lib/search-settings.mjs";
import { vaultPath } from "./lib/vault-path.mjs";
import { writeMarker } from "./lib/vault-state.mjs";

const hasQmd = () => {
  try {
    runQmd(["--version"]);
    return true;
  } catch (error) {
    if (error.message === "qmd not found") return false;
    throw error;
  }
};

async function check(vault) {
  const missing = missingPrerequisites({ hasQmd: hasQmd() });
  const ok = missing.length === 0;
  return {
    prerequisites: { ok, missing },
    models: ok ? modelState(homedir()) : null,
    index: ok ? await indexState(vault) : null,
  };
}

// Fetches the missing models into the machine's shared cache; writes nothing in the vault.
async function download(vault) {
  assertAcceptedVault(vault);
  const before = modelState(homedir());
  if (before.missing.length === 0) return { downloaded: [], downloadBytes: 0 };
  let cause;
  try {
    await runQmdWithProgress(["pull", "--progress"], { vault, label: "downloading the search models" });
  } catch (error) {
    cause = error;
  }
  const [still] = modelState(homedir()).missing;
  if (cause || still) {
    const what = still ? `the ${still} model` : "the models";
    throw new CliError(`models.download_failed: could not download ${what}; run setup again`);
  }
  return { downloaded: before.missing, downloadBytes: before.downloadBytes };
}

const requireModels = () => {
  const { missing } = modelState(homedir());
  if (missing.length > 0) throw new CliError(`models.missing: not downloaded: ${missing.join(", ")}`);
};

// Indexing and embedding, without the 30-minute cap a large vault could hit.
async function indexVault(vault) {
  await runQmdWithProgress(["update"], { vault, label: "indexing the notes" });
  await runQmdWithProgress(["embed", "--timeout", "0"], { vault, label: `embedding with ${MODELS.embed.file}` });
}

// The index is the plugin's own derived file, so an unreadable or wrong one is replaced.
async function rebuild(vault) {
  assertAcceptedVault(vault);
  requireModels();
  writeMarker(vault, "unfinished");
  try {
    for (const suffix of ["", "-wal", "-shm"]) rmSync(join(vault, `.qmd/index.sqlite${suffix}`), { force: true });
    await indexVault(vault);
  } catch (error) {
    throw new CliError(`index.rebuild_failed: ${error.message}`);
  }
  return { rebuilt: true };
}

// `vault` says whether the command takes the chosen folder.
const commands = {
  version: { vault: false, run: () => ({ qmd: parseVersion(runQmd(["--version"])) }) },
  check: { vault: true, run: check },
  download: { vault: true, run: download },
  rebuild: { vault: true, run: rebuild },
};

await runMain(async ([name, ...args]) => {
  const command = Object.hasOwn(commands, name ?? "") ? commands[name] : undefined;
  if (!command) {
    throw new CliError(`unknown command "${name ?? ""}" (expected: ${Object.keys(commands).join(", ")})`, 2);
  }
  if (args.length !== (command.vault ? 1 : 0)) {
    throw new CliError(`cli.usage: qmd.mjs ${name}${command.vault ? " <vault>" : ""}`, 2);
  }
  printJson(await command.run(...args.map(vaultPath)));
});
