import assert from "node:assert/strict";
import { test } from "node:test";
import { hasPlace, indexFiles, parseLinks, readNote, resolveTarget } from "../scripts/lib/links.mjs";

const found = (text) => parseLinks(text).map((link) => link.text);
const only = (text) => {
  const links = parseLinks(text);
  assert.equal(links.length, 1, JSON.stringify(links));
  return links[0];
};

test("a wikilink gives its line, text, target, place and embed mark", () => {
  assert.deepEqual(only("one\nsee [[Note#Part|shown]] here"), {
    line: 2,
    text: "[[Note#Part|shown]]",
    target: "Note",
    place: "Part",
    embed: false,
    markdown: false,
    outside: false,
  });
  assert.equal(only("![[image.png|300]]").embed, true);
  assert.equal(only("[[Note#A#B]]").place, "A#B");
  assert.equal(only("[[#^abc]]").target, "");
});

test("internal Markdown links and images are links, with angle brackets and titles", () => {
  assert.equal(only("[a](Other.md)").markdown, true);
  assert.equal(only("![a](pic.png)").embed, true);
  assert.equal(only('[a](Other.md "title")').target, "Other.md");
  assert.equal(only("[a](<My note.md#Part>)").target, "My note.md");
  assert.equal(only("[a](<My note.md#Part>)").place, "Part");
  assert.equal(only("[a](Plan(2).md)").target, "Plan(2).md");
  assert.deepEqual(found("[![img](a.png)](b.md)"), ["[![img](a.png)](b.md)", "![img](a.png)"]);
});

test("links in frontmatter are read, also when indented deeply", () => {
  const text = '---\nrelated:\n  - key:\n\n    - "[[One]]"\nup: "[[Two]]"\n---\nbody';
  assert.deepEqual(found(text), ["[[One]]", "[[Two]]"]);
});

test("an escaped pipe in a table separates the display text", () => {
  assert.equal(only("| [[Note\\|shown]] | x |").target, "Note");
});

test("addresses with a scheme are ignored, file: leads outside", () => {
  assert.deepEqual(found("[a](https://x.org) [b](mailto:a@b.c) [c](obsidian://open?x=1) [d](//host/x)"), []);
  assert.equal(only("[f](file:///etc/hosts)").outside, true);
});

test("escaped brackets and empty targets are not links", () => {
  assert.deepEqual(found("\\[[Note]] \\[a](b.md) [[]] [x]() [ ] (y)"), []);
});

test("fenced code is skipped, also inside quotes and callouts", () => {
  assert.deepEqual(found("```\n[[a]]\n```\n~~~~js\n[[b]]\n~~~\n[[c]]\n~~~~\n[[d]]"), ["[[d]]"]);
  assert.deepEqual(found("> [!note]\n> ```\n> [[a]]\n> ```\n> [[b]]"), ["[[b]]"]);
  assert.deepEqual(found("> ```\n> [[a]]\nafter the quote [[b]]"), ["[[b]]"]);
  assert.deepEqual(found("- item\n\n      ```\n      [[a]]\n      ```\n[[b]]"), ["[[b]]"]);
});

test("indented blocks outside lists are code", () => {
  assert.deepEqual(found("text\n\n    [[a]]\n\n\t[[b]]\nend [[c]]"), ["[[c]]"]);
  assert.deepEqual(found("# Title\n    [[a]]"), []);
});

test("indented lines in lists and paragraphs are not code", () => {
  assert.deepEqual(found("- item\n\n    [[a]]\n    - [[b]]"), ["[[a]]", "[[b]]"]);
  assert.deepEqual(found("1. item\n\n\n    [[c]]"), ["[[c]]"]);
  assert.deepEqual(found("paragraph\n    [[d]]"), ["[[d]]"]);
  assert.deepEqual(found("- item\n\ntext\n\n    [[e]]"), []);
});

test("inline code is skipped, also over a line break, and unmatched backticks hide nothing", () => {
  assert.deepEqual(found("`[[a]]` ``x ` [[b]]`` [[c]]"), ["[[c]]"]);
  assert.deepEqual(found("`start\n[[a]] end` [[b]]"), ["[[b]]"]);
  assert.deepEqual(found("a ` b [[c]]"), ["[[c]]"]);
  assert.deepEqual(found("- a ` b\n- [[d]] ` e"), ["[[d]]"]);
  assert.deepEqual(found("\\` [[e]] `"), ["[[e]]"]);
  assert.equal(only("[`code`](x.md)").text, "[`code`](x.md)");
});

const files = [
  "notes/Alpha.md",
  "notes/Plan.md",
  "sources/Plan.md",
  "notes/deep/Beta.md",
  "notes/My note.md",
  "notes/Node.js.md",
  "attachments/pic.png",
  "attachments/Alpha.pdf",
  "notes/50%.md",
];
const index = indexFiles(files);
const resolve = (text, from = "notes/Alpha.md", within = index) => resolveTarget(within, only(text), from);
const at = (path) => ({ kind: "found", path });

test("a bare name finds a note first, then a file with that extension", () => {
  assert.deepEqual(resolve("[[Beta]]"), at("notes/deep/Beta.md"));
  assert.deepEqual(resolve("[[Beta.md]]"), at("notes/deep/Beta.md"));
  assert.deepEqual(resolve("[[Node.js]]"), at("notes/Node.js.md"));
  assert.deepEqual(resolve("[[pic.png]]"), at("attachments/pic.png"));
  assert.deepEqual(resolve("[[Alpha]]"), at("notes/Alpha.md"));
  assert.deepEqual(resolve("[[pic]]"), { kind: "missing" });
  assert.deepEqual(resolve("[[Gone]]"), { kind: "missing" });
});

test("a target without a name is the note itself", () => {
  assert.deepEqual(resolve("[[#Part]]", "notes/My note.md"), at("notes/My note.md"));
});

test("two files that fit are ambiguous, with every candidate", () => {
  assert.deepEqual(resolve("[[Plan]]"), { kind: "ambiguous", candidates: ["notes/Plan.md", "sources/Plan.md"] });
});

test("a path goes from the root, then from the note's folder, then as an ending", () => {
  assert.deepEqual(resolve("[[sources/Plan]]"), at("sources/Plan.md"));
  assert.deepEqual(resolve("[a](deep/Beta.md)"), at("notes/deep/Beta.md"));
  assert.deepEqual(resolve("[a](../sources/Plan.md)"), at("sources/Plan.md"));
  assert.deepEqual(resolve("[a](./Plan.md)"), at("notes/Plan.md"));
  assert.deepEqual(resolve("[a](/sources/Plan.md)"), at("sources/Plan.md"));
  assert.deepEqual(resolve("[[deep/Beta]]", "sources/Plan.md"), at("notes/deep/Beta.md"));
  assert.deepEqual(resolve("[[other/Beta]]"), { kind: "missing" });
});

test("a path that leaves the vault is outside", () => {
  assert.deepEqual(resolve("[a](../../secret.md)"), { kind: "outside" });
  assert.deepEqual(resolve("[[../../Beta]]"), { kind: "outside" });
  assert.deepEqual(resolve("[a](%2E%2E/%2E%2E/x.md)"), { kind: "outside" });
  assert.deepEqual(resolve("[a](file:///etc/hosts)"), { kind: "outside" });
});

test("letter case and the way letters are stored do not matter", () => {
  assert.deepEqual(resolve("[[ALPHA]]"), at("notes/Alpha.md"));
  assert.deepEqual(resolve("[[Sources/PLAN.MD]]"), at("sources/Plan.md"));
  const composed = "Й".normalize("NFC");
  const decomposed = "Й".normalize("NFD");
  assert.notEqual(composed, decomposed);
  for (const [stored, written] of [
    [composed, decomposed],
    [decomposed, composed],
  ]) {
    const path = `notes/${stored}.md`;
    assert.deepEqual(resolve(`[[${written.toLowerCase()}]]`, "notes/a.md", indexFiles([path])), at(path));
  }
});

test("a Markdown target is percent-decoded, a wikilink and a malformed sequence are not", () => {
  assert.deepEqual(resolve("[a](My%20note.md)"), at("notes/My note.md"));
  assert.deepEqual(resolve("[a](<My note.md>)"), at("notes/My note.md"));
  assert.deepEqual(resolve("[a](50%.md)"), at("notes/50%.md"));
  assert.deepEqual(resolve("[[My%20note]]"), { kind: "missing" });
});

const has = (note, place, markdown = false) => hasPlace(readNote(note), { place, markdown });

test("a heading matches without formatting and the characters a link cannot hold", () => {
  const note =
    "# Plain\n## **Bold** and `code` ##\n### A: B | C\n## See [[Other|this]]\n## [text](url) here\nUnder\n---\n";
  for (const place of ["plain", "Bold and code", "A B C", "See this", "See Other this", "text here", "Under"]) {
    assert.equal(has(note, place), true, place);
  }
  assert.equal(has(note, "Missing"), false);
  assert.equal(has("> ## Quoted", "Quoted"), true);
  assert.equal(has("## C# tips", "C# tips"), true);
  assert.equal(has("## Two words", "Two%20words", true), true);
});

test("nested headings must appear in that order", () => {
  const note = "# A\ntext\n## B\n# C\n";
  assert.equal(has(note, "A#B"), true);
  assert.equal(has(note, "B#A"), false);
});

test("a heading inside code or frontmatter is not a heading", () => {
  assert.equal(has("```\n# Code\n```\n", "Code"), false);
  assert.equal(has("---\n# Comment\n---\n", "Comment"), false);
});

test("a block reference matches a block identifier", () => {
  const note = "a paragraph ^abc-1\n\n| t |\n\n^table\n\n`^code`\n";
  assert.equal(has(note, "^ABC-1"), true);
  assert.equal(has(note, "^table"), true);
  assert.equal(has(note, "^code"), false);
  assert.equal(has(note, "^abc"), false);
});

test("aliases are read from the usual frontmatter forms", () => {
  const aliases = (front) => readNote(`---\n${front}\n---\nbody`).aliases;
  assert.deepEqual(aliases("aliases: [One, \"Two, too\", 'Three']"), ["One", "Two, too", "Three"]);
  assert.deepEqual(aliases('aliases:\n  - One\n  - "Two"\nother: x'), ["One", "Two"]);
  assert.deepEqual(aliases("aliases:\n- One\n# comment\n- Two"), ["One", "Two"]);
  assert.deepEqual(aliases("alias: One, Two"), ["One", "Two"]);
  assert.deepEqual(aliases("aliases: 'It''s'"), ["It's"]);
  assert.deepEqual(aliases("aliases: []"), []);
  assert.deepEqual(readNote("aliases: [x]").aliases, []);
});

test("a note is a draft when its status says so", () => {
  const draft = (front) => readNote(`---\n${front}\n---\n`).draft;
  assert.equal(draft("status: draft"), true);
  assert.equal(draft('status: "Draft" # not yet'), true);
  assert.equal(draft("status: permanent"), false);
  assert.equal(readNote("status: draft").draft, false);
});

test("a block identifier at the end of a heading is not part of its text", () => {
  assert.equal(has("## Here ^abc", "Here"), true);
  assert.equal(has("## Here ^abc", "^abc"), true);
});

test("a code fence that starts on a list line hides only its code", () => {
  for (const [open, indent] of [
    ["- ", "  "],
    ["1. ", "   "],
    ["- [ ] ", "  "],
    ["> - ", ">   "],
    ["- - ", "    "],
  ]) {
    const quote = open.startsWith(">") ? "> " : "";
    const text = `${open}\`\`\`js\n${indent}[[Code]]\n${indent}\`\`\`\n${quote}[[After]]\n\n## Real\n`;
    assert.deepEqual(found(text), ["[[After]]"], open);
    assert.equal(has(text, "Real"), true, open);
  }
});

test("a quoted line inside a fence does not close it", () => {
  assert.deepEqual(found("```md\n> [!note]\n> ```\n[[Code]]\n```\n[[After]]"), ["[[After]]"]);
  assert.deepEqual(found("> ```\n> > ```\n> [[Code]]\n> ```\n[[After]]"), ["[[After]]"]);
});

test("a quote indented under a list item keeps the list", () => {
  assert.deepEqual(found("- item\n  > quote\n\n    [[One]]"), ["[[One]]"]);
  assert.deepEqual(found("- item\n  > quote\n    [[Two]]"), ["[[Two]]"]);
  assert.deepEqual(found("- item\n> quote\n\n    [[Code]]"), []);
});

test("a Markdown link whose text goes over a line is a link, a wikilink over a line is not", () => {
  const link = only("see [a long\nlabel](Gone.md) here");
  assert.equal(link.line, 1);
  assert.equal(link.target, "Gone.md");
  assert.equal(link.text, "[a long\nlabel](Gone.md)");
  assert.deepEqual(found("[[One\nTwo]]"), []);
  assert.deepEqual(found("[a\n\nb](Gone.md)"), []);
  assert.deepEqual(
    parseLinks("> one\n> [a](A.md) and\n> [[B]]").map((found) => found.line),
    [2, 3],
  );
});

test("a long line or a large embedded image neither stops nor slows the reading", () => {
  const start = performance.now();
  assert.deepEqual(found(`![](data:image/png;base64,${"A".repeat(12_000_000)}) [[After]]`), ["[[After]]"]);
  assert.deepEqual(found("x](b) ".repeat(40_000)), []);
  assert.deepEqual(found(`${"x".repeat(200_000)}](b)`), []);
  assert.equal(found(`[a](${"p".repeat(12_000_000)}.md)`).length, 1);
  assert.equal(found("[[a]] ".repeat(20_000)).length, 20_000);
  assert.deepEqual(found("[[".repeat(100_000)), []);
  assert.ok(performance.now() - start < 3000, `${performance.now() - start} ms`);
});

test("math is not read as links, money amounts hide nothing", () => {
  assert.deepEqual(found("$$\nA = [[1,2]]\n$$\n$[[x]]$ and $a + [[y]]$"), []);
  assert.deepEqual(found("it costs $5, see [[A]], not $10"), ["[[A]]"]);
  assert.deepEqual(found("$5-$10 [[B]]\n5$ [[C]] 10$"), ["[[B]]", "[[C]]"]);
  assert.deepEqual(found("\\$ [[D]] \\$ and $$ alone [[E]]"), ["[[D]]", "[[E]]"]);
});

test("display text of a wikilink may hold brackets", () => {
  assert.equal(only("[[Gone|see [1]]]").target, "Gone");
  assert.equal(only("[[B|x [y] z]]").text, "[[B|x [y] z]]");
  assert.equal(only("| [[B\\|[1]]] |").target, "B");
});

test("escapes and &amp; in a Markdown destination are read as the characters they stand for", () => {
  assert.equal(only("[a](Plan\\(2\\).md)").target, "Plan(2).md");
  assert.equal(only("[a](Plan\\(.md)").target, "Plan(.md");
  assert.equal(only("[a](<R&amp;D.md>)").target, "R&D.md");
});

test("an unbalanced or spaced parenthesis in a destination does not stall the reading", () => {
  const name = "a".repeat(100_000);
  const start = performance.now();
  assert.deepEqual(found(`[Plan](Plan(${name}.md`), []);
  assert.deepEqual(found(`[Report](Report(${name}) copy.md)`), []);
  assert.equal(only("[a](Plan(v(2)).md)").target, "Plan(v(2)).md");
  assert.ok(performance.now() - start < 3000, `${performance.now() - start} ms`);
});

test("a display equation over several lines is math and hides nothing around it", () => {
  const between = "$$\nx = a\n+ b\n$$\nwhere [[Gone]] is and\n$$\ny = c\n$$";
  assert.deepEqual(found(between), ["[[Gone]]"]);
  assert.equal(parseLinks(between)[0].line, 5);
  assert.deepEqual(found("$$\nx = a\n+ [[1,2]]\n- [[3,4]]\n\n[[5]]\n$$\n[[After]]"), ["[[After]]"]);
  assert.deepEqual(found("> $$\n> - [[1,2]]\n> $$ then [[A]]"), ["[[A]]"]);
  assert.deepEqual(found("see $$\n+ [[1,2]]\n$$ [[B]]"), ["[[B]]"]);
  assert.deepEqual(found("$$\n\n[[Open]]"), ["[[Open]]"]);
  assert.deepEqual(found("$$\n[[Open]]\n```\n$$\n```"), ["[[Open]]"]);
  assert.deepEqual(found("> $$\n[[Open]]\n$$"), ["[[Open]]"]);
});

test("a dollar after a digit or inside a wikilink opens no math", () => {
  assert.deepEqual(found("коштує 100$, дивись [[Gone]], або 200$."), ["[[Gone]]"]);
  assert.deepEqual(found("(100$) [[A]] (200$)"), ["[[A]]"]);
  assert.deepEqual(found("[[Price $5]] then [[Rate 5$]]"), ["[[Price $5]]", "[[Rate 5$]]"]);
  assert.deepEqual(found("[[A $$]]\n[[B]]\n[[C $$]]"), ["[[A $$]]", "[[B]]", "[[C $$]]"]);
});

test("two unrelated `$$` marks hide nothing between them", () => {
  assert.deepEqual(found("Price: $$\n\nSee [[Gone]].\n\nPrice: $$"), ["[[Gone]]"]);
  assert.deepEqual(found("- [[A]]: $$\n- [[B]]: $$$\n- [[C]]: $$"), ["[[A]]", "[[B]]", "[[C]]"]);
  assert.deepEqual(found("Hence $$ a = b\n= c $$\n\nSee [[Gone]].\n\n$$ d $$"), ["[[Gone]]"]);
  assert.deepEqual(found("- $$ a = b\n  = c $$\n- [[Gone]]\n- $$ d $$"), ["[[Gone]]"]);
  assert.deepEqual(found("- $$ a\n  + [[1,2]]\n  $$\n[[After]]"), ["[[After]]"]);
});

test("many math marks in one paragraph are read quickly", () => {
  const start = performance.now();
  assert.deepEqual(found("$[[x]]$ ".repeat(50_000)), []);
  found("$$x ".repeat(100_001));
  assert.ok(performance.now() - start < 3000, `${performance.now() - start} ms`);
});

test("`$$` used as a price level opens no equation across list items or paragraphs", () => {
  assert.deepEqual(found("- $$ — [[B]]\n- $$$ — [[C]]"), ["[[B]]", "[[C]]"]);
  assert.deepEqual(found("- $$ — [[A]]\n- [[B]]\n- $$ — [[C]]"), ["[[A]]", "[[B]]", "[[C]]"]);
  assert.deepEqual(found("$$ places:\n- [[B]]\n- [[B2]]\n\n$$$ places:\n- [[C]]"), ["[[B]]", "[[B2]]", "[[C]]"]);
  assert.deepEqual(found("Price: $$\n\nSee [[Gone]].\n\n$$\nx = 1\n$$"), ["[[Gone]]"]);
  assert.deepEqual(found("- $ — [[A]]\n- $$ — [[Gone]]\n\nDinner: $$ per person."), ["[[A]]", "[[Gone]]"]);
});
