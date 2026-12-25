import assert from "node:assert/strict";
import { chmodSync, existsSync, readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { writeSettings } from "../scripts/lib/search-settings.mjs";
import { writeMarker } from "../scripts/lib/vault-state.mjs";
import { fakeQmd, homeWithModels, writeIndex } from "./helpers/qmd.mjs";
import { put, root, runScript, snapshot, tmp } from "./helpers/vault.mjs";

const STAND_IN = join(root, "tests", "helpers", "stand-in-qmd.mjs");

const NAMED = "# Named\n\nThe thought.\n\n## Connections\n\n- [[linked]]\n\n## Sources\n\nA book.\n";

// The stand-in qmd indexes `notes/` and returns every note, best first by file name.
const vaultOf = (notes = {}, state = "ready") => {
  const vault = tmp();
  writeMarker(vault, state);
  writeSettings(vault);
  writeIndex(vault, []);
  put(vault, "notes/.keep");
  for (const [name, text] of Object.entries({ Named: NAMED, ...notes })) put(vault, `notes/${name}.md`, text);
  return vault;
};

const others = (...names) => Object.fromEntries(names.map((name) => [name, `About ${name}.`]));

const INPUT = { path: "notes/Named.md", skipHeadings: ["Connections", "Sources"] };

const related = (vault, { input = INPUT, behaviour = {}, home = homeWithModels(), path } = {}) => {
  const fake = fakeQmd(`exec "${process.execPath}" "${STAND_IN}" "$@"`);
  const result = runScript("qmd.mjs", ["related", vault], {
    input: typeof input === "string" ? input : JSON.stringify(input),
    env: { ...process.env, PATH: path ?? fake.dir, HOME: home, FAKE_QMD: JSON.stringify(behaviour) },
  });
  const calls = existsSync(fake.log) ? readFileSync(fake.log, "utf8").trim().split("\n") : [];
  return { ...result, calls };
};

const succeeded = (result) => {
  assert.equal(result.status, 0, result.stderr);
  for (const line of result.stderr.trimEnd().split("\n").filter(Boolean)) {
    assert.match(line, /^second-brain: progress: /);
  }
  return JSON.parse(result.stdout);
};

const refused = (result, code, status = 1) => {
  assert.equal(result.status, status, result.stderr);
  assert.equal(result.stdout, "");
  const errors = result.stderr
    .trimEnd()
    .split("\n")
    .filter((line) => !line.startsWith("second-brain: progress: "));
  assert.equal(errors.length, 1, result.stderr);
  assert.ok(errors[0].startsWith(`second-brain: ${code}: `), result.stderr);
};

const paths = (found) => found.candidates.map((candidate) => candidate.path);
const notes = (...names) => names.map((name) => `notes/${name}.md`);

const owned = (vault) =>
  Object.fromEntries(Object.entries(snapshot(vault)).filter(([path]) => !path.startsWith(".qmd/")));

test("the title and the thought are searched at full depth, and no note changes", () => {
  const vault = vaultOf(others("a"));
  const before = owned(vault);
  const result = related(vault);
  assert.deepEqual(succeeded(result), {
    nothingToSearch: false,
    candidates: [{ path: "notes/a.md", title: "a", score: 0.5, snippet: "About a." }],
    searchedParts: 1,
    skippedParts: [],
    shortfall: null,
  });
  assert.deepEqual(result.calls, [
    "--version",
    "update",
    "embed --timeout 0",
    "query --json --explain -n 40 -c vault -- lex: # Named The thought.",
    "vec: # Named The thought.",
  ]);
  assert.match(result.stderr, /progress: indexing the notes\n[\s\S]*progress: embedding[\s\S]*progress: searching/);
  assert.deepEqual(owned(vault), before);
});

test("the named note, linked notes and navigation notes take no place among the five", () => {
  const vault = vaultOf({
    ...others("a", "c", "d", "e", "f", "g"),
    b: "See [[Named]].",
    linked: "Linked from the named note.",
    map: "---\ntype: navigation\n---\nA route.",
  });
  const found = succeeded(related(vault));
  assert.deepEqual(paths(found), notes("a", "c", "d", "e", "f"));
  assert.equal(found.shortfall, null);
});

test("a shortfall is reported when exclusions leave fewer than five although the vault holds more", () => {
  // The stand-in returns only what it indexes, so the note outside `notes/` stays out of reach.
  const vault = vaultOf(others("a", "b"));
  put(vault, "sources/far.md", "Out of reach.");
  put(vault, "sources/empty.md", "\n");
  put(vault, "maps/map.md", "A route.");
  assert.deepEqual(succeeded(related(vault)).shortfall, { fewestEligible: 2, eligibleNotes: 3 });
});

test("a vault with no other eligible note has no shortfall", () => {
  const found = succeeded(related(vaultOf({ linked: "Linked." })));
  assert.deepEqual([found.candidates, found.shortfall], [[], null]);
});

test("a note with no thought is not searched and no qmd is run", () => {
  for (const state of ["ready", "unfinished"]) {
    const result = related(vaultOf({ Named: "# Named\n\n## Connections\n\n- [[a]]\n" }, state), {
      input: { path: "notes/Named.md", skipHeadings: ["Connections"] },
    });
    assert.deepEqual(succeeded(result), {
      nothingToSearch: true,
      candidates: [],
      searchedParts: 0,
      skippedParts: [],
      shortfall: null,
    });
    assert.deepEqual(result.calls, []);
  }
});

test("input that is not the contract's JSON is refused", () => {
  const vault = vaultOf();
  for (const input of [
    "",
    "text",
    "[]",
    "{}",
    { path: "notes/Named.md" },
    { path: "", skipHeadings: [] },
    {
      path: "notes/Named.md",
      skipHeadings: [1],
    },
  ]) {
    refused(related(vault, { input }), "notes.bad_input", 2);
  }
  refused(runScript("qmd.mjs", ["related"]), "cli.usage", 2);
});

test("the named note is checked before anything is searched", (t) => {
  const vault = vaultOf({ locked: "text" });
  put(vault, "maps/map.md", "A route.");
  const cases = [
    [{ path: "notes/named.md", skipHeadings: [] }, "notes.not_found", 2],
    [{ path: "../Named.md", skipHeadings: [] }, "notes.not_found", 2],
    [{ path: "maps/map.md", skipHeadings: [] }, "notes.navigation_note", 2],
    [{ path: "notes/Named.md", skipHeadings: ["Missing"] }, "notes.unknown_heading", 2],
    [{ path: "notes/locked.md", skipHeadings: [] }, "notes.unreadable", 1],
  ];
  chmodSync(join(vault, "notes", "locked.md"), 0o000);
  t.after(() => chmodSync(join(vault, "notes", "locked.md"), 0o644));
  for (const [input, code, status] of cases) {
    const result = related(vault, { input });
    refused(result, code, status);
    assert.deepEqual(result.calls, []);
  }
});

test("the vault is accepted before the note is read, and readiness after it is cut", () => {
  const plain = tmp();
  refused(related(plain), "vault.not_vault");

  const linked = vaultOf();
  symlinkSync(tmp(), join(linked, "sources"));
  refused(related(linked), "vault.linked_folder");

  const edited = vaultOf();
  put(edited, ".qmd/index.yml", "collections: {}\n");
  refused(related(edited, { input: { path: "notes/Missing.md", skipHeadings: [] } }), "vault.settings_differ");

  refused(related(vaultOf({}, "unfinished")), "search.not_ready");
  refused(related(vaultOf(), { home: homeWithModels([]) }), "models.missing");
  refused(related(vaultOf(), { path: tmp() }), "search.prerequisite_missing");
});

test("no candidate is printed after any failure of the refresh or the search", () => {
  const vault = vaultOf(others("a"));
  const cases = [
    [{ fail: "update" }, "index.refresh_failed"],
    [{ unembedded: "a.md" }, "index.incomplete_vectors"],
    [{ fail: "query" }, "search.query_failed"],
    [{ garbage: "query" }, "search.query_failed"],
    [{ rerankFails: true }, "search.not_proven"],
  ];
  for (const [behaviour, code] of cases) refused(related(vault, { behaviour }), code);
});

const LONG = "# Named\n\nalpha one two three four.\n\n## Second\n\nbeta one two three four.\n";
const WHOLE = { path: "notes/Named.md", skipHeadings: [] };
// Longer than either part's query and shorter than the whole note's.
const LIMIT = "lex: # Named ## Second beta one two three four.".length;

const queries = (result) => result.calls.filter((call) => call.startsWith("query "));

test("a note too long to search whole is searched in parts and the candidates are merged", () => {
  const vault = vaultOf({ Named: LONG, ...others("a", "b", "c", "d", "e", "f", "g") });
  const result = related(vault, { input: WHOLE, behaviour: { tooLongOver: LIMIT, favours: { beta: "g.md" } } });
  const found = succeeded(result);
  assert.equal(queries(result).length, 3);
  assert.equal(found.searchedParts, 2);
  assert.deepEqual(found.skippedParts, []);
  // Five from each part; a note both parts found is listed once, with its best score. The named
  // note takes the first rank of the stand-in's answer and a place in none.
  assert.deepEqual(
    found.candidates.map(({ path, score }) => [path, score]),
    [
      ["notes/g.md", 1],
      ["notes/a.md", 1 / 2],
      ["notes/b.md", 1 / 3],
      ["notes/c.md", 1 / 4],
      ["notes/d.md", 1 / 5],
      ["notes/e.md", 1 / 6],
    ],
  );
});

test("a part that is too long and cannot be split is named and the others are searched", () => {
  const long = `gamma ${"word ".repeat(30)}`;
  const vault = vaultOf({ Named: `# Named\n\n## Short\n\nbeta.\n\n## Long\n\n${long}\n`, ...others("a") });
  const found = succeeded(related(vault, { input: WHOLE, behaviour: { tooLongOver: 60 } }));
  assert.equal(found.searchedParts, 1);
  assert.deepEqual(found.skippedParts, [{ heading: "Long", excerpt: long.slice(0, 80).trimEnd() }]);
  assert.deepEqual(paths(found), notes("a"));
});

test("with no part searched the run succeeds and says so", () => {
  const vault = vaultOf({ Named: "# Named\n\nOne paragraph.\n", ...others("a") });
  assert.deepEqual(succeeded(related(vault, { input: WHOLE, behaviour: { tooLongOver: 1 } })), {
    nothingToSearch: false,
    candidates: [],
    searchedParts: 0,
    skippedParts: [{ heading: null, excerpt: "One paragraph." }],
    shortfall: null,
  });
});

test("a text over 100,000 characters counts as too long without a qmd run", () => {
  const vault = vaultOf({ Named: `# Named\n\n${"long ".repeat(20_001)}\n\nbeta.\n`, ...others("a") });
  const result = related(vault, { input: WHOLE });
  const found = succeeded(result);
  assert.deepEqual([found.searchedParts, found.skippedParts.length, queries(result).length], [1, 1, 1]);
});

test("the shortfall reports the fewest eligible notes of any part", () => {
  const vault = vaultOf({ Named: LONG, ...others("a", "b") });
  put(vault, "sources/far.md", "Out of reach.");
  const found = succeeded(related(vault, { input: WHOLE, behaviour: { tooLongOver: LIMIT } }));
  assert.deepEqual(found.shortfall, { fewestEligible: 2, eligibleNotes: 3 });
});

test("a later part that fails leaves no candidate from any part", () => {
  const vault = vaultOf({ Named: LONG, ...others("a") });
  const result = related(vault, { input: WHOLE, behaviour: { tooLongOver: LIMIT, failsOn: "lex: # Named ## Second" } });
  refused(result, "search.query_failed");
  assert.equal(queries(result).length, 3);
});

test("the keyword line holds only the start of a long note and meaning search the whole", () => {
  const thought = `${"слово ".repeat(78)}"quoted phrase that runs past the cut" ${"кінець ".repeat(40)}`;
  const vault = vaultOf({ Named: `# Named\n\n${thought}\n`, ...others("a") });
  const result = related(vault, { input: WHOLE });
  succeeded(result);
  const [query, meaning] = result.calls.slice(-2);
  const keywords = query.slice(query.indexOf("lex: ") + "lex: ".length);
  assert.equal(meaning, `vec: # Named ${thought.trim()}`);
  assert.ok(keywords.length <= 500 && keywords.length > 450, String(keywords.length));
  assert.ok(`# Named ${thought}`.replaceAll('"', "").startsWith(`${keywords} `), keywords);
  assert.equal(keywords.split('"').length % 2, 1);
});

test("a name stored decomposed is found by its composed path, and the case stays strict", () => {
  const name = "Мій їжак".normalize("NFD");
  const vault = vaultOf({ [name]: "Думка.", ...others("a") });
  const composed = `notes/${name.normalize("NFC")}.md`;
  const found = succeeded(related(vault, { input: { path: composed, skipHeadings: [] } }));
  assert.deepEqual(paths(found), notes("Named", "a"));
  refused(related(vault, { input: { path: composed.toLowerCase(), skipHeadings: [] } }), "notes.not_found", 2);
});

const keywordsSent = (body) => {
  const vault = vaultOf({ Named: `# Named\n\n${body}\n`, ...others("a") });
  const result = related(vault, { input: WHOLE });
  succeeded(result);
  const query = result.calls.at(-2);
  return query.slice(query.indexOf("lex: ") + "lex: ".length);
};

test("the keyword line takes the start of every paragraph of a long note", () => {
  const paragraphs = ["first", "second", "third"].map((word) => `${word} ${"filler ".repeat(100)}`);
  const keywords = keywordsSent(paragraphs.join("\n\n"));
  assert.ok(keywords.length <= 500 && keywords.length > 400, String(keywords.length));
  for (const word of ["Named", "first", "second", "third"]) assert.ok(keywords.includes(word), word);
  const many = keywordsSent(Array.from({ length: 60 }, (_, i) => `p${i} ${"filler ".repeat(10)}`).join("\n\n"));
  assert.ok(many.length <= 500, String(many.length));
  assert.ok(many.includes(" p0 ") && many.includes(" p59 "), many);
});

test("text without spaces is cut at the limit, not back to the title", () => {
  for (const body of ["間隔反復は記憶を強める。".repeat(80), "字".repeat(900)]) {
    const keywords = keywordsSent(body);
    assert.ok(keywords.length <= 500 && keywords.length > 450, String(keywords.length));
  }
});

test("headings, single line breaks and list items each start a piece of the keyword line", () => {
  const filler = "filler ".repeat(40);
  const words = ["first", "second", "third"];
  for (const body of [
    words.map((word) => `## ${word}\n${word}text ${filler}`).join("\n"),
    words.map((word) => `${word}text ${filler}`).join("\n"),
    words.map((word) => `- ${word}text ${filler}`).join("\n"),
  ]) {
    const keywords = keywordsSent(body);
    assert.ok(keywords.length <= 500, String(keywords.length));
    for (const word of words) assert.ok(keywords.includes(`${word}text filler`), `${word}: ${keywords}`);
  }
});

test("all short list items are in the keyword line when they fit", () => {
  const items = Array.from({ length: 24 }, (_, i) => `- item${i}x`);
  const keywords = keywordsSent([...items, `tail ${"filler ".repeat(60)}`].join("\n"));
  assert.ok(keywords.length <= 500, String(keywords.length));
  for (let i = 0; i < 24; i++) assert.ok(keywords.includes(`item${i}x`), `item${i}x: ${keywords}`);
});

test("a long list, table or code block leaves the paragraphs around it in the keyword line", () => {
  const paragraphs = ["opening", "closing"].map((word) => `${word}text ${"filler ".repeat(20)}`);
  const rows = Array.from({ length: 60 }, (_, i) => `row${i} ${"cell ".repeat(10)}`);
  for (const block of [
    rows.map((row) => `- ${row}`).join("\n"),
    rows.map((row) => `- ${row}`).join("\n\n"),
    ["| a |", "|---|", ...rows.map((row) => `| ${row} |`)].join("\n"),
    ["a | b", "---|---", ...rows.map((row) => `${row} | x`)].join("\n"),
    ["```", ...rows, "", ...rows, "```"].join("\n"),
    rows.map((row) => `> ${row}`).join("\n"),
  ]) {
    for (const gap of ["\n\n", "\n"]) {
      // Without a blank line a plain line after a list or quote belongs to it.
      const body = `${paragraphs[0]}${gap}${block}\n\n${paragraphs[1]}`;
      const keywords = keywordsSent(body);
      assert.ok(keywords.length <= 500, String(keywords.length));
      for (const word of ["openingtext filler", "closingtext filler", "row59 "]) {
        assert.ok(keywords.includes(word), `${word}: ${keywords}`);
      }
    }
  }
});

test("a short list keeps every item in the keyword line when all lines fit", () => {
  const paragraphs = ["first", "second", "third"].map((word) => `${word} ${"filler ".repeat(30)}`);
  const items = Array.from({ length: 8 }, (_, i) => `- item${i}x ${"cell ".repeat(12)}`);
  const keywords = keywordsSent([...paragraphs, items.join("\n")].join("\n\n"));
  assert.ok(keywords.length <= 500, String(keywords.length));
  for (const word of ["first", "second", "third"]) assert.ok(keywords.includes(word), `${word}: ${keywords}`);
  for (let i = 0; i < 8; i++) assert.ok(keywords.includes(`item${i}x`), `item${i}x: ${keywords}`);
});

test("a block that opens with a short line still gives its text to the keyword line", () => {
  const text = "filler ".repeat(20);
  for (const block of [(i) => `**Label:**\nbody${i}x ${text}`, (i) => `> [!note]\n> body${i}x ${text}`]) {
    const keywords = keywordsSent(Array.from({ length: 12 }, (_, i) => block(i)).join("\n\n"));
    assert.ok(keywords.length <= 500, String(keywords.length));
    const named = keywords.match(/body\d+x/g) ?? [];
    assert.ok(named.length >= 8, keywords);
    assert.ok(named.includes("body0x") && named.includes("body11x"), keywords);
  }
});

test("a block with short first and last lines still gives its text to the keyword line", () => {
  const text = "filler ".repeat(20);
  const callout = (i) => `> [!quote]\n> body${i}x ${text}\n> — Author`;
  const label = (i) => `**Claim:**\nbody${i}x ${text}\nYes.`;
  for (const block of [callout, label]) {
    for (const count of [8, 12]) {
      const keywords = keywordsSent(Array.from({ length: count }, (_, i) => block(i)).join("\n\n"));
      assert.ok(keywords.length <= 500, String(keywords.length));
      const named = keywords.match(/body\d+x/g) ?? [];
      assert.ok(named.length >= 8, keywords);
      assert.ok(named.includes("body0x") && named.includes(`body${count - 1}x`), keywords);
    }
  }
  const paragraphs = Array.from({ length: 12 }, (_, i) => `p${i} ${text}`);
  for (const block of [callout(99), label(99), `- Short\n- body99x ${text}\n- End`]) {
    const keywords = keywordsSent([block, ...paragraphs].join("\n\n"));
    assert.ok(keywords.includes("body99x"), keywords);
  }
});

test("very many short lines do not make the keyword line slow", () => {
  const started = performance.now();
  const keywords = keywordsSent("a\n".repeat(40_000));
  assert.ok(keywords.length <= 500, String(keywords.length));
  assert.ok(performance.now() - started < 10_000, `${performance.now() - started} ms`);
});

test("evenly spaced lines that leave room in a block are kept, not replaced by its start", () => {
  for (const count of [23, 30]) {
    const items = Array.from({ length: count }, (_, i) => `- term${i}x\n  ${"described ".repeat(10)}`);
    const keywords = keywordsSent([...items, "- End."].join("\n"));
    assert.ok(keywords.length <= 500, String(keywords.length));
    assert.equal(keywords.match(/term\d+x/g)?.length, count, keywords);
  }
});

test("a short list with little room keeps its first and last items", () => {
  const list = Array.from({ length: 8 }, (_, i) => `- item${i}x here`).join("\n");
  const paragraphs = Array.from({ length: 11 }, (_, i) => `p${i} ${"filler ".repeat(20)}`);
  const keywords = keywordsSent([list, ...paragraphs].join("\n\n"));
  assert.ok(keywords.length <= 500, String(keywords.length));
  assert.ok(keywords.includes("item0x") && keywords.includes("item7x"), keywords);
});

test("titled callouts give their text to the keyword line", () => {
  const callout = (i) => `> [!quote] On how memory works\n> body${i}x ${"filler ".repeat(20)}\n> — Author`;
  for (const count of [9, 10, 11]) {
    const keywords = keywordsSent(Array.from({ length: count }, (_, i) => callout(i)).join("\n\n"));
    assert.ok(keywords.length <= 500, String(keywords.length));
    assert.equal(keywords.match(/body\d+x/g)?.length, count, keywords);
  }
});

test("a NUL character in the note does not break the search", () => {
  const vault = vaultOf({ Named: "# Named\n\nA\0thought.\n", ...others("a") });
  const result = related(vault, { input: WHOLE });
  succeeded(result);
  assert.equal(result.calls.at(-1), "vec: # Named A thought.");
});

test("an echoed input with a line break stays on one error line", () => {
  const vault = vaultOf();
  for (const input of [
    { path: "notes/a\nb.md", skipHeadings: [] },
    { path: "notes/Named.md", skipHeadings: ["a\r\nb"] },
  ]) {
    const result = related(vault, { input });
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /^second-brain: notes\.[a-z_]+: [^\r\n]+\n$/);
  }
});

test("blocks of label lines above their text give the text to the keyword line too", () => {
  const labels = (count) => Array.from({ length: count }, (_, j) => `F${j}: value`);
  const section = (i) => [...labels(8), `body${i}x ${"filler ".repeat(16)}`, ...labels(4)].join("\n");
  const keywords = keywordsSent(Array.from({ length: 4 }, (_, i) => `## S${i}\n\n${section(i)}`).join("\n\n"));
  assert.ok(keywords.length <= 500, String(keywords.length));
  for (let i = 0; i < 4; i++) assert.ok(keywords.includes(`body${i}x`), `body${i}x: ${keywords}`);
});

test("a long line already chosen is not traded for a block's short first lines", () => {
  const long = "- chosen words that fill forty four chars end";
  const list = [...Array.from({ length: 4 }, (_, i) => `- s${i}`.padEnd(12, "x")), long].join("\n");
  const paragraph = (i) => `p${i} ${"filler ".repeat(10)}\nq${i} ${"filler ".repeat(10)}`;
  const keywords = keywordsSent([list, ...Array.from({ length: 7 }, (_, i) => paragraph(i))].join("\n\n"));
  assert.ok(keywords.length <= 500, String(keywords.length));
  assert.ok(keywords.includes("forty four chars end"), keywords);
});

test("which lines of a block reach the keyword line depends on what was left out", () => {
  const labels = (count) => Array.from({ length: count }, (_, j) => `F${j}: value`);
  const sent = (count, before, after) => {
    const section = (i) => [...labels(before), `body${i}x ${"filler ".repeat(8)}`, ...labels(after)].join("\n");
    const keywords = keywordsSent(Array.from({ length: count }, (_, i) => `## S${i}\n\n${section(i)}`).join("\n\n"));
    assert.ok(keywords.length <= 500, String(keywords.length));
    return { keywords, named: keywords.match(/body\d+x/g)?.length, text: keywords.match(/filler/g)?.length ?? 0 };
  };
  // Three lines chosen and a long one left out: the start of the block, which holds most of its text.
  const three = sent(8, 1, 2);
  assert.ok(three.named === 8 && three.text >= 30, three.keywords);
  // More than three: each carries on with the lines after it, so the text is reached further down.
  const more = sent(6, 8, 2);
  assert.equal(more.named, 6, more.keywords);
  // A line a little over the shortest piece counts as long.
  const short = sent(8, 1, 1);
  assert.equal(short.named, 8, short.keywords);
  // Chosen lines that do not fit uncut are shared as they are.
  const full = sent(3, 8, 6);
  assert.ok(full.named === 3 && full.text >= 10, full.keywords);
});
