import assert from "node:assert/strict";
import { test } from "node:test";
import { queryLine, shapeResults } from "../scripts/lib/search.mjs";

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
