#!/usr/bin/env node
// The only entry point to QMD (ADR-0003). Skills call
// `node <plugin-root>/scripts/qmd.mjs <command> [vault]`. `search` and `related` read stdin.
import { randomUUID } from "node:crypto";
import { existsSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { CliError, printJson, runMain } from "./lib/cli.mjs";
import {
  hasForeignCollections,
  indexModels,
  indexState,
  missingPrerequisites,
  modelState,
  vectorCoverage,
} from "./lib/model-state.mjs";
import {
  bodyLines,
  cutNote,
  describePart,
  linkFacts,
  partText,
  readVault,
  spelled,
  splitPart,
  TABLE_DELIMITER,
} from "./lib/notes.mjs";
import { assertAcceptedVault, parseVersion, pullModel, runQmd, runQmdWithProgress } from "./lib/qmd-process.mjs";
import {
  eligibleResults,
  missingEvidence,
  queryLine,
  RESULT_LIMIT,
  SAMPLE_NAME,
  shapeResults,
  thoughtTooLong,
} from "./lib/search.mjs";
import { COLLECTION, MODELS } from "./lib/search-settings.mjs";
import { vaultPath } from "./lib/vault-path.mjs";
import { readMarker, writeMarker } from "./lib/vault-state.mjs";

// Null when qmd runs, else why it does not; "qmd not found" means it is not installed at all.
const qmdProblem = () => {
  try {
    runQmd(["--version"]);
    return null;
  } catch (error) {
    return error.message;
  }
};

async function check(vault) {
  const problem = qmdProblem();
  const missing = missingPrerequisites({ hasQmd: problem === null });
  if (problem !== null && problem !== "qmd not found") {
    const qmd = missing.find((item) => item.name === "qmd");
    qmd.howToGet += ` (the installed qmd does not run: ${problem})`;
  }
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
  for (const name of before.missing) {
    let cause = "qmd finished without the file";
    try {
      await pullModel(MODELS[name].uri, { label: `downloading the ${name} search model` });
    } catch (error) {
      // A stop ends the download, even when the file is already in place.
      if (error.stoppedBy) throw new CliError(`models.download_failed: ${error.message}; run setup again`);
      cause = error.message;
    }
    if (modelState(homedir()).missing.includes(name)) {
      throw new CliError(`models.download_failed: could not download the ${name} model: ${cause}; run setup again`);
    }
  }
  return { downloaded: before.missing, downloadBytes: before.downloadBytes };
}

const requireModels = () => {
  const { missing } = modelState(homedir());
  if (missing.length > 0) {
    throw new CliError(`models.missing: not downloaded: ${missing.join(", ")}; run vault setup again`);
  }
};

// Indexing and embedding, without the 30-minute cap a large vault could hit.
// Returns what `update` warned about.
async function indexVault(vault, { interval } = {}) {
  const update = await runQmdWithProgress(["update"], { vault, interval, label: "indexing the notes" });
  const label = `embedding with ${MODELS.embed.file}`;
  const embed = await runQmdWithProgress(["embed", "--timeout", "0"], { vault, interval, label });
  // qmd skips embedding, and exits 0, while another run holds its lock.
  if (`${embed.stdout}${embed.stderr}`.includes("Another embed process is already running")) {
    throw new CliError("another search is refreshing the index");
  }
  return update.stderr;
}

// Notes `update` passed over and exited 0: the index keeps their old text, or lacks them.
// A file that links outside the vault is skipped on purpose.
const UNREAD = /(?:Skipped unreadable file|Skipped file over [^:]*|Collection root not found[^:]*): (.+)/g;

const unreadNotes = (warnings) =>
  [...warnings.matchAll(UNREAD)].map(([line, path]) => (line.startsWith("Collection root") ? line : path.trim()));

/** The first ten names, then how many more there are. */
const listed = (names) =>
  `${names.slice(0, 10).join(", ")}${names.length > 10 ? ` and ${names.length - 10} more` : ""}`;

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

const SAMPLE_TEXT = "A heron counts blue umbrellas under a glass bridge.";
const NOT_PROVEN = 'trial.model_not_proven: not ready: the invariant "search uses the chosen model" is not met';
// Enough results for the sample to show up among the notes of a large vault.
const SEARCH = ["--json", "-n", "50", "-c", COLLECTION];

const removeSamples = (vault) => {
  const notes = join(vault, "notes");
  for (const name of readdirSync(notes)) {
    if (SAMPLE_NAME.test(name)) rmSync(join(notes, name));
  }
};

async function searchFinds(vault, args, sample) {
  const { stdout, stderr } = await runQmdWithProgress(args, { vault, label: `checking ${args[0]}` });
  // qmd answers without its expansion model, and exits 0, when that model fails to run.
  if (stderr.includes("Structured query expansion failed")) {
    throw new CliError("trial.search_failed: the query expansion model failed to run");
  }
  // The same for the reranker: qmd keeps every result, unranked, and exits 0.
  if (stderr.includes("Reranker unavailable")) {
    throw new CliError("trial.search_failed: the reranker model failed to run");
  }
  // The sample's name needs no encoding, so the paths are compared as qmd prints them.
  return JSON.parse(stdout).some((result) => result.file.endsWith(`/${sample}`));
}

// Proof that the chosen model embedded the sample and that every search model finds it (ADR-0003).
async function proveSearch(vault, sample) {
  try {
    await indexVault(vault);
  } catch (error) {
    if ((await indexState(vault)) === "wrong_model") throw new CliError(NOT_PROVEN);
    throw error;
  }
  let models;
  try {
    models = await indexModels(vault, sample);
  } catch {
    throw new CliError(NOT_PROVEN);
  }
  if (models.length === 0) throw new CliError("trial.search_failed: the trial sample was not embedded");
  if (models.some((model) => model !== MODELS.embed.uri) || (await indexState(vault)) !== "ok") {
    throw new CliError(NOT_PROVEN);
  }
  // An intent stops qmd from skipping query expansion when keywords alone match well.
  const searches = [
    ["vsearch", ...SEARCH, SAMPLE_TEXT],
    ["query", ...SEARCH, "--intent", "find the setup trial sample", SAMPLE_TEXT],
  ];
  for (const args of searches) {
    if (!(await searchFinds(vault, args, sample))) {
      throw new CliError(`trial.sample_not_found: not ready: qmd ${args[0]} did not find the trial sample`);
    }
  }
}

// The only path that writes `ready`.
async function trial(vault) {
  if (readMarker(vault).kind !== "vault") throw new CliError(`vault.not_vault: no vault marker in ${vault}`);
  const absent = ["_system/agreements.md", "_system/style-profile.md"].filter((path) => !existsSync(join(vault, path)));
  if (absent.length > 0) throw new CliError(`vault.files_missing: missing ${absent.join(" and ")}`);
  assertAcceptedVault(vault);
  requireModels();
  if (await hasForeignCollections(vault)) {
    throw new CliError("index.foreign_collections: the index reads other folders than this vault; rebuild it");
  }
  writeMarker(vault, "unfinished");

  const name = `second-brain-trial-${randomUUID()}.md`;
  let failure;
  try {
    removeSamples(vault);
    writeFileSync(join(vault, "notes", name), `# Second Brain trial sample\n\n${SAMPLE_TEXT}\n\n${name}\n`);
    await proveSearch(vault, `notes/${name}`);
  } catch (error) {
    failure = error;
  }
  try {
    removeSamples(vault);
    // Drop it from the derived index too: update deactivates it, cleanup deletes what is inactive.
    await runQmdWithProgress(["update"], { vault, label: "removing the trial sample" });
    await runQmdWithProgress(["cleanup"], { vault, label: "removing the trial sample" });
  } catch (error) {
    failure ??= error;
  }
  if (failure) {
    throw failure.message.startsWith("trial.") ? failure : new CliError(`trial.search_failed: ${failure.message}`);
  }
  writeMarker(vault, "ready");
  return { state: "ready", embeddingModel: "Qwen3-Embedding-0.6B" };
}

const SEARCH_PROGRESS_MS = 15_000;
const queryArgs = (depth) => ["query", "--json", "--explain", "-n", String(depth), "-c", COLLECTION];
// Keywords and meaning, reranked. Typed lines keep qmd from expanding the query, a sampled step
// that took from 2 to 7 s (experiments/semantic-search/LATENCY.md).
const typedQuery = (line, keywords = line) => `lex: ${keywords}\nvec: ${line}`;

// qmd reranks against the keyword line, so a whole note there is read again for every result.
const KEYWORD_CHARS = 500;

// The fewest characters that still say what a paragraph is about.
const SHORTEST_PIECE = 40;

// The start of a text, ending at a space when one is near the limit: some scripts write none.
const startOf = (text, limit) => {
  if (text.length <= limit) return text;
  const space = text.lastIndexOf(" ", limit);
  if (space > limit * 0.8) return text.slice(0, space);
  return text.slice(0, limit).replace(/[\uD800-\uDBFF]$/, "");
};

const HEADING_LINE = /^ {0,3}#{1,6} /;
const LIST_LINE = /^\s*(?:[-*+]|\d{1,9}[.)])\s/;
const HAS_WORDS = /[\p{L}\p{N}]/u;

// `count` items spread from the first to the last.
const spread = (items, count) => {
  if (items.length <= count) return items;
  if (count === 1) return items.slice(0, 1);
  const step = (items.length - 1) / (count - 1);
  return Array.from({ length: count }, (_, i) => items[Math.round(i * step)]);
};

/**
 * The lines of a body in blocks: a paragraph, a list, a table, a quote or a code block. A heading
 * belongs to the line it introduces.
 */
const blocksOf = (body) => {
  const blocks = [];
  let heading = "";
  let kind = null;
  let gap = false;
  let piped = false;
  const lines = bodyLines(body);
  lines.forEach(({ line, code }, index) => {
    if (!code && !line.trim()) {
      gap = true;
      piped = false;
      return;
    }
    if (!HAS_WORDS.test(line)) {
      piped ||= TABLE_DELIMITER.test(line);
      return;
    }
    if (!code && HEADING_LINE.test(line)) {
      heading += `${line} `;
      return;
    }
    piped ||= TABLE_DELIMITER.test(lines[index + 1]?.line ?? "");
    let next = "text";
    if (code) next = "code";
    else if (piped || line.trimStart().startsWith("|")) next = "table";
    else if (LIST_LINE.test(line) || (kind === "list" && /^\s/.test(line))) next = "list";
    else if (/^\s*>/.test(line)) next = "quote";
    // A list and a code block run on over blank lines.
    const runsOn = next === kind && (!gap || next === "list" || next === "code") && !heading;
    if (!runsOn) blocks.push([]);
    blocks.at(-1).push(heading + line);
    heading = "";
    kind = next;
    gap = false;
  });
  if (heading) blocks.push([heading]);
  return blocks;
};

// The room of each piece: shortest first, so what a short one leaves goes to the longer ones.
const shares = (lengths, room) => {
  const given = [...lengths];
  let left = lengths.length;
  let free = room - (lengths.length - 1);
  for (const index of lengths.map((_, i) => i).sort((a, b) => lengths[a] - lengths[b])) {
    given[index] = Math.min(lengths[index], Math.floor(free / left));
    free -= given[index];
    left -= 1;
  }
  return given;
};

// The room the items take when each only says something: a short one needs less than SHORTEST_PIECE.
const neededBy = (items, lengthOf) =>
  items.reduce((sum, item) => sum + Math.min(lengthOf(item), SHORTEST_PIECE) + 1, 0);

const allFit = (lines, room) => neededBy(lines, (line) => line.length) <= room + 1;

const cutToShares = (lines, room) => {
  const given = shares(
    lines.map((line) => line.length),
    room,
  );
  return lines.map((line, i) => startOf(line, given[i]));
};

// As many items, evenly spread, as can each say something.
const fitting = (items, lengthOf, room, fewest) => {
  // Every item needs some room, so more than `room` of them never fit.
  let count = Math.min(items.length, Math.max(fewest, room));
  while (count > fewest && neededBy(spread(items, count), lengthOf) > room) count -= 1;
  return spread(items, count);
};

const joinedLength = (pieces) => pieces.reduce((sum, piece) => sum + piece.length + 1, -1);

// Each chosen line carries on with the lines left out after it.
const carriedOn = (lines, group) => {
  let at = -1;
  const starts = lines.map((line) => (at = group.indexOf(line, at + 1)));
  return starts.map((start, i) => group.slice(start, starts[i + 1]).join(" "));
};

/**
 * The keyword line of a long note: its title and the starts of its lines, so that a later subject is
 * ranked too. The room is shared evenly between the blocks and then between each block's lines, so a
 * long list takes no paragraph's place. With too many, evenly spaced ones are taken.
 */
const keywordsOf = (line, { title, body }) => {
  if (line.length <= KEYWORD_CHARS) return line;
  const heading = queryLine(`# ${title}`);
  const blocks = blocksOf(body)
    .map((block) => block.map(queryLine).filter(Boolean))
    .filter((block) => block.length);
  const all = [heading, ...blocks.flat()];
  // With room for every line to say something, the room is shared by line, so none is left out.
  const taken = allFit(all, KEYWORD_CHARS) ? cutToShares(all, KEYWORD_CHARS) : sampled(heading, blocks);
  // Neutralised again: a cut can leave a quote unmatched.
  return queryLine(taken.join(" "));
};

// The room is shared between evenly spaced blocks, and then between the lines of each.
const sampled = (heading, blocks) => {
  const chosen = fitting(blocks, joinedLength, KEYWORD_CHARS - heading.length, 2);
  const groups = [[heading], ...chosen];
  const rooms = shares(groups.map(joinedLength), KEYWORD_CHARS);
  return groups.flatMap((group, i) => {
    const lines = fitting(group, (piece) => piece.length, rooms[i] + 1, 1);
    if (lines.length === 1) return [startOf(group.join(" "), rooms[i])];
    // Lines left out while the chosen ones fit uncut: the chosen may be labels only, above the text.
    const spare = lines.length < group.length && joinedLength(lines) <= rooms[i];
    if (!spare) return cutToShares(lines, rooms[i]);
    if (lines.length > 3) return cutToShares(carriedOn(lines, group), rooms[i]);
    // With two or three, the start of the whole block is taken when a long line was left out.
    const missed = group.some((piece) => piece.length > SHORTEST_PIECE && !lines.includes(piece));
    return missed ? [startOf(group.join(" "), rooms[i])] : cutToShares(lines, rooms[i]);
  });
};

const tooLong = () =>
  new CliError("search.thought_too_long: the text is too long to search whole; shorten it or split it, then search");

// Far more than the models read. Longer texts can crash qmd, which would not say they are too long.
const MAX_THOUGHT_CHARS = 100_000;

async function readStdin() {
  process.stdin.setEncoding("utf8");
  let text = "";
  for await (const chunk of process.stdin) text += chunk;
  return text;
}

async function readThought() {
  const line = queryLine(await readStdin());
  if (!line) throw new CliError("search.empty_query: there is no text to search for; send the thought on stdin", 2);
  if (line.length > MAX_THOUGHT_CHARS) throw tooLong();
  return line;
}

function requirePrerequisites() {
  const problem = qmdProblem();
  const missing = missingPrerequisites({ hasQmd: problem === null });
  if (missing.length === 0) return;
  const named = missing.map((item) => `${item.name} (${item.howToGet})`).join(", ");
  const why = problem && problem !== "qmd not found" ? `; the installed qmd does not run: ${problem}` : "";
  throw new CliError(`search.prerequisite_missing: missing ${named}${why}`);
}

const INDEX_PROBLEMS = {
  absent: "there is no search index",
  unreadable: "the search index cannot be read",
  wrong_model: "the search index was built with another model",
};

async function requireIndex(vault) {
  if (await hasForeignCollections(vault)) {
    throw new CliError(
      "index.foreign_collections: the index reads other folders than this vault; run vault setup again",
    );
  }
  const state = await indexState(vault);
  if (state !== "ok") throw new CliError(`index.${state}: ${INDEX_PROBLEMS[state]}; run vault setup again`);
}

// Every note must be fully embedded, or search by meaning would not see it.
async function requireVectors(vault) {
  let coverage;
  try {
    coverage = await vectorCoverage(vault);
  } catch {
    throw new CliError("index.unreadable: the search index cannot be read; run vault setup again");
  }
  if (coverage.incomplete.length > 0) {
    const named = listed(coverage.incomplete);
    throw new CliError(`index.incomplete_vectors: search cannot see ${named}; fix these notes, then retry`);
  }
  return coverage;
}

// Everything a search needs, proven and refreshed; the first failure ends it.
async function prepareSearch(vault) {
  if (readMarker(vault).state !== "ready") {
    throw new CliError("search.not_ready: search is not proven for this vault yet; run vault setup again");
  }
  requirePrerequisites();
  requireModels();
  await requireIndex(vault);
  const progress = { vault, interval: SEARCH_PROGRESS_MS };
  let warnings;
  try {
    warnings = await indexVault(vault, progress);
  } catch (error) {
    throw new CliError(`index.refresh_failed: ${error.message}; retry`);
  }
  const unread = unreadNotes(warnings);
  if (unread.length > 0) {
    throw new CliError(`index.refresh_failed: qmd could not read ${listed(unread)}; fix these notes, then retry`);
  }
  const { hasNotes } = await requireVectors(vault);
  return { hasNotes, progress };
}

/**
 * One full search, the answer shaped by `shape` and proven to be the whole search. Null when qmd
 * says the text is too long to be searched whole.
 */
async function queryNotes(line, depth, shape, { hasNotes, progress }, keywords = line) {
  let output;
  try {
    output = await runQmdWithProgress([...queryArgs(depth), "--", typedQuery(line, keywords)], {
      ...progress,
      label: "searching the notes",
      quiet: true,
    });
  } catch (error) {
    if (thoughtTooLong(error.message)) return null;
    throw new CliError(`search.query_failed: ${error.message}; retry`);
  }
  if (thoughtTooLong(output.stderr)) return null;
  let rows;
  let shaped;
  try {
    rows = JSON.parse(output.stdout);
    shaped = shape(rows);
  } catch {
    // The parser's own message would quote note text, over several lines.
    throw new CliError("search.query_failed: qmd's output could not be read; retry");
  }
  const missing = missingEvidence({ rows, stderr: output.stderr, hasNotes });
  if (missing) {
    throw new CliError(`search.not_proven: ${missing}, so the results are not used; run vault setup again`);
  }
  return shaped;
}

// The full related-note search, in the contract's order.
async function search(vault) {
  const line = await readThought();
  assertAcceptedVault(vault);
  // More than the five that are returned, so a leftover trial sample does not cost a result.
  const results = await queryNotes(line, 10, shapeResults, await prepareSearch(vault));
  if (!results) throw tooLong();
  return { results };
}

const RELATED_SHAPE = 'send {"path":"...","skipHeadings":["..."]} on stdin';
// Everything a query holds: qmd reranks no more than 40 candidates.
const FULL_DEPTH = 40;

async function readRelated() {
  let input;
  try {
    input = JSON.parse(await readStdin());
  } catch {
    input = null;
  }
  const { path, skipHeadings } = input ?? {};
  const headings = Array.isArray(skipHeadings) && skipHeadings.every((heading) => typeof heading === "string");
  if (typeof path !== "string" || !path || !headings) {
    throw new CliError(`notes.bad_input: ${RELATED_SHAPE}`, 2);
  }
  return { path, skipHeadings };
}

const namedNote = (notes, { path, skipHeadings }) => {
  const note = spelled(notes, path, (found) => found.path);
  if (!note) throw new CliError(`notes.not_found: ${path} is not a note of the vault; run facts again`, 2);
  if (note.unreadable) {
    throw new CliError(`notes.unreadable: cannot read ${path}; fix its permissions, then retry`);
  }
  if (note.navigation) throw new CliError(`notes.navigation_note: ${path} is a navigation note`, 2);
  const unknown = skipHeadings.find((heading) => !note.headings.some((found) => found.text === heading));
  if (unknown !== undefined) {
    throw new CliError(`notes.unknown_heading: ${path} has no heading "${unknown}"; run facts again`, 2);
  }
  return note;
};

// The notes that may be proposed: not the named one, not linked with it, not for navigation.
const eligibleFor = (notes, named) => {
  const linked = new Set(linkFacts(notes, named).linked);
  return new Set(
    notes
      .filter((note) => note.path !== named.path && !note.navigation && !linked.has(note.path) && note.text.trim())
      .map((note) => note.path),
  );
};

/**
 * Searches the note whole, then in parts when qmd says a text is too long (link-command ADR-0002).
 * Returns what each search found and the parts that could not be searched.
 */
async function searchParts(whole, excluded, prepared) {
  const searches = [];
  const skippedParts = [];
  const queue = [whole];
  while (queue.length > 0) {
    const part = queue.shift();
    const line = queryLine(partText(part));
    const searched =
      line.length > MAX_THOUGHT_CHARS
        ? null
        : await queryNotes(
            line,
            FULL_DEPTH,
            (rows) => eligibleResults(rows, excluded),
            prepared,
            keywordsOf(line, part),
          );
    if (searched) {
      searches.push(searched);
      continue;
    }
    const smaller = splitPart(part);
    // In front, so the parts are searched and named in the note's order.
    if (smaller.length > 0) queue.unshift(...smaller);
    else skippedParts.push(describePart(part));
  }
  return { searches, skippedParts };
}

// A note found by several parts is listed once, with its best score.
const merged = (results) => {
  const seen = new Set();
  return results.sort((a, b) => b.score - a.score).filter(({ path }) => !seen.has(path) && seen.add(path));
};

// Set when a search left fewer than five eligible notes although the vault holds more.
const shortfallOf = (searches, eligibleNotes) => {
  const short = searches
    .map((searched) => searched.eligible)
    .filter((count) => count < RESULT_LIMIT && count < eligibleNotes);
  return short.length > 0 ? { fewestEligible: Math.min(...short), eligibleNotes } : null;
};

// Notes related to the named note by meaning.
async function related(vault) {
  const input = await readRelated();
  assertAcceptedVault(vault);
  const { notes } = readVault(vault);
  const named = namedNote(notes, input);
  const whole = cutNote(named, input.skipHeadings);
  if (!whole) return { nothingToSearch: true, candidates: [], searchedParts: 0, skippedParts: [], shortfall: null };
  const prepared = await prepareSearch(vault);
  const eligible = eligibleFor(notes, named);
  const excluded = { has: (path) => !eligible.has(path) };
  const { searches, skippedParts } = await searchParts(whole, excluded, prepared);
  return {
    nothingToSearch: false,
    candidates: merged(searches.flatMap((searched) => searched.results)),
    searchedParts: searches.length,
    skippedParts,
    shortfall: shortfallOf(searches, eligible.size),
  };
}

// `vault` says whether the command takes the chosen folder.
const commands = {
  version: { vault: false, run: () => ({ qmd: parseVersion(runQmd(["--version"])) }) },
  check: { vault: true, run: check },
  download: { vault: true, run: download },
  rebuild: { vault: true, run: rebuild },
  trial: { vault: true, run: trial },
  search: { vault: true, run: search },
  related: { vault: true, run: related },
};

await runMain(async ([name, ...args]) => {
  const command = Object.hasOwn(commands, name ?? "") ? commands[name] : undefined;
  if (!command) {
    throw new CliError(`cli.usage: unknown command "${name ?? ""}" (expected: ${Object.keys(commands).join(", ")})`, 2);
  }
  if (args.length !== (command.vault ? 1 : 0)) {
    throw new CliError(`cli.usage: qmd.mjs ${name}${command.vault ? " <vault>" : ""}`, 2);
  }
  printJson(await command.run(...args.map(vaultPath)));
});
