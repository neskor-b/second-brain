import assert from "node:assert/strict";
import { chmodSync, mkdirSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  cutNote,
  describePart,
  linkFacts,
  matchName,
  parseNote,
  partText,
  readVault,
  splitPart,
} from "../scripts/lib/notes.mjs";
import { put, tmp } from "./helpers/vault.mjs";

const vaultOf = (files) => {
  const vault = tmp();
  for (const [path, text] of Object.entries(files)) put(vault, path, text);
  return vault;
};

const match = (vault, line) => {
  const { match: kind, notes } = matchName(readVault(vault).notes, line);
  return [kind, notes.map((note) => note.path)];
};

const SAMPLE = "second-brain-trial-01234567-89ab-cdef-0123-456789abcdef.md";

test("the notes are the indexed markdown files and nothing else", () => {
  const vault = vaultOf({
    "notes/One.md": "",
    "maps/Map.md": "",
    "Root.md": "",
    "notes/deep/attachments/Kept.md": "",
    "_system/agreements.md": "",
    "attachments/Skipped.md": "",
    ".trash/Skipped.md": "",
    "notes/.hidden.md": "",
    "notes/build/Skipped.md": "",
    "notes/node_modules/Skipped.md": "",
    "notes/picture.png": "",
    "notes/Shouting.MD": "",
    [`notes/${SAMPLE}`]: "",
  });
  assert.deepEqual(
    readVault(vault).notes.map((note) => note.path),
    ["Root.md", "maps/Map.md", "notes/One.md", "notes/deep/attachments/Kept.md"],
  );
});

test("a file-system link is never followed, at any depth", () => {
  const outside = vaultOf({ "Secret.md": "# Secret" });
  const vault = vaultOf({ "notes/One.md": "" });
  symlinkSync(outside, join(vault, "sources"));
  symlinkSync(outside, join(vault, "notes", "nested"));
  symlinkSync(join(outside, "Secret.md"), join(vault, "notes", "Alias.md"));
  assert.deepEqual(
    readVault(vault).notes.map((note) => note.path),
    ["notes/One.md"],
  );
});

test("what cannot be read is listed, and a note keeps its file name", (t) => {
  const vault = vaultOf({ "notes/Locked.md": "", "notes/shut/Inside.md": "" });
  chmodSync(join(vault, "notes", "Locked.md"), 0o000);
  chmodSync(join(vault, "notes", "shut"), 0o000);
  t.after(() => chmodSync(join(vault, "notes", "shut"), 0o755));
  const { notes, unread } = readVault(vault);
  assert.deepEqual(unread, ["notes/Locked.md", "notes/shut"]);
  assert.deepEqual(
    notes.map((note) => [note.path, note.unreadable]),
    [["notes/Locked.md", true]],
  );
  assert.deepEqual(match(vault, "locked"), ["one", ["notes/Locked.md"]]);
});

test("a folder that is named like a note is not read as one", () => {
  const vault = tmp();
  mkdirSync(join(vault, "notes", "Folder.md"), { recursive: true });
  assert.deepEqual(readVault(vault), { notes: [], unread: [] });
});

test("headings are read with their level, and not from code blocks or properties", () => {
  const text = [
    "---",
    "# a comment in the properties",
    "---",
    "Intro #tag",
    "# Title #",
    "```sh",
    "# not a heading",
    "```",
    "~~~~",
    "~~~",
    "## still code",
    "~~~~",
    "  ### Third",
    "    # indented code",
    "###### Sixth",
    "####### too deep",
    "#none",
    "## C#",
  ].join("\r\n");
  assert.deepEqual(
    parseNote("notes/A.md", text).headings.map(({ level, text }) => [level, text]),
    [
      [1, "Title"],
      [3, "Third"],
      [6, "Sixth"],
      [2, "C#"],
    ],
  );
});

test("the title is the first level-1 heading, else the file name", () => {
  assert.equal(parseNote("notes/File name.md", "## Sub\n# Real title\n# Later").title, "Real title");
  assert.equal(parseNote("notes/File name.md", "## Sub only").title, "File name");
});

test("aliases are read in every list form", () => {
  const aliases = (properties) => parseNote("A.md", `---\n${properties}\n---\n`).aliases;
  assert.deepEqual(aliases("aliases: [One, \"Two, too\", 'It''s']"), ["One", "Two, too", "It's"]);
  assert.deepEqual(aliases('aliases:\n  - One\n  - "Two"\ntype: concept\ntags:\n  - no'), ["One", "Two"]);
  assert.deepEqual(aliases("aliases:\n- One # note"), ["One"]);
  assert.deepEqual(aliases("aliases: Single"), ["Single"]);
  assert.deepEqual(aliases("aliases: []"), []);
  assert.deepEqual(parseNote("A.md", "aliases: [no properties]").aliases, []);
});

test("a navigation note is under maps/ or typed as navigation", () => {
  assert.equal(parseNote("maps/A.md", "").navigation, true);
  assert.equal(parseNote("notes/A.md", "---\ntype: navigation\n---\n").navigation, true);
  assert.equal(parseNote("notes/A.md", '---\ntype: "Navigation"\n---\n').navigation, true);
  assert.equal(parseNote("notes/maps/A.md", "type: navigation").navigation, false);
});

test("a name is matched by file name or alias, ignoring case and composition", () => {
  const vault = vaultOf({
    ["notes/Київ їжак.md".normalize("NFD")]: "",
    "notes/Other.md": "---\naliases: [Second Name]\n---\n",
  });
  assert.deepEqual(match(vault, "КИЇВ ЇЖАК"), ["one", ["notes/Київ їжак.md".normalize("NFD")]]);
  assert.deepEqual(match(vault, "second name"), ["one", ["notes/Other.md"]]);
  assert.deepEqual(match(vault, "notes/Other.md"), ["one", ["notes/Other.md"]]);
  assert.deepEqual(match(vault, "Other.md"), ["none", []]);
  assert.deepEqual(match(vault, "Missing"), ["none", []]);
});

test("more than one match is reported, and a path selects one of them", () => {
  const vault = vaultOf({
    "notes/Twin.md": "",
    "sources/Twin.md": "",
    "maps/Third.md": "---\naliases: [twin]\n---\n",
  });
  assert.deepEqual(match(vault, "Twin"), ["many", ["maps/Third.md", "notes/Twin.md", "sources/Twin.md"]]);
  assert.deepEqual(match(vault, "sources/Twin.md"), ["one", ["sources/Twin.md"]]);
});

test("a single match that is a navigation note is reported as one", () => {
  const vault = vaultOf({ "maps/Map.md": "" });
  assert.deepEqual(match(vault, "map"), ["navigation", ["maps/Map.md"]]);
  assert.deepEqual(match(vault, "maps/Map.md"), ["navigation", ["maps/Map.md"]]);
});

const facts = (files, path = "notes/Named.md") => {
  const { notes } = readVault(vaultOf(files));
  return linkFacts(
    notes,
    notes.find((note) => note.path === path),
  );
};

test("every link form is found, from the named note outwards", () => {
  const forms = {
    wiki: "[[wiki]]",
    heading: "see [[heading#Part|shown text]]",
    block: "[[block^abc123]]",
    embed: "![[embed]]",
    path: "[[sources/path.md]]",
    table: "| [[table\\|shown]] |",
    cased: "[[CASED]]",
    aliased: "[[Another name]]",
    markdown: "[text](../sources/markdown.md)",
    encoded: "[text](../sources/With%20space.md#part)",
    angled: '[text](<../sources/angled one.md> "Title")',
    rooted: "[text](/sources/rooted.md)",
    bare: "[text](bare)",
    bracketed: "[text](paren%20(1).md)",
    reference: "[text][r]\n\n[r]: ../sources/reference.md",
  };
  const files = { "notes/Named.md": `---\nrelated: "[[property]]"\n---\n${Object.values(forms).join("\n\n")}\n` };
  const names = ["wiki", "heading", "block", "embed", "path", "table", "cased", "markdown", "With space"];
  names.push("angled one", "rooted", "bare", "paren (1)", "reference", "property");
  for (const name of names) files[`sources/${name}.md`] = "";
  files["sources/aliased.md"] = "---\naliases: [Another name]\n---\n";
  assert.deepEqual(
    facts(files).linked,
    Object.keys(files)
      .filter((path) => path !== "notes/Named.md")
      .sort(),
  );
});

test("a link from another note to the named note counts, in every place", () => {
  const files = {
    "notes/Named.md": "---\naliases: [Nickname]\n---\n",
    "notes/By name.md": "[[named]]",
    "notes/By alias.md": "---\nup: '[[nickname]]'\n---\n",
    "sources/By path.md": "[x](../notes/Named.md)",
    "notes/Not linked.md": "Named, [[Namedly]], [web](https://example.com/Named.md)",
    "notes/In code.md": "`[[Named]]`\n\n```\n[[Named]]\n```",
  };
  assert.deepEqual(facts(files).linked, ["notes/By alias.md", "notes/By name.md", "sources/By path.md"]);
});

test("an ambiguous name counts for each note it fits, and the named note is never listed", () => {
  const files = {
    "notes/Named.md": "[[Twin]] [[Named]] [[#Heading]]",
    "notes/Twin.md": "",
    "sources/Twin.md": "",
    "sources/Named.md": "",
  };
  assert.deepEqual(facts(files).linked, ["notes/Twin.md", "sources/Named.md", "sources/Twin.md"]);
});

test("a folder in a link narrows the notes it can mean", () => {
  const files = { "notes/Named.md": "[[sources/Twin]]", "notes/Twin.md": "", "a/sources/Twin.md": "" };
  assert.deepEqual(facts(files).linked, ["a/sources/Twin.md"]);
});

test("navigation notes are listed apart, each saying whether it lists the named note", () => {
  const files = {
    "notes/Named.md": "[[Listing]]",
    "maps/Listing.md": "[[Named]]",
    "maps/Other.md": "",
    "notes/Typed.md": "---\ntype: navigation\n---\n![[Named]]",
  };
  assert.deepEqual(facts(files), {
    linked: [],
    navigationNotes: [
      { path: "maps/Listing.md", listsNote: true },
      { path: "maps/Other.md", listsNote: false },
      { path: "notes/Typed.md", listsNote: true },
    ],
  });
});

const whole = (text, skip = []) => cutNote(parseNote("notes/A.md", text), skip);
const cut = (text, skip) => {
  const part = whole(text, skip);
  return part && partText(part);
};
const split = (text) => splitPart(whole(text)).map(partText);

test("the properties and the skipped sections are cut, leaving the title and the thought", () => {
  const text = [
    "---",
    "id: 123",
    "---",
    "# Title",
    "",
    "The thought.",
    "",
    "## Detail",
    "More of it.",
    "## Connections",
    "- [[Other]]",
    "### Under connections",
    "gone too",
    "## Kept again",
    "kept",
    "## Sources",
    "a book",
  ].join("\n");
  assert.equal(
    cut(text, ["Connections", "Sources"]),
    "# Title\n\nThe thought.\n\n## Detail\nMore of it.\n## Kept again\nkept",
  );
});

test("a note without a level-1 heading is titled by its file name", () => {
  assert.equal(cut("Only a thought."), "# A\n\nOnly a thought.");
  assert.equal(cut("Before.\n# Title\nAfter."), "# Title\n\nBefore.\nAfter.");
});

test("a heading inside a code block neither cuts nor splits", () => {
  const text = "# T\n\nStart.\n```\n## Connections\n```\nEnd.";
  assert.equal(cut(text, ["Connections"]), text);
  assert.deepEqual(split(text), []);
});

test("a note with a title and service information only has no thought", () => {
  for (const text of [
    "",
    "---\nid: 1\n---\n",
    "# Title",
    "# Title\n\n## Connections\n- [[A]]\n\n## Sources\nbook",
    "## Empty heading\n\n## Connections\n- [[A]]",
  ]) {
    assert.equal(whole(text, ["Connections", "Sources"]), null, JSON.stringify(text));
  }
});

test("a long text is split at its highest headings first, each part under the title", () => {
  assert.deepEqual(split("# Title\nIntro.\n## One\nFirst.\n### Sub\nDeeper.\n## Two\nSecond."), [
    "# Title\n\nIntro.",
    "# Title\n\n## One\nFirst.\n### Sub\nDeeper.",
    "# Title\n\n## Two\nSecond.",
  ]);
  assert.deepEqual(split("# Title\n\n## One\nFirst.\n### Sub\nDeeper."), [
    "# Title\n\n## One\nFirst.",
    "# Title\n\n### Sub\nDeeper.",
  ]);
});

test("a section without headings is split at paragraphs, and code blocks stay whole", () => {
  assert.deepEqual(split("# Title\n\nFirst.\nSame paragraph.\n\nSecond.\n\n```\na\n\nb\n```"), [
    "# Title\n\nFirst.\nSame paragraph.",
    "# Title\n\nSecond.",
    "# Title\n\n```\na\n\nb\n```",
  ]);
});

test("a heading stays with the text it introduces", () => {
  assert.deepEqual(split("# T\n\n## One\n\nFirst.\n\nMore."), ["# T\n\n## One\n\nFirst.", "# T\n\nMore."]);
});

test("one paragraph cannot be split further", () => {
  for (const text of ["One paragraph.", "# Title\n\nOne paragraph.\nStill it.", "## One\n\nA section."]) {
    assert.deepEqual(split(text), [], JSON.stringify(text));
  }
});

test("a part is named by the heading it belongs to and its first words", () => {
  const long = "word ".repeat(40);
  const parts = splitPart(whole(`Intro ${long}\n## One\nFirst.\n\nSecond.`));
  assert.deepEqual(describePart(parts[0]), { heading: null, excerpt: `Intro ${long}`.slice(0, 80).trimEnd() });
  assert.deepEqual(splitPart(parts[1]).map(describePart), [
    { heading: "One", excerpt: "First." },
    { heading: "One", excerpt: "Second." },
  ]);
});

test("the parts together hold the whole thought", () => {
  const text = "# Title\nIntro.\n\nAgain.\n## One\n\nFirst.\n\nMore.\n## Two\nSecond.";
  const words = (body) => body.replace("# Title", "").match(/\S+/g) ?? [];
  const leaves = (part) => {
    const parts = splitPart(part);
    return parts.length ? parts.flatMap(leaves) : [part];
  };
  assert.deepEqual(
    leaves(whole(text)).flatMap((part) => words(part.body)),
    words(text),
  );
});

test("a code span ends with its block, so stray backticks hide no link", () => {
  const stray = {
    paragraphs: "Зв`язок.\n\n[[linked]]\n\nОб`єкт.",
    items: "- пам`ять\n- [[linked]]\n- об`єкт",
    heading: "Зв`язок.\n## [[linked]]\nОб`єкт.",
    table: "| зв`язок |\n| [[linked]] |\n| об`єкт |",
  };
  for (const [where, body] of Object.entries(stray)) {
    const files = { "notes/Named.md": body, "notes/linked.md": "", "maps/Map.md": "П`ять.\n\n[[Named]]\n\nОб`єкт." };
    assert.deepEqual(
      facts(files),
      { linked: ["notes/linked.md"], navigationNotes: [{ path: "maps/Map.md", listsNote: true }] },
      where,
    );
  }
  const wrapped = { "notes/Named.md": "Code `starts\n[[linked]] ends` here.", "notes/linked.md": "" };
  assert.deepEqual(facts(wrapped).linked, []);
});

test("comments and dividers alone are no thought", () => {
  for (const text of ["# T\n\n%% service %%", "# T\n\n<!-- a\nb -->", "# T\n\n---\n\n* * *\n___", "%%\n\nx\n%%"]) {
    assert.equal(whole(text), null, JSON.stringify(text));
  }
  assert.equal(cut("# T\n\n%% aside %%\nThought."), "# T\n\n%% aside %%\nThought.");
});

test("a last heading with no text is no part of its own", () => {
  assert.deepEqual(split("# T\n\n## A\nOne.\n## B\nTwo.\n## Later"), [
    "# T\n\n## A\nOne.",
    "# T\n\n## B\nTwo.\n## Later",
  ]);
  assert.deepEqual(split("# T\n\n## A\nOne.\n## Later"), []);
});

test("a byte-order mark hides no heading", () => {
  const note = parseNote("notes/x.md", "\uFEFF# T\n\nThought.");
  assert.deepEqual([note.title, note.headings], ["T", [{ level: 1, text: "T" }]]);
  assert.equal(cut("\uFEFF## Connections\n- [[A]]", ["Connections"]), null);
});

test("a fence opened on a list or quote line ends where it was closed", () => {
  for (const [open, close] of [
    ["- ```sh", "  ```"],
    ["1. ~~~", "   ~~~"],
    ["> ```", "> ```"],
  ]) {
    const inside = close.replace(/[`~]+$/, "[[hidden]]");
    const body = `# T\n\n${open}\n${inside}\n${close}\n\n## Connections\n\n- [[linked]]`;
    const files = {
      "notes/Named.md": body,
      "notes/linked.md": "",
      "notes/hidden.md": "",
      "maps/Map.md": `${open}\n${close}\n\n- [[Named]]`,
    };
    assert.deepEqual(
      facts(files),
      { linked: ["notes/linked.md"], navigationNotes: [{ path: "maps/Map.md", listsNote: true }] },
      open,
    );
    assert.deepEqual(
      parseNote("notes/x.md", body).headings.map((heading) => heading.text),
      ["T", "Connections"],
      open,
    );
  }
  // A fence left open ends with its quote or list item.
  for (const body of ["> ```\n> code\n\n[[linked]]", "- ```\n  code\n[[linked]]"]) {
    assert.deepEqual(facts({ "notes/Named.md": body, "notes/linked.md": "" }).linked, ["notes/linked.md"], body);
  }
});

test("backticks in other table cells, escaped or in a wrapped quote hide or show no link wrongly", () => {
  const linked = (body) => facts({ "notes/Named.md": body, "notes/linked.md": "" }).linked;
  for (const body of [
    "| зв`язок | [[linked]] | об`єкт |",
    "a | b | c\n---|---|---\nзв`язок | [[linked]] | об`єкт",
    "Зв\\`язок [[linked]] об\\`єкт",
  ]) {
    assert.deepEqual(linked(body), ["notes/linked.md"], body);
  }
  for (const body of ["> a `b\n> [[linked]] c` d", "| `[[linked]]` |"]) assert.deepEqual(linked(body), [], body);
  assert.deepEqual(linked("> a `b\n>\n> [[linked]] c` d"), ["notes/linked.md"]);
});

test("an encoded hash in a Markdown link is part of the file name", () => {
  const files = { "notes/Named.md": "[x](C%23%20tips.md#part)", "notes/C# tips.md": "", "notes/C.md": "" };
  assert.deepEqual(facts(files).linked, ["notes/C# tips.md"]);
});

test("aliases are read from a bracketed list over several lines", () => {
  for (const written of ["aliases: [One,\n  Two]", 'aliases:\n  [\n    "One", # first\n    "Two",\n  ]']) {
    const note = parseNote("notes/x.md", `---\n${written}\ntype: permanent\n---\n`);
    assert.deepEqual(note.aliases, ["One", "Two"], written);
  }
});

test("a skipped part is named by the heading above its first words", () => {
  const name = (body) => describePart({ heading: null, body }).heading;
  assert.equal(name("## Example\n\nhuge"), "Example");
  assert.equal(name("---\n\n## Example\n\nhuge"), "Example");
  assert.equal(name("intro\n\n## Example\n\nhuge"), null);
  const parts = splitPart({ title: "T", heading: null, body: "---\n\n## Example\n\nhuge one\n\nhuge two" });
  assert.deepEqual(
    parts.map((part) => part.heading),
    ["Example", "Example"],
  );
});

test("a comment over several paragraphs is never a part of its own", () => {
  assert.deepEqual(split("# T\n\nintro here\n\n%%\n\nsecret one\n\n%%\n\ntwo here"), [
    "# T\n\nintro here",
    "# T\n\n%%\n\nsecret one\n\n%%\n\ntwo here",
  ]);
  for (const text of ["# T\n\n- ", "# T\n\n1. \n- [ ] \n>"]) assert.equal(whole(text), null, JSON.stringify(text));
});

test("a fence on a list line is measured in columns, so tabs continue it", () => {
  for (const [open, close] of [
    ["- ```sh", "\t```"],
    ["1. ```", "\t```"],
    ["-\t```", "\t```"],
    ["\t- ```", "\t\t```"],
    ["- [ ] ```sh", "  ```"],
    ["- [x] ~~~", "\t~~~"],
  ]) {
    const code = close.replace(/[`~]+$/, "[[hidden]]");
    const body = `${open}\n${code}\n${close}\n\n## Connections\n\n- [[linked]]`;
    const files = { "notes/Named.md": body, "notes/linked.md": "", "notes/hidden.md": "" };
    assert.deepEqual(facts(files).linked, ["notes/linked.md"], JSON.stringify(open));
    assert.equal(cut(body, ["Connections"]), cut(`${open}\n${code}\n${close}`), JSON.stringify(open));
  }
});

test("a quoted fence shown inside a code block does not close it", () => {
  for (const inner of ["> ```\n> x\n> ```", ">> ```", "- > ```"]) {
    const body = `\`\`\`md\n${inner}\n[[hidden]]\n\`\`\`\n\n## Connections\n\n[[linked]]`;
    const files = { "notes/Named.md": body, "notes/linked.md": "", "notes/hidden.md": "" };
    assert.deepEqual(facts(files).linked, ["notes/linked.md"], inner);
    assert.deepEqual(parseNote("notes/x.md", body).headings, [{ level: 2, text: "Connections" }], inner);
  }
});

test("comment marks in inline code open no comment", () => {
  for (const [open, close] of [
    ["`<!--`", "`-->`"],
    ["`%%`", "`%%`"],
    ["> a `<!--`", "- `` --> ``"],
    ["| `%%` | b |", "| c | `%%` |"],
  ]) {
    const body = `# T\n\n${open}\n\n## Connections\n\n- [[x]] why\n\n## Next\n\n${close}`;
    assert.equal(cut(body, ["Connections"]), `# T\n\n${open}\n\n## Next\n\n${close}`, open);
  }
});

test("a skipped heading inside a comment is left out up to the end of the comment", () => {
  for (const [open, close] of [
    ["%%", "%%"],
    ["<!--", "-->"],
  ]) {
    const body = `# T\n\nThought.\n\n${open}\n## Connections\n- [[A]] - why\n${close}\n\nAfter.`;
    const kept = cut(body, ["Connections"]);
    assert.ok(!kept.includes("[[A]]") && !kept.includes("Connections"), kept);
    assert.ok(kept.includes("Thought.") && kept.includes("After."), kept);
  }
});

test("a backtick inside a comment hides no closing mark", () => {
  for (const [open, close] of [
    ["%%", "%%"],
    ["<!--", "-->"],
  ]) {
    const body = `# T\n\n${open} a \` tick ${close} Real thought with \`code\`.`;
    assert.equal(cut(body), body, open);
    assert.equal(whole(`# T\n\n${open} a \` tick ${close} and \`${close}`)?.body.includes("and"), true, open);
    assert.equal(whole(`# T\n\n${open} \` ${close}\n\n${open} \` ${close}`), null, open);
  }
});

test("the closing mark of a comment and what follows it survive a skipped heading inside", () => {
  for (const [open, close] of [
    ["%%", "%%"],
    ["<!--", "-->"],
  ]) {
    const body = [
      "# T",
      "Thought.",
      `${open}\n## Connections\n- [[A]] - why\n${close} After the mark.`,
      "## Kept\nKept text.",
      `${open} aside ${close}`,
      "Last.",
    ].join("\n\n");
    const note = whole(body, ["Connections"]);
    for (const words of [`${close} After the mark.`, "Kept text.", "Last."]) {
      assert.ok(note.body.includes(words), `${open}: ${words}: ${note.body}`);
    }
    assert.ok(!note.body.includes("[[A]]"), note.body);
    const parts = splitPart(note).map(partText).join("\n");
    assert.ok(parts.includes("After the mark.") && parts.includes("Kept text."), parts);
  }
});

test("a fence on an indented line of a list item ends with the item", () => {
  for (const body of [
    "- item\n\n  ```\n  code\n\n[[linked]]",
    "1. item\n   ```\n   code\n## Connections\n- [[linked]]",
    "- [ ] task\n\n  ~~~sh\n  code\n- next [[linked]]",
    "- a\n  - b\n\n    ```\n    code\n  [[linked]]",
    "- a\nlazy line\n\n  ```\n  code\n[[linked]]",
  ]) {
    assert.deepEqual(facts({ "notes/Named.md": body, "notes/linked.md": "" }).linked, ["notes/linked.md"], body);
  }
  // Inside the item, and outside any list, the block runs on.
  for (const body of ["- item\n\n  ```\n\n  [[linked]]", "- item\n\ntext\n\n  ```\ncode\n[[linked]]\n```"]) {
    assert.deepEqual(facts({ "notes/Named.md": body, "notes/linked.md": "" }).linked, [], body);
  }
});

test("a tab-indented fence shown inside a code block does not close it", () => {
  for (const info of ["", "js"]) {
    const body = `# T\n\n\`\`\`\n- step\n\n\t\`\`\`${info}\n\tcode\n\t\`\`\`\n\`\`\`\n\n## Connections\n\n- [[linked]]`;
    const files = { "notes/Named.md": body, "notes/linked.md": "", "maps/Map.md": `${body}\n- [[Named]]` };
    assert.deepEqual(
      facts(files),
      { linked: ["notes/linked.md"], navigationNotes: [{ path: "maps/Map.md", listsNote: true }] },
      info,
    );
    assert.deepEqual(
      parseNote("notes/x.md", body).headings.map((heading) => heading.text),
      ["T", "Connections"],
      info,
    );
  }
});

test("a tab-indented fence that outlived its list item opens no new block", () => {
  for (const open of ["- item\n\n\t```", "1. item\n\t~~~"]) {
    const mark = open.slice(open.indexOf("\t"));
    // Unindented code pasted into the block ends it with the item, so the closing mark is left alone.
    const body = `# T\n\n${open}\nconst a = 1;\n${mark}\n\n## Connections\n\n- [[linked]]`;
    const files = {
      "notes/Named.md": body,
      "notes/linked.md": "",
      "maps/Map.md": `${open}\ncode\n${mark}\n\n- [[Named]]`,
    };
    assert.deepEqual(
      facts(files),
      { linked: ["notes/linked.md"], navigationNotes: [{ path: "maps/Map.md", listsNote: true }] },
      open,
    );
    assert.deepEqual(
      parseNote("notes/x.md", body).headings.map((heading) => heading.text),
      ["T", "Connections"],
      open,
    );
  }
});

test("a backtick inside a comment hides no link after it", () => {
  const linked = (body) => facts({ "notes/Named.md": body, "notes/linked.md": "" }).linked;
  for (const [open, close] of [
    ["%%", "%%"],
    ["<!--", "-->"],
  ]) {
    for (const body of [`${open} a \` tick ${close} [[linked]] \`code\``, `${open} [[linked]] ${close}`]) {
      assert.deepEqual(linked(body), ["notes/linked.md"], body);
    }
    assert.deepEqual(linked(`${open} \`[[linked]]\` ${close}`), [], open);
  }
});

test("a comment that closes inside a skipped section keeps the rest of it out", () => {
  const body = "## Connections\n- a\n%%\n## Sources\nb\n%% tail\n\n## Kept\nk";
  assert.equal(whole(body, ["Connections", "Sources"]).body, "## Kept\nk");
});

test("a part's excerpt never ends in half a character", () => {
  const { excerpt } = describePart({ heading: null, body: `${"a".repeat(79)}😀 tail` });
  assert.equal(excerpt, "a".repeat(79));
});

test("a fence on a task line closes under the task's text", () => {
  const body = "- [ ] ```sh\n      code [[hidden]]\n      ```\n\n  [[linked]]";
  const files = { "notes/Named.md": body, "notes/linked.md": "", "notes/hidden.md": "" };
  assert.deepEqual(facts(files).linked, ["notes/linked.md"]);
});

test("a closing fence may be indented a little past its item's text, and any way inside a quote", () => {
  for (const body of [
    "- ```\n  code\n    ```\n\n  [[linked]]",
    "- ```\n  code\n     ```\n\n  [[linked]]",
    "> ```\n> code\n>      ```\n> [[linked]]",
  ]) {
    assert.deepEqual(facts({ "notes/Named.md": body, "notes/linked.md": "" }).linked, ["notes/linked.md"], body);
  }
});

test("a wikilink whose display text has a square bracket is still a link", () => {
  for (const body of ["[[linked|Kahneman [2011]]]", "[[linked|the [main] thought]]", "[[[linked]]]"]) {
    const files = { "notes/Named.md": body, "notes/linked.md": "", "maps/Map.md": body.replace("linked", "Named") };
    assert.deepEqual(
      facts(files),
      { linked: ["notes/linked.md"], navigationNotes: [{ path: "maps/Map.md", listsNote: true }] },
      body,
    );
  }
});

test("a fence indented past its item's text is closed no further in than that text allows", () => {
  const body = "- item\n\n    ```\n      ```\n    [[hidden]]\n    ```\n\n  [[linked]]";
  const files = { "notes/Named.md": body, "notes/linked.md": "", "notes/hidden.md": "" };
  assert.deepEqual(facts(files).linked, ["notes/linked.md"]);
});
