import { spawnSync } from "node:child_process";
import { CliError } from "./cli.mjs";

// Every qmd child process must trust the local config, or QMD silently falls back to its
// default embedding model (experiments/retrieval-uk/RESULTS.md, Findings 4–5; ADR-0003).
export function qmdEnv(baseEnv = process.env) {
  return { ...baseEnv, QMD_TRUST_LOCAL_CONFIG: "1" };
}

export function runQmd(args, { env = process.env } = {}) {
  const result = spawnSync("qmd", args, { encoding: "utf8", env: qmdEnv(env) });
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
