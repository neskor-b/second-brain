// A stand-in `qmd` for failures that the real one cannot be provoked into. It indexes `notes/`
// into a minimal index and answers searches; FAKE_QMD (JSON) says how it should misbehave.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { MODELS } from "../../scripts/lib/search-settings.mjs";

const behaviour = JSON.parse(process.env.FAKE_QMD ?? "{}");
const [command] = process.argv.slice(2);

const notes = () => readdirSync("notes").filter((name) => name.endsWith(".md"));

if (behaviour.fail === command) {
  console.error("model failed to load");
  process.exit(1);
}

// Says who it is and then never finishes, like a command that is still working when setup is stopped.
if (behaviour.hang === command) {
  writeFileSync(behaviour.pidFile, String(process.pid));
  await new Promise((resolve) => setTimeout(resolve, 60_000));
}

// As qmd 2.9.0 does without a network: a cached file is deleted before the download that fails.
if (command === "pull") {
  const cache = join(process.env.HOME, ".cache", "qmd", "models");
  mkdirSync(cache, { recursive: true });
  for (const [, uri] of readFileSync(".qmd/index.yml", "utf8").matchAll(/: (hf:\S+)/g)) {
    const { file } = Object.values(MODELS).find((model) => model.uri === uri);
    const path = join(cache, file);
    if (behaviour.offline?.includes(file)) {
      rmSync(path, { force: true });
      console.error("no network");
      process.exit(1);
    }
    if (!existsSync(path)) writeFileSync(path, "");
  }
}

if (command === "update" || command === "embed") {
  const db = new DatabaseSync(".qmd/index.sqlite");
  db.exec(`CREATE TABLE IF NOT EXISTS documents (collection TEXT, path TEXT, hash TEXT, active INTEGER);
           CREATE TABLE IF NOT EXISTS content_vectors (hash TEXT, seq INTEGER, model TEXT);
           DELETE FROM documents`);
  for (const name of notes()) db.prepare("INSERT INTO documents VALUES ('vault', ?, ?, 1)").run(`notes/${name}`, name);
  if (command === "embed" && !behaviour.noVectors) {
    db.exec("DELETE FROM content_vectors");
    for (const name of notes()) {
      db.prepare("INSERT INTO content_vectors VALUES (?, 0, ?)").run(name, behaviour.model ?? MODELS.embed.uri);
    }
  }
  db.close();
}

if (command === "vsearch" || command === "query") {
  if (behaviour.expansionFails && command === "query")
    console.error("Structured query expansion failed: Error: no memory");
  const found = behaviour.miss === command ? [] : notes();
  console.log(JSON.stringify(found.sort().map((name) => ({ file: `qmd://vault/notes/${name}` }))));
}
