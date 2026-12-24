import assert from "node:assert/strict";
import { test } from "node:test";
import { parseLinks } from "../scripts/lib/links.mjs";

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
