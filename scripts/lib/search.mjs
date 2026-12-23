// What `qmd.mjs search` does to the thought before qmd sees it and to qmd's rows after.
import { basename } from "node:path";
import { COLLECTION } from "./search-settings.mjs";

/** The name of vault setup's trial sample: its prefix followed by a UUID, nothing else. */
export const SAMPLE_NAME = /^second-brain-trial-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.md$/;

const RESULT_LIMIT = 5;

// QMD reads these at the start of a query as its own query language (ADR-0001).
const PREFIXES = /^(?:(?:lex|vec|hyde|intent|expand):\s*)+/i;
// And a hyphen before a word as "leave out notes with this word".
const EXCLUSIONS = /(?<=^| )-+(?=[^ -])/g;

/** The thought as one line that qmd searches as plain text; "" when nothing is left to search. */
export const queryLine = (thought) => thought.replace(/\s+/g, " ").trim().replace(PREFIXES, "").replace(EXCLUSIONS, "");

// The line range qmd puts before an excerpt.
const SNIPPET_HEADER = /^@@ [^\n]*\n\s*/;
const ROOT = `qmd://${COLLECTION}/`;

const relativePath = (file) => {
  if (!file.startsWith(ROOT)) throw new Error(`a result outside the vault: ${file}`);
  return file.slice(ROOT.length);
};

/** qmd's JSON rows, best first, as the contract's results; a leftover trial sample is left out. */
export const shapeResults = (rows) =>
  rows
    .map((row) => ({
      path: relativePath(row.file),
      title: row.title,
      score: row.score,
      snippet: (row.snippet ?? "").replace(SNIPPET_HEADER, "").trimEnd(),
    }))
    .filter((result) => !SAMPLE_NAME.test(basename(result.path)))
    .slice(0, RESULT_LIMIT);
