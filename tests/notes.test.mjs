import assert from "node:assert/strict";
import { chmodSync, mkdirSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { matchName, parseNote, readVault } from "../scripts/lib/notes.mjs";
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
