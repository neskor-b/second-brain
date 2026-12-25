// Times `qmd.mjs related` on a temporary 200-note vault (link-command T12, spec §6).
// Usage: node latency.mjs <empty-work-dir>   Needs the real qmd and the three models cached.
import { spawn } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { cpus, homedir, totalmem } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeSettings } from "../../scripts/lib/search-settings.mjs";
import { writeMarker } from "../../scripts/lib/vault-state.mjs";

const NOTES = 200;
const RUNS = 20;
const here = fileURLToPath(new URL(".", import.meta.url));
mkdirSync(process.argv[2], { recursive: true });
const work = realpathSync(process.argv[2]);
const vault = join(work, "vault");
const home = join(work, "home");
mkdirSync(join(vault, "notes"), { recursive: true });
mkdirSync(join(home, ".cache", "qmd"), { recursive: true });
symlinkSync(join(homedir(), ".cache", "qmd", "models"), join(home, ".cache", "qmd", "models"));
writeMarker(vault, "unfinished");
writeSettings(vault);
for (const path of ["_system/agreements.md", "_system/style-profile.md"]) writeFileSync(join(vault, path), "");

// Notes of real length: each takes its paragraphs from the fixture notes of the retrieval test.
const fixtures = join(here, "..", "..", "tests", "fixtures", "semantic-search");
const queries = readFileSync(join(fixtures, "queries.tsv"), "utf8").trim().split("\n").slice(1);
const paragraphs = [...new Set(queries.map((line) => line.split("\t")[1]))].flatMap((title) =>
  readFileSync(join(fixtures, "notes", `${title}.md`), "utf8")
    .split("\n\n")
    .slice(1)
    .map((paragraph) => paragraph.trim()),
);
const pick = (i) => paragraphs[i % paragraphs.length];
const note = (i) => `# Нотатка ${i}\n\n${[0, 1, 2].map((k) => pick(i * (k + 1) + k * 7)).join("\n\n")}\n`;
for (let i = 0; i < NOTES; i++) writeFileSync(join(vault, "notes", `note-${i}.md`), note(i));

// A note of as many paragraphs as fit in `limit` characters, different ones for each `seed`.
const named = (name, seed, limit) => {
  let text = `# ${name}\n`;
  for (let i = seed; text.length + pick(i).length + 2 <= limit; i++) text += `\n${pick(i)}\n`;
  writeFileSync(join(vault, "notes", `${name}.md`), text);
  return { path: `notes/${name}.md`, characters: text.length };
};
const usual = Array.from({ length: RUNS }, (_, i) => named(`named-${i}`, i * 3, 4000));
const long = named("long", 1, 16_000);

const env = { ...process.env, HOME: home };
/** Runs a command of qmd.mjs; `gap` is the longest wait, in seconds, without a progress line. */
const run = (command, input) =>
  new Promise((resolve, reject) => {
    const started = performance.now();
    let last = started;
    let gap = 0;
    let stdout = "";
    let stderr = "";
    const child = spawn(process.execPath, [join(here, "..", "..", "scripts", "qmd.mjs"), command, vault], { env });
    const heard = () => {
      const now = performance.now();
      gap = Math.max(gap, (now - last) / 1000);
      last = now;
    };
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
      heard();
    });
    child.on("close", (status) => {
      heard();
      if (status !== 0) reject(new Error(`${command}: ${stderr}`));
      else resolve({ seconds: (performance.now() - started) / 1000, gap, result: JSON.parse(stdout) });
    });
    child.stdin.end(input);
  });
const related = ({ path }) => run("related", JSON.stringify({ path, skipHeadings: [] }));

console.log(`${cpus()[0].model}, ${Math.round(totalmem() / 2 ** 30)} GB; ${NOTES} notes plus ${RUNS + 1} named`);
console.log(`setup, first index included: ${(await run("trial", "")).seconds.toFixed(1)} s`);

const searches = [];
for (const each of usual) searches.push({ ...each, ...(await related(each)) });
const times = searches.map((search) => search.seconds);
const p95 = [...times].sort((a, b) => a - b)[Math.ceil(times.length * 0.95) - 1];
const characters = searches.map((search) => search.characters);
console.log(
  `related, note of ${Math.min(...characters)} to ${Math.max(...characters)} characters, nothing changed (p95 of ${RUNS}): ${p95.toFixed(2)} s (target ≤ 20 s, ${p95 <= 20 ? "met" : "MISSED"})`,
);
console.log(`runs: ${times.map((time) => time.toFixed(2)).join(", ")}`);
console.log(`searched parts per run: ${searches.map((search) => search.result.searchedParts).join(", ")}`);
console.log(`candidates per run: ${searches.map((search) => search.result.candidates.length).join(", ")}`);

for (let i = 0; i < NOTES; i++) appendFileSync(join(vault, "notes", `note-${i}.md`), `\nДодано під час заміру ${i}.\n`);
const changed = await related(usual[0]);
console.log(
  `related after all ${NOTES} notes changed: ${changed.seconds.toFixed(1)} s, longest wait without progress ${changed.gap.toFixed(1)} s (target ≤ 30 s, ${changed.gap <= 30 ? "met" : "MISSED"})`,
);

const split = await related(long);
console.log(
  `long note of ${long.characters} characters (information only): ${split.seconds.toFixed(1)} s, ${split.result.searchedParts} parts searched, ${split.result.skippedParts.length} skipped, longest wait ${split.gap.toFixed(1)} s`,
);
