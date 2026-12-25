// What `qmd.mjs search` does to the thought before qmd sees it and to qmd's rows after.
import { basename } from "node:path";
import { COLLECTION } from "./search-settings.mjs";

/** The name of vault setup's trial sample: its prefix followed by a UUID, nothing else. */
export const SAMPLE_NAME = /^second-brain-trial-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.md$/;

export const RESULT_LIMIT = 5;

// QMD reads these at the start of a query as its own query language (ADR-0001).
const PREFIXES = /^(?:(?:lex|vec|hyde|intent|expand):\s*)+/i;
// And a hyphen before a word, at the start, after a space or after a quote, as "leave out notes
// with this word".
const EXCLUSIONS = /(?<=^| |")-+(?=[^ -])/g;

/** The thought as one line that qmd searches as plain text; "" when nothing is left to search. */
export const queryLine = (thought) => {
  // A NUL cannot be passed to qmd.
  let line = thought.replaceAll("\0", " ").replace(/\s+/g, " ").trim();
  // qmd rejects a keyword query with an unmatched quote.
  if (line.split('"').length % 2 === 0) line = line.replaceAll('"', "");
  let previous;
  // Removing a prefix can uncover a hyphen, and removing a hyphen can uncover a prefix.
  do {
    previous = line;
    line = line.replace(PREFIXES, "").replace(EXCLUSIONS, "");
  } while (line !== previous);
  return line;
};

// The line range qmd puts before an excerpt.
const SNIPPET_HEADER = /^@@ [^\n]*\n\s*/;
const ROOT = `qmd://${COLLECTION}/`;

const isSample = (path) => SAMPLE_NAME.test(basename(path));

const relativePath = (file) => {
  if (!file.startsWith(ROOT)) throw new Error(`a result outside the vault: ${file}`);
  return file.slice(ROOT.length);
};

/**
 * qmd's JSON rows, best first, as the contract's results, without the `excluded` paths and leftover
 * trial samples. `eligible` counts the rows that could have been results, before the limit.
 */
export const eligibleResults = (rows, excluded = new Set()) => {
  const eligible = rows
    .map((row) => ({
      path: relativePath(row.file),
      title: row.title,
      score: row.score,
      snippet: (row.snippet ?? "").replace(SNIPPET_HEADER, "").trimEnd(),
    }))
    .filter((result) => !isSample(result.path) && !excluded.has(result.path));
  return { results: eligible.slice(0, RESULT_LIMIT), eligible: eligible.length };
};

export const shapeResults = (rows) => eligibleResults(rows).results;

// qmd echoes the start of each typed line in a tree. Those are the user's words, not qmd's, and
// may quote any message below.
const ECHO = /^\s*[├└]─.*$/gm;
const ownWords = (said) => said.replace(ECHO, "");

// What qmd says when it goes on without a part of the search and still succeeds.
const FAILURE_MESSAGES = [
  ["Reranker unavailable", "the reranker did not run"],
  ["need embeddings", "search by meaning did not cover every note"],
  // At a line start or right after qmd's progress text, which ends without a newline.
  [
    /^(Embedding \d+ quer(y|ies)\.\.\.)?(Embedding error|Batch embedding error)/m,
    "a text of the query could not be embedded",
  ],
];

// How qmd says a thought does not fit its models: it cuts the text it embeds and succeeds, or the
// reranker fails.
const TOO_LONG = /⚠ (Batch text|Text) truncated to fit embedding context|increase the context size/;

/** Whether what qmd said shows the thought was too long to be searched whole. */
export const thoughtTooLong = (said) => TOO_LONG.test(ownWords(said));

// The score qmd 2.9.0 gives every result when it has no memory to rank them.
const UNRANKED_SCORE = 0.5;

/**
 * Why qmd's answer does not show that the whole search ran, or null when it does (ADR-0002).
 * `rows` are qmd's `--explain` rows; `hasNotes` says whether there is any note to find.
 */
export function missingEvidence({ rows, stderr, hasNotes }) {
  const warnings = ownWords(stderr);
  const said = FAILURE_MESSAGES.find(([message]) =>
    typeof message === "string" ? warnings.includes(message) : message.test(warnings),
  );
  if (said) return said[1];
  if (hasNotes && rows.every((row) => isSample(row.file)))
    return "the search returned no result, though there are notes";
  if (!rows.every((row) => row.explain?.rerankScore > 0)) return "the reranker did not score every result";
  if (rows.length > 0 && rows.every((row) => row.explain.rerankScore === UNRANKED_SCORE)) {
    return "the reranker did not run";
  }
  // A note found by keywords only has no vector score, so one result with one is the evidence.
  if (rows.length > 0 && !rows.some((row) => row.explain.vectorScores?.length > 0)) {
    return "search by meaning did not run";
  }
  return null;
}
