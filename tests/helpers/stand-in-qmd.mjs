// A stand-in `qmd` for failures that the real one cannot be provoked into. It indexes `notes/`
// into a minimal index and answers searches; FAKE_QMD (JSON) says how it should misbehave.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { MODELS } from "../../scripts/lib/search-settings.mjs";

const behaviour = JSON.parse(process.env.FAKE_QMD ?? "{}");
const [command] = process.argv.slice(2);

// As Node prints an uncaught error: the source line first, the version last.
const crash = (message) => {
  console.error(
    [
      "file:///qmd/dist/llm.js:12",
      "        throw error;",
      "        ^",
      "",
      message,
      "    at pullModels (file:///qmd/dist/llm.js:12:9)",
      "",
      "Node.js v24.18.0",
    ].join("\n"),
  );
  process.exit(1);
};

const notes = () => readdirSync("notes").filter((name) => name.endsWith(".md"));

// What qmd says on stderr while it goes on and succeeds.
if (behaviour.warns?.[command]) console.error(behaviour.warns[command]);

// As qmd 2.9.0 does while another run holds the embed lock: it says so, embeds nothing, exits 0.
if (behaviour.embedBusy && command === "embed") {
  console.log("Another embed process is already running. Skipping.");
  process.exit(0);
}

// Dies with this error, as Node prints an uncaught one.
if (behaviour.crashes?.[command]) crash(behaviour.crashes[command]);

// Ends without saying why, as when the system kills it.
if (behaviour.killed === command) process.exit(137);

if (behaviour.fail === command) {
  console.error("model failed to load");
  process.exit(1);
}

// As qmd reports an error it caught: the message first, then its own advice.
if (behaviour.htmlModel === command) {
  console.error("QMD Warning: no GPU acceleration, running on CPU (slow). Run 'qmd doctor' for device diagnostics.");
  console.error("Downloaded model file is an HTML page, not a GGUF model (1.2 KB).");
  console.error("Something is intercepting the download from huggingface.co.");
  console.error("If qmd still behaves unexpectedly, run 'qmd doctor' for diagnostics.");
  process.exit(1);
}

// Works for a while before it goes on.
if (behaviour.slow?.command === command) await new Promise((resolve) => setTimeout(resolve, behaviour.slow.ms));

if (behaviour.garbage === command) {
  console.log("not JSON");
  process.exit(0);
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
    // The connection drops after a download, before qmd can confirm the file it then sees again.
    if (behaviour.dropsAfterDownload && existsSync(path)) {
      rmSync(path);
      crash("StatusCodeError: connection lost");
    }
    if (behaviour.offline?.includes(file)) {
      rmSync(path, { force: true });
      console.error("Gathering information");
      crash("StatusCodeError: no network (Status code: 403)");
    }
    if (!existsSync(path)) writeFileSync(path, "");
    // The file is in place and qmd is still busy confirming it.
    if (behaviour.hang === "pulled") {
      writeFileSync(behaviour.pidFile, String(process.pid));
      await new Promise((resolve) => setTimeout(resolve, 60_000));
    }
  }
}

if (command === "update" || command === "embed") {
  const db = new DatabaseSync(".qmd/index.sqlite");
  db.exec(`CREATE TABLE IF NOT EXISTS documents (collection TEXT, path TEXT, hash TEXT, active INTEGER);
           CREATE TABLE IF NOT EXISTS content (hash TEXT PRIMARY KEY, doc TEXT);
           CREATE TABLE IF NOT EXISTS content_vectors (hash TEXT, seq INTEGER, model TEXT, total_chunks INTEGER);
           DELETE FROM documents; DELETE FROM content`);
  for (const name of notes()) {
    db.prepare("INSERT INTO documents VALUES ('vault', ?, ?, 1)").run(`notes/${name}`, name);
    db.prepare("INSERT INTO content VALUES (?, ?)").run(name, readFileSync(join("notes", name), "utf8"));
  }
  if (command === "embed" && !behaviour.noVectors) {
    // A chunk that failed: qmd says so on stdout only and still succeeds.
    db.exec("DELETE FROM content_vectors");
    for (const name of notes().filter((name) => name !== behaviour.unembedded)) {
      db.prepare("INSERT INTO content_vectors VALUES (?, 0, ?, 1)").run(name, behaviour.model ?? MODELS.embed.uri);
    }
  }
  db.close();
}

// As qmd 2.9.0 does with typed lines: it echoes each one, cut to 72 characters, in a tree on stderr.
if (command === "query") {
  const typed = process.argv.at(-1).split("\n");
  console.error(`Structured search: ${typed.length} queries (lex+vec)`);
  for (const line of typed) console.error(`├─ ${line.length > 77 ? `${line.slice(0, 74)}...` : line}`);
  console.error("└─ Searching...");
}

if (command === "vsearch" || command === "query") {
  if (behaviour.expansionFails && command === "query")
    console.error("Structured query expansion failed: Error: no memory");
  // As qmd 2.9.0 does without memory for the reranker: it says so, keeps every result and exits 0.
  if (behaviour.rerankFails && command === "query")
    console.error(
      "Reranker unavailable — skipping reranking (not enough GPU memory). Use --no-rerank to silence this warning.",
    );
  const found = behaviour.miss === command ? [] : notes();
  // Vector and reranker scores by rank, as `--explain` gives them.
  const vectors = behaviour.vectorScores ?? [];
  const rerank = behaviour.rerankScores ?? [];
  const asked = process.argv.at(-1);
  // Fails, or says it cut the text as qmd 2.9.0 does, only for some of the queries of one run.
  if (behaviour.failsOn && asked.includes(behaviour.failsOn)) {
    console.error("model failed to load");
    process.exit(1);
  }
  // qmd embeds the meaning line, so that one is what can be too long.
  const meaning = asked.split("\n")[1] ?? asked;
  if (meaning.length > (behaviour.tooLongOver ?? Number.POSITIVE_INFINITY)) {
    console.error("⚠ Text truncated to fit embedding context (512 tokens)");
  }
  // A query with one of these words ranks its note first.
  const favoured = Object.entries(behaviour.favours ?? {}).find(([word]) => asked.includes(word))?.[1];
  const rows = found
    .sort((a, b) => (b === favoured) - (a === favoured) || (a < b ? -1 : 1))
    .map((name, rank) => ({
      score: 1 / (rank + 1),
      file: `qmd://vault/notes/${name}`,
      title: name.slice(0, -3),
      snippet: `@@ -1,1 @@ (0 before, 0 after)\n${readFileSync(join("notes", name), "utf8")}`,
      explain: {
        ftsScores: [],
        vectorScores: vectors[rank] ?? [0.7],
        rerankScore: rerank[rank] ?? (behaviour.rerankFails ? 0.5 : 0.9),
      },
    }));
  console.log(JSON.stringify(behaviour.noExplain ? rows.map(({ explain, ...row }) => row) : rows));
}
