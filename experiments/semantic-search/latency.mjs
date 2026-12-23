// Times refresh and search on a temporary 200-note vault (semantic-search T8, spec §6).
// Usage: node latency.mjs <empty-work-dir>   Needs the real qmd and the three models cached.
import { spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { cpus, homedir, totalmem } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeSettings } from "../../scripts/lib/search-settings.mjs";
import { writeMarker } from "../../scripts/lib/vault-state.mjs";

const NOTES = 200;
const here = fileURLToPath(new URL(".", import.meta.url));
mkdirSync(process.argv[2], { recursive: true });
const work = realpathSync(process.argv[2]);
const vault = join(work, "vault");
const home = join(work, "home");
mkdirSync(join(vault, "notes"), { recursive: true });
mkdirSync(join(home, ".cache", "qmd"), { recursive: true });
symlinkSync(join(homedir(), ".cache", "qmd", "models"), join(home, ".cache", "qmd", "models"));
writeMarker(vault, "ready");
writeSettings(vault);

// Notes of real length: each takes its paragraphs from the fixture notes of the retrieval test.
const fixtures = join(here, "..", "..", "tests", "fixtures", "semantic-search");
const queries = readFileSync(join(fixtures, "queries.tsv"), "utf8").trim().split("\n").slice(1);
const paragraphs = [...new Set(queries.map((line) => line.split("\t")[1]))].flatMap((title) =>
  readFileSync(join(fixtures, "notes", `${title}.md`), "utf8")
    .split("\n\n")
    .slice(1)
    .map((paragraph) => paragraph.trim()),
);
const note = (i) =>
  `# Нотатка ${i}\n\n${[0, 1, 2].map((k) => paragraphs[(i * (k + 1) + k * 7) % paragraphs.length]).join("\n\n")}\n`;
for (let i = 0; i < NOTES; i++) writeFileSync(join(vault, "notes", `note-${i}.md`), note(i));

const env = { ...process.env, HOME: home, PWD: vault, QMD_TRUST_LOCAL_CONFIG: "1" };
const timed = (command, args, options) => {
  const started = performance.now();
  const result = spawnSync(command, args, { cwd: vault, env, encoding: "utf8", ...options });
  if (result.status !== 0) throw new Error(`${command} ${args.join(" ")}: ${result.stderr}`);
  return (performance.now() - started) / 1000;
};
const refresh = () => timed("qmd", ["update"]) + timed("qmd", ["embed", "--timeout", "0"]);
const report = (name, runs, target, value) =>
  console.log(
    `${name}: ${value.toFixed(2)} s (target ≤ ${target} s, ${value <= target ? "met" : "MISSED"}); runs ${runs
      .map((run) => run.toFixed(2))
      .join(", ")}`,
  );

console.log(`${cpus()[0].model}, ${Math.round(totalmem() / 2 ** 30)} GB; ${NOTES} notes`);
console.log(`first index of all notes: ${refresh().toFixed(1)} s`);

const unchanged = Array.from({ length: 5 }, refresh);
report("refresh, nothing changed (worst of 5)", unchanged, 1, Math.max(...unchanged));

const oneChanged = Array.from({ length: 5 }, (_, i) => {
  appendFileSync(join(vault, "notes", `note-${i}.md`), `\nДодано під час заміру ${i}.\n`);
  return refresh();
});
report("refresh, one note changed (worst of 5)", oneChanged, 3, Math.max(...oneChanged));

const script = join(here, "..", "..", "scripts", "qmd.mjs");
const searches = queries.slice(0, 20).map((line) =>
  timed(process.execPath, [script, "search", vault], { input: line.split("\t")[2] }),
);
const p95 = [...searches].sort((a, b) => a - b)[Math.ceil(searches.length * 0.95) - 1];
report("search with a new query, refresh included (p95 of 20)", searches, 10, p95);
