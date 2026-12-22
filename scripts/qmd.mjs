#!/usr/bin/env node
// The only entry point to QMD (ADR-0003). Skills call
// `node <plugin-root>/scripts/qmd.mjs <command> [vault]`. Search and refresh arrive in step 4.
import { homedir } from "node:os";
import { CliError, printJson, runMain } from "./lib/cli.mjs";
import { indexState, missingPrerequisites, modelState } from "./lib/model-state.mjs";
import { parseVersion, runQmd } from "./lib/qmd-process.mjs";
import { vaultPath } from "./lib/vault-path.mjs";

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

// `vault` says whether the command takes the chosen folder.
const commands = {
  version: { vault: false, run: () => ({ qmd: parseVersion(runQmd(["--version"])) }) },
  check: { vault: true, run: check },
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
