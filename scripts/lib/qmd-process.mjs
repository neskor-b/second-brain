import { spawnSync } from "node:child_process";
import { CliError } from "./cli.mjs";
import { settingsStatus } from "./search-settings.mjs";
import { readMarker } from "./vault-state.mjs";

// Variables that would point QMD at another config, index or models (experiments/vault-setup).
const REDIRECTS = [
  "QMD_CONFIG_DIR",
  "XDG_CONFIG_HOME",
  "XDG_CACHE_HOME",
  "INDEX_PATH",
  "QMD_EMBED_MODEL",
  "QMD_RERANK_MODEL",
  "QMD_GENERATE_MODEL",
];

// Every qmd child process must trust the local config, or QMD silently falls back to its
// default embedding model (experiments/retrieval-uk/RESULTS.md, Findings 4–5; ADR-0003).
// PWD is set too: QMD resolves relative paths from it, not from the working directory.
export function qmdEnv(baseEnv = process.env, vault) {
  const env = { ...baseEnv, QMD_TRUST_LOCAL_CONFIG: "1" };
  for (const name of REDIRECTS) delete env[name];
  if (vault) env.PWD = vault;
  return env;
}

// Trusting the config is safe only for the file the plugin generates (SAD §11).
export function assertAcceptedVault(vault) {
  if (readMarker(vault).kind !== "vault") {
    throw new CliError(`vault.not_vault: no vault marker in ${vault}`);
  }
  if (settingsStatus(vault) !== "identical") {
    throw new CliError("vault.settings_differ: .qmd/index.yml differs from the generated settings");
  }
}

export function runQmd(args, { vault, env = process.env } = {}) {
  if (vault) assertAcceptedVault(vault);
  else if (args.join(" ") !== "--version") throw new CliError(`qmd ${args.join(" ")} needs a vault`);
  const result = spawnSync("qmd", args, {
    cwd: vault,
    encoding: "utf8",
    env: qmdEnv(env, vault),
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.error?.code === "ENOENT") throw new CliError("qmd not found");
  if (result.error) throw new CliError(`qmd failed to start: ${result.error.message}`);
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || "").trim().split("\n")[0];
    throw new CliError(`qmd ${args.join(" ")} exited ${result.status}${detail ? `: ${detail}` : ""}`);
  }
  return result.stdout;
}

export function parseVersion(output) {
  const match = output.match(/(\d+\.\d+\.\d+(?:[-+][\w.]+)?)/);
  if (!match) throw new CliError(`cannot parse qmd version from: ${output.trim()}`);
  return match[1];
}
