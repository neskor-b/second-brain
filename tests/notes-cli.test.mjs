import assert from "node:assert/strict";
import { chmodSync, mkdirSync, symlinkSync } from "node:fs";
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
