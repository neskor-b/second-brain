#!/usr/bin/env node
// The only entry point to QMD (ADR-0003). Skills call `node <plugin-root>/scripts/qmd.mjs <cmd>`.
// Subcommands: version. Search and index refresh arrive in roadmap steps 3–4.
import { CliError, printJson, runMain } from "./lib/cli.mjs";
import { parseVersion, runQmd } from "./lib/qmd-process.mjs";

const commands = {
  version: () => printJson({ qmd: parseVersion(runQmd(["--version"])) }),
};

await runMain(async ([command, ...rest]) => {
  const handler = commands[command];
  if (!handler) {
    throw new CliError(`unknown command "${command ?? ""}" (expected: ${Object.keys(commands).join(", ")})`, 2);
  }
  await handler(rest);
});
