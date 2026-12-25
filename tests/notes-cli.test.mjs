import assert from "node:assert/strict";
import { chmodSync, mkdirSync, renameSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { writeMarker } from "../scripts/lib/vault-state.mjs";
import { put, runScript, snapshot, tmp } from "./helpers/vault.mjs";

const vaultOf = (files, state = "ready") => {
  const vault = tmp();
  writeMarker(vault, state);
  for (const [path, text] of Object.entries(files)) put(vault, path, text);
  return vault;
};

const run = (command, vault, input) => runScript("notes.mjs", [command, vault], { input });

const output = ({ status, stdout, stderr }) => {
  assert.equal(stderr, "");
  assert.equal(status, 0);
  return JSON.parse(stdout);
};

const refused = ({ status, stdout, stderr }, code, exit) => {
  assert.equal(stdout, "");
  assert.match(stderr, new RegExp(`^second-brain: ${code.replace(".", "\\.")}: [^\\n]+\\n$`));
  assert.equal(status, exit);
};

const facts = (vault, name) => output(run("facts", vault, `${name}\n`));

test("facts describes one note: headings, linked notes and navigation notes", () => {
  const vault = vaultOf({
    "notes/Example thought.md": "# Example thought\n\nText.\n\n## Connections\n\n- [[Linked thought]]\n",
    "notes/Linked thought.md": "",
    "maps/Example map.md": "# Map",
  });
  const before = snapshot(vault);
  assert.deepEqual(facts(vault, "example THOUGHT"), {
    match: "one",
    note: {
      path: "notes/Example thought.md",
      title: "Example thought",
      headings: [
        { level: 1, text: "Example thought" },
        { level: 2, text: "Connections" },
      ],
    },
    linked: ["notes/Linked thought.md"],
    navigationNotes: [{ path: "maps/Example map.md", listsNote: false }],
    unread: [],
  });
  assert.deepEqual(snapshot(vault), before);
});

test("no match, several matches and a navigation note are results", () => {
  const vault = vaultOf({ "notes/Twin.md": "", "sources/Twin.md": "", "maps/Map.md": "" });
  const before = snapshot(vault);
  assert.deepEqual(facts(vault, "Missing"), { match: "none", unread: [] });
  assert.deepEqual(facts(vault, "twin"), {
    match: "many",
    matches: ["notes/Twin.md", "sources/Twin.md"],
    unread: [],
  });
  assert.deepEqual(facts(vault, "Map"), { match: "navigation", matches: ["maps/Map.md"], unread: [] });
  assert.deepEqual(snapshot(vault), before);
});

test("what cannot be read is listed, unless it is the named note", (t) => {
  const vault = vaultOf({ "notes/Named.md": "", "notes/Locked.md": "" });
  chmodSync(join(vault, "notes", "Locked.md"), 0o000);
  t.after(() => chmodSync(join(vault, "notes", "Locked.md"), 0o644));
  assert.deepEqual(facts(vault, "Named").unread, ["notes/Locked.md"]);
  refused(run("facts", vault, "Locked\n"), "notes.unreadable", 1);
});

test("facts needs only the marker: any state, other settings and linked folders", () => {
  const outside = vaultOf({ "Secret.md": "[[Named]]" });
  const vault = vaultOf({ "notes/Named.md": "" }, "unfinished");
  put(vault, ".qmd/index.yml", "collections: {}\n");
  symlinkSync(outside, join(vault, "sources"));
  const result = facts(vault, "Named");
  assert.equal(result.match, "one");
  assert.deepEqual(result.linked, []);
});

test("a folder without a usable marker is refused", () => {
  const plain = tmp();
  put(plain, "notes/Named.md");
  refused(run("facts", plain, "Named\n"), "vault.not_vault", 1);
  put(plain, "_system/vault.json", "not json");
  refused(run("facts", plain, "Named\n"), "vault.not_vault", 1);
  refused(run("facts", join(plain, "absent"), "Named\n"), "vault.not_vault", 1);
  mkdirSync(join(plain, "file"));
  refused(run("facts", "relative/path", "Named\n"), "vault.bad_path", 1);
});

test("facts takes exactly one non-blank line and one vault", () => {
  const vault = vaultOf({ "notes/Named.md": "" });
  for (const input of ["", "  \n", "Named\nOther\n"]) refused(run("facts", vault, input), "notes.bad_input", 2);
  refused(runScript("notes.mjs", ["facts"]), "cli.usage", 2);
  refused(runScript("notes.mjs", ["erase", vault]), "cli.usage", 2);
});

const call = (command, vault, value) => run(command, vault, JSON.stringify(value));
const fingerprints = (vault, ...paths) => output(call("fingerprint", vault, { paths })).files;
const changed = (vault, files) => output(call("changed", vault, { files })).changed;

test("fingerprint digests each file's bytes in order, null without that exact path", () => {
  const vault = vaultOf({ "notes/Example.md": "abc", "maps/Map.md": "" });
  const before = snapshot(vault);
  assert.deepEqual(fingerprints(vault, "notes/Example.md", "notes/example.md", "notes/Gone.md", "maps/Map.md"), [
    {
      path: "notes/Example.md",
      fingerprint: "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    },
    { path: "notes/example.md", fingerprint: null },
    { path: "notes/Gone.md", fingerprint: null },
    { path: "maps/Map.md", fingerprint: "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" },
  ]);
  assert.deepEqual(snapshot(vault), before);
});

test("changed reports modified, renamed and missing files, and nothing else", () => {
  const vault = vaultOf({
    "notes/Same.md": "same",
    "notes/Edited.md": "before",
    "notes/Moved.md": "moved text",
    "notes/Case.md": "case text",
    "notes/Deleted.md": "deleted text",
    "notes/Copied.md": "copied text",
  });
  const paths = ["Same", "Edited", "Moved", "Case", "Deleted", "Copied"].map((name) => `notes/${name}.md`);
  const taken = fingerprints(vault, ...paths);
  assert.deepEqual(changed(vault, taken), []);

  put(vault, "notes/Edited.md", "after");
  renameSync(join(vault, "notes/Moved.md"), join(vault, "sources.md"));
  renameSync(join(vault, "notes/Case.md"), join(vault, "notes/case.md"));
  rmSync(join(vault, "notes/Deleted.md"));
  rmSync(join(vault, "notes/Copied.md"));
  put(vault, "notes/Copy 1.md", "copied text");
  put(vault, "notes/Copy 2.md", "copied text");

  const before = snapshot(vault);
  assert.deepEqual(changed(vault, taken), [
    { path: "notes/Edited.md", change: "modified" },
    { path: "notes/Moved.md", change: "renamed", renamedTo: "sources.md" },
    { path: "notes/Case.md", change: "renamed", renamedTo: "notes/case.md" },
    { path: "notes/Deleted.md", change: "missing" },
    { path: "notes/Copied.md", change: "missing" },
  ]);
  assert.deepEqual(snapshot(vault), before);
});

test("a path that is absolute, leaves the vault or goes through a link is refused", () => {
  const outside = vaultOf({ "Secret.md": "secret" });
  const vault = vaultOf({ "notes/One.md": "" });
  symlinkSync(outside, join(vault, "sources"));
  symlinkSync(join(outside, "Secret.md"), join(vault, "notes", "Alias.md"));
  const fingerprint = `sha256:${"0".repeat(64)}`;
  for (const path of [
    join(outside, "Secret.md"),
    "../x.md",
    "notes/../../x.md",
    "sources/Secret.md",
    "notes/Alias.md",
    "",
  ]) {
    refused(call("fingerprint", vault, { paths: [path] }), "notes.bad_input", 2);
    refused(call("changed", vault, { files: [{ path, fingerprint }] }), "notes.bad_input", 2);
  }
});

test("fingerprint and changed refuse other input, other folders and unreadable files", (t) => {
  const vault = vaultOf({ "notes/Locked.md": "" });
  for (const input of ["", "not json", "[]", "{}", '{"paths":"a.md"}', '{"paths":[1]}']) {
    refused(run("fingerprint", vault, input), "notes.bad_input", 2);
  }
  for (const input of ["{}", '{"files":[{"path":"a.md"}]}', '{"files":[{"path":"a.md","fingerprint":null}]}']) {
    refused(run("changed", vault, input), "notes.bad_input", 2);
  }
  refused(call("fingerprint", tmp(), { paths: [] }), "vault.not_vault", 1);
  chmodSync(join(vault, "notes", "Locked.md"), 0o000);
  t.after(() => chmodSync(join(vault, "notes", "Locked.md"), 0o644));
  refused(call("fingerprint", vault, { paths: ["notes/Locked.md"] }), "notes.unreadable", 1);
});

test("a name stored decomposed has the fingerprint of its composed path, case kept", () => {
  const vault = vaultOf({ [`notes/${"Мій їжак".normalize("NFD")}.md`]: "abc" });
  const path = `notes/${"Мій їжак".normalize("NFC")}.md`;
  const [exact, lower] = fingerprints(vault, path, path.toLowerCase());
  assert.match(exact.fingerprint, /^sha256:/);
  assert.equal(exact.path, path);
  assert.equal(lower.fingerprint, null);
  assert.deepEqual(output(call("changed", vault, { files: [exact] })), { changed: [] });
});

test("a note renamed and edited is found by its id", () => {
  const note = (id, text) => `---\nid: ${id}\n---\n${text}`;
  const vault = vaultOf({
    "notes/A.md": note("one", "before"),
    "notes/Twin.md": note("two", "same"),
    "notes/Gone.md": note("three", "gone"),
  });
  const taken = fingerprints(vault, "notes/A.md", "notes/Twin.md", "notes/Gone.md");
  assert.deepEqual(
    taken.map((file) => file.id),
    ["one", "two", "three"],
  );
  rmSync(join(vault, "notes/A.md"));
  put(vault, "notes/B.md", note("one", "after"));
  rmSync(join(vault, "notes/Gone.md"));
  rmSync(join(vault, "notes/Twin.md"));
  put(vault, "notes/Twin 2.md", note("two", "same"));
  put(vault, "notes/Copy.md", note("other", "same"));
  assert.deepEqual(changed(vault, taken), [
    { path: "notes/A.md", change: "renamed", renamedTo: "notes/B.md", modified: true },
    { path: "notes/Twin.md", change: "renamed", renamedTo: "notes/Twin 2.md" },
    { path: "notes/Gone.md", change: "missing" },
  ]);
});
