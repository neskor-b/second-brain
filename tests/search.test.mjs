import assert from "node:assert/strict";
import { test } from "node:test";
import { eligibleResults, missingEvidence, queryLine, shapeResults } from "../scripts/lib/search.mjs";

const row = (path, { score = 0.5, title = "Title", snippet = "@@ -1,1 @@ (0 before, 0 after)\nText" } = {}) => ({
  docid: "#abc",
  score,
  file: `qmd://vault/${path}`,
  line: 1,
  title,
  snippet,
  explain: { vectorScores: [0.7], rerankScore: 0.9 },
});

const SAMPLE = "second-brain-trial-01234567-89ab-cdef-0123-456789abcdef.md";

test("any thought becomes one plain line", () => {
  const thought = 'A thought with "quotes", `backticks`, $() and\r\n\tline breaks.\n\n  Second paragraph.';
  assert.equal(queryLine(thought), 'A thought with "quotes", `backticks`, $() and line breaks. Second paragraph.');
});

test("leading query-language prefixes are neutralised, repeated and in any case", () => {
  for (const prefix of ["lex:", "vec:", "hyde:", "intent:", "expand:", "LEX: Vec:  hyde:intent:", "\n  lex:\n"]) {
    assert.equal(queryLine(`${prefix} heron`), "heron", JSON.stringify(prefix));
  }
  assert.equal(queryLine("a lex: inside stays"), "a lex: inside stays");
  assert.equal(queryLine("lexicon: stays"), "lexicon: stays");
});

test("a leading hyphen does not exclude a word from the keyword search", () => {
  assert.equal(
    queryLine("- first\n- second -not --force well-known 2 - 1"),
    "- first - second not force well-known 2 - 1",
  );
});

test("removing a hyphen never leaves a query-language prefix behind", () => {
  for (const text of ["-vec: heron", "lex: -vec: heron", "-lex: heron", "--hyde: -intent: heron"]) {
    assert.equal(queryLine(text), "heron", text);
  }
});

test("an unmatched quote is dropped, since qmd rejects it", () => {
  assert.equal(queryLine('a 5" pipe'), "a 5 pipe");
  assert.equal(queryLine('"one" and "two'), "one and two");
  assert.equal(queryLine('the "exact phrase" stays'), 'the "exact phrase" stays');
  assert.equal(queryLine('"'), "");
  assert.equal(queryLine('"-vec: heron'), "heron");
});

test("a hyphen after a quote does not exclude a word either", () => {
  assert.equal(queryLine('"SQL"-запит and "a"--b'), '"SQL"запит and "a"b');
});

test("blank text is reported as blank", () => {
  for (const text of ["", "   \n\t ", "lex:", "vec: hyde:\n"]) assert.equal(queryLine(text), "", JSON.stringify(text));
});

test("a qmd row becomes path, title, score and snippet without the line-range header", () => {
  assert.deepEqual(
    shapeResults([
      row("notes/a.md", { score: 0.82, title: "A", snippet: "@@ -2,3 @@ (1 before, 0 after)\n\nThe text.\n" }),
    ]),
    [{ path: "notes/a.md", title: "A", score: 0.82, snippet: "The text." }],
  );
});

test("the path is the file name exactly", () => {
  const names = ["notes/Форма податкова zqxv4471.md", "notes/a #1? 100%.md", "maps/a%20b.md"];
  assert.deepEqual(
    shapeResults(names.map((name) => row(name))).map((result) => result.path),
    names,
  );
});

test("a row outside the vault collection is refused", () => {
  assert.throws(() => shapeResults([{ ...row("notes/a.md"), file: "qmd://other/notes/a.md" }]), /other/);
});

test("a trial sample is left out and up to five others are kept, in order", () => {
  const rows = [`notes/${SAMPLE}`, ..."abcdefg"].map((name) => row(name.includes("/") ? name : `notes/${name}.md`));
  assert.deepEqual(
    shapeResults(rows).map((result) => result.path),
    ["a", "b", "c", "d", "e"].map((name) => `notes/${name}.md`),
  );
  assert.deepEqual(shapeResults([]), []);
});

const evidence = (vectorScores, rerankScore) => ({
  file: "qmd://vault/notes/a.md",
  explain: { vectorScores, rerankScore },
});

test("a full search shows one vector score and a reranker score on every result", () => {
  // A note found by keywords only has no vector score.
  const rows = [evidence([], 0.006), evidence([0.7], 0.99)];
  assert.equal(missingEvidence({ rows, stderr: "Strong BM25 signal", hasNotes: true }), null);
  assert.equal(missingEvidence({ rows: [], stderr: "", hasNotes: false }), null);
});

test("each part that did not run is named", () => {
  const full = [evidence([0.7], 0.9)];
  const cases = [
    [/reranker/, { rows: full, stderr: "Reranker unavailable — skipping reranking (no memory)." }],
    [/reranker/, { rows: [evidence([0.7], 0.9), evidence([], 0)], stderr: "" }],
    [/reranker/, { rows: [{ file: "qmd://vault/notes/a.md" }], stderr: "" }],
    [/search by meaning/, { rows: [evidence([], 0.9)], stderr: "" }],
    [/search by meaning/, { rows: full, stderr: "Warning: 1 documents (100%) need embeddings. Run 'qmd embed'" }],
    [/no result/, { rows: [], stderr: "" }],
  ];
  for (const [part, search] of cases) assert.match(missingEvidence({ hasNotes: true, ...search }) ?? "", part);
});

test("a reranker that gave every result its fallback score did not run", () => {
  const rows = [evidence([0.7], 0.5), evidence([], 0.5)];
  assert.match(missingEvidence({ rows, stderr: "", hasNotes: true }) ?? "", /reranker did not run/);
  assert.equal(missingEvidence({ rows: [...rows, evidence([0.7], 0.9)], stderr: "", hasNotes: true }), null);
});

test("a text that failed to embed makes the search partial", () => {
  const rows = [evidence([0.7], 0.9)];
  // qmd's progress text has no newline, so the error follows it on the same line.
  const real = "Embedding 1 query...Batch embedding error: Error: x";
  for (const stderr of [
    "Embedding error: Error: x",
    "Embedding error for text: x",
    "a\nBatch embedding error: x",
    real,
  ]) {
    assert.match(missingEvidence({ rows, stderr, hasNotes: true }) ?? "", /could not be embedded/, stderr);
  }
  // qmd echoes the thought in its query tree; that is not a failure.
  const echoed = "├─ Embedding error handling in my service\n└─ wait...Embedding error again";
  assert.equal(missingEvidence({ rows, stderr: echoed, hasNotes: true }), null);
});

const paths = (names) => names.map((name) => `notes/${name}.md`);

test("excluded paths are dropped before the five-result limit, and the eligible are counted", () => {
  const rows = paths([..."abcdefgh"]).map((path) => row(path));
  const { results, eligible } = eligibleResults(rows, new Set(paths(["a", "c"])));
  assert.deepEqual(
    results.map((result) => result.path),
    paths(["b", "d", "e", "f", "g"]),
  );
  assert.equal(eligible, 6);
});

test("with every row excluded nothing is eligible, and a trial sample never is", () => {
  const rows = [row(`notes/${SAMPLE}`), row("notes/a.md")];
  assert.deepEqual(eligibleResults(rows, new Set(["notes/a.md"])), { results: [], eligible: 0 });
  assert.equal(eligibleResults(rows).eligible, 1);
});
