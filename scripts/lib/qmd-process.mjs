import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CliError } from "./cli.mjs";
import { pullSettings, SETTINGS_PATH, settingsStatus } from "./search-settings.mjs";
import { linkedPath, linkedRefusal, readMarker } from "./vault-state.mjs";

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
  const linked = linkedPath(vault);
  if (linked) throw new CliError(linkedRefusal(linked));
  if (readMarker(vault).kind !== "vault") {
    throw new CliError(`vault.not_vault: no vault marker in ${vault}; run vault setup`);
  }
  if (settingsStatus(vault) !== "identical") {
    throw new CliError(
      "vault.settings_differ: .qmd/index.yml differs from the generated settings; run vault setup again",
    );
  }
}

// The one place a qmd child is configured; both runners go through its guards.
function childOptions(args, vault, env) {
  if (vault) assertAcceptedVault(vault);
  else if (args.join(" ") !== "--version") throw new CliError(`qmd ${args.join(" ")} needs a vault`);
  return { cwd: vault, env: qmdEnv(env, vault) };
}

const startFailure = (error) =>
  new CliError(error.code === "ENOENT" ? "qmd not found" : `qmd failed to start: ${error.message}`);

export function runQmd(args, { vault, env = process.env } = {}) {
  const options = childOptions(args, vault, env);
  const result = spawnSync("qmd", args, { ...options, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (result.error) throw startFailure(result.error);
  if (result.status !== 0) throw failure(args, result.status, result.stderr, result.stdout);
  return result.stdout;
}

// The lines of qmd's output, without the terminal control sequences and redraws of its progress bars.
const lines = (text) =>
  text
    // biome-ignore lint/suspicious/noControlCharactersInRegex: the escape character is what is stripped
    .replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "")
    .split(/[\r\n]+/)
    .map((line) => line.trim())
    .filter(Boolean);

// What surrounds the reason of a failure: Node's source echo, stack and version, qmd's progress,
// warnings, advice and the steps of a query.
const NOISE =
  /^(at |file:|throw |\^|[{}]|Node\.js v|QMD Warning:|Gathering information|If qmd still behaves unexpectedly)|^(Expanding query|Structured search|Searching \d|Embedding \d|Reranking \d|Strong BM25|[├└]─)|\d%/;

/** The line that says why qmd failed: its error line if there is one, else the first that is not noise. */
const reason = (stderr, stdout) => {
  const said = lines(stderr).filter((line) => !NOISE.test(line));
  return said.find((line) => /^\w*Error\b[^:]*:/.test(line)) ?? said[0] ?? lines(stdout).at(-1);
};

function failure(args, status, stderr, stdout) {
  const detail = reason(stderr ?? "", stdout ?? "");
  // The command's name only: its arguments can hold the user's whole thought.
  return new CliError(`qmd ${args[0]} exited ${status}${detail ? `: ${detail}` : ""}`);
}

/**
 * `runQmd` for work that can take minutes. Writes a progress line to stderr at once and then
 * every interval: qmd's latest output line if it said anything new, else how long it has run.
 * Returns both streams: qmd reports some failures only on stderr and still exits 0.
 */
export async function runQmdWithProgress(args, { vault, label, interval, quiet, env = process.env }) {
  return watch(args, childOptions(args, vault, env), { label, interval, quiet, env });
}

/** Downloads one model, from a temporary folder whose generated settings name no other. */
export async function pullModel(uri, { label, env = process.env }) {
  const folder = mkdtempSync(join(tmpdir(), "second-brain-pull-"));
  try {
    mkdirSync(join(folder, ".qmd"));
    // A GGUF header is all qmd checks; the name must not contain a model's file name.
    const placeholder = join(folder, "placeholder.gguf");
    writeFileSync(placeholder, "GGUF");
    writeFileSync(join(folder, SETTINGS_PATH), pullSettings(uri, placeholder));
    await watch(["pull", "--progress"], { cwd: folder, env: qmdEnv(env, folder) }, { label, env });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

// What a host or a terminal sends to stop a command.
const STOP_SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"];

// Progress is best effort: a reader that closed the pipe must not end the run before it cleans up.
process.stderr.on("error", () => {});

// While qmd runs, a stop signal kills it and fails the call, so the caller still cleans up.
// `quiet` keeps qmd's stdout out of the progress lines, for a command whose stdout is note text.
async function watch(args, options, { label, interval = 30_000, quiet = false, env }) {
  const report = (text) => process.stderr.write(`second-brain: progress: ${text}\n`);
  const every = Number(env.SECOND_BRAIN_PROGRESS_MS) || interval;
  const started = Date.now();
  report(label);
  const child = spawn("qmd", args, { ...options, stdio: ["ignore", "pipe", "pipe"] });
  let stdout = "";
  let stderr = "";
  let latest;
  const collect = (chunk, previous, shown = true) => {
    if (shown) latest = lines(chunk).at(-1) ?? latest;
    return previous + chunk;
  };
  child.stdout.setEncoding("utf8").on("data", (chunk) => {
    stdout = collect(chunk, stdout, !quiet);
  });
  child.stderr.setEncoding("utf8").on("data", (chunk) => {
    stderr = collect(chunk, stderr);
  });
  const timer = setInterval(() => {
    report(latest ?? `still ${label} (${Math.round((Date.now() - started) / 1000)} s)`);
    latest = undefined;
  }, every);
  let stoppedBy;
  const stop = (signal) => {
    stoppedBy = signal;
    child.kill("SIGKILL");
  };
  for (const signal of STOP_SIGNALS) process.on(signal, stop);
  try {
    const status = await new Promise((resolve, reject) => {
      child.on("error", (error) => reject(startFailure(error)));
      child.on("close", (code, signal) => resolve(code ?? signal));
    });
    if (stoppedBy) {
      // Marked, so that a caller running several commands does not go on to the next one.
      throw Object.assign(new CliError(`qmd ${args[0]} was interrupted by ${stoppedBy}`), { stoppedBy });
    }
    if (status !== 0) throw failure(args, status, stderr, stdout);
    return { stdout, stderr };
  } finally {
    clearInterval(timer);
    for (const signal of STOP_SIGNALS) process.off(signal, stop);
  }
}

export function parseVersion(output) {
  const match = output.match(/(\d+\.\d+\.\d+(?:[-+][\w.]+)?)/);
  if (!match) throw new CliError(`cannot parse qmd version from: ${output.trim()}`);
  return match[1];
}
