import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, cpSync, mkdirSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { put, root, runScript, snapshot, tmp } from "./helpers/vault.mjs";

const marker = (state = "ready") => JSON.stringify({ plugin: "second-brain", format: 1, state });

// A vault holding the given files; `notes` maps a path to its text.
function vault(notes = {}, state = "ready") {
  const dir = tmp();
  put(dir, "_system/vault.json", marker(state));
  for (const [path, text] of Object.entries(notes)) put(dir, path, text);
  return dir;
}

const health = (...args) => runScript("health.mjs", args);

function report(...args) {
  const run = health(...args);
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stderr, "");
  return JSON.parse(run.stdout);
}

function refused(args, code, status = 1) {
  const run = health(...args);
  assert.equal(run.status, status, run.stderr);
  assert.equal(run.stdout, "");
  assert.match(run.stderr, new RegExp(`^second-brain: ${code.replace(".", "\\.")}: [^\\n]+\\n$`));
}

// Takes away the permission to read for the length of `run`.
function locked(path, run) {
  chmodSync(path, 0o000);
  try {
    return run();
  } finally {
    chmodSync(path, 0o755);
  }
}

test("a wrong call exits 2", () => {
  const dir = vault();
  for (const args of [[], [dir, "--nope"], [dir, "--page"], [dir, "--page", "0"], [dir, "--page", "x"], [dir, "a"]]) {
    refused(args, "cli.usage", 2);
  }
});

test("a path that cannot be a vault is refused", () => {
  const dir = vault({ "notes/a.md": "" });
  refused(["relative"], "vault.bad_path");
  refused([join(dir, "notes/a.md")], "vault.bad_path");
  refused([join(root, "tests")], "vault.bad_path");
});

test("a folder that is not our vault is refused and left as it was", () => {
  const dir = tmp();
  put(dir, "note.md", "[[x]]");
  const before = snapshot(dir);
  refused([dir], "vault.not_vault");
  refused([join(dir, "absent")], "vault.not_vault");
  put(dir, "_system/vault.json", JSON.stringify({ plugin: "other" }));
  refused([dir], "vault.not_vault");
  rmSync(join(dir, "_system"), { recursive: true });
  assert.deepEqual(snapshot(dir), before);
});

test("an unknown marker is refused", () => {
  const dir = tmp();
  put(dir, "_system/vault.json", "{");
  refused([dir], "vault.bad_marker");
});

test("a linked system folder or marker is refused", () => {
  const other = vault();
  const linkedSystem = tmp();
  symlinkSync(join(other, "_system"), join(linkedSystem, "_system"));
  refused([linkedSystem], "vault.linked_folder");
  const linkedMarker = tmp();
  mkdirSync(join(linkedMarker, "_system"));
  symlinkSync(join(other, "_system/vault.json"), join(linkedMarker, "_system/vault.json"));
  refused([linkedMarker], "vault.linked_folder");
});

test("an unreadable vault folder is refused", () => {
  const dir = vault();
  locked(dir, () => refused([dir], "vault.unreadable"));
});

test("an unfinished vault is checked in full and nothing changes", () => {
  const dir = vault(
    { "notes/a.md": "", "maps/b.md": "", "sources/c.md": "", "root.md": "", "notes/.hidden.md": "", "x.png": "" },
    "unfinished",
  );
  put(dir, "_system/agreements.md", "");
  put(dir, ".obsidian/app.md", "");
  const before = snapshot(dir);
  const result = report(dir);
  assert.equal(result.vault, dir);
  assert.equal(result.complete, true);
  assert.deepEqual(result.counts.notes, { checked: 5, notChecked: 0 });
  assert.equal(result.counts.unchecked, 0);
  assert.deepEqual(result.unchecked, []);
  assert.deepEqual(snapshot(dir), before);
});

test("what cannot be read and what is a symbolic link is named, and the result is incomplete", () => {
  const outside = tmp();
  put(outside, "out.md", "[[x]]");
  const dir = vault({ "notes/a.md": "", "notes/locked.md": "", "maps/closed/inner.md": "" });
  symlinkSync(outside, join(dir, "sources"));
  symlinkSync(join(outside, "out.md"), join(dir, "notes/linked.md"));
  symlinkSync(join(outside, "gone"), join(dir, "notes/gone.png"));
  const before = snapshot(dir);
  const result = locked(join(dir, "notes/locked.md"), () => locked(join(dir, "maps/closed"), () => report(dir)));
  assert.equal(result.complete, false);
  assert.deepEqual(result.unchecked, [
    { path: "maps/closed", type: "folder", reason: "unreadable" },
    { path: "notes/gone.png", type: "file", reason: "symlink" },
    { path: "notes/linked.md", type: "file", reason: "symlink" },
    { path: "notes/locked.md", type: "file", reason: "unreadable" },
    { path: "sources", type: "folder", reason: "symlink" },
  ]);
  assert.equal(result.counts.unchecked, 5);
  assert.deepEqual(result.counts.notes, { checked: 1, notChecked: 2 });
  assert.deepEqual(snapshot(dir), before);
});

test("what is not read in the system folder or a hidden folder leaves the result complete", () => {
  const dir = vault({ "notes/a.md": "" });
  put(dir, "_system/locked.md", "");
  put(dir, ".hidden/inner.md", "");
  symlinkSync(tmp(), join(dir, "_system/linked"));
  symlinkSync(tmp(), join(dir, ".linked"));
  const result = locked(join(dir, "_system/locked.md"), () => locked(join(dir, ".hidden"), () => report(dir)));
  assert.equal(result.complete, true);
  assert.deepEqual(result.unchecked, []);
});

const link = (note, line, text) => ({ note, line, text });

test("broken links are grouped by missing target, with every link as written", () => {
  const result = report(
    vault({
      "notes/a.md": "intro\n[[Old name]]\n![[lost.png]] [out](../../secret.md)",
      "maps/b.md": "[[old NAME|an earlier idea]] [x](Old%20name.md)",
      "notes/New name.md": "---\naliases: [Old name]\n---\n",
    }),
  );
  assert.deepEqual(result.broken, [
    {
      kind: "outside",
      target: "../../secret.md",
      aliasHolders: [],
      links: [link("notes/a.md", 3, "[out](../../secret.md)")],
    },
    { kind: "file", target: "lost.png", aliasHolders: [], links: [link("notes/a.md", 3, "![[lost.png]]")] },
    {
      kind: "note",
      target: "old NAME",
      aliasHolders: ["notes/New name.md"],
      links: [
        link("maps/b.md", 1, "[[old NAME|an earlier idea]]"),
        link("maps/b.md", 1, "[x](Old%20name.md)"),
        link("notes/a.md", 2, "[[Old name]]"),
      ],
    },
  ]);
  assert.deepEqual(result.counts.broken, { note: 3, file: 1, place: 0, outside: 1 });
  assert.equal(result.counts.ambiguous, 0);
  assert.deepEqual(result.ambiguous, []);
});

test("a missing heading or block in an existing note is broken as a place", () => {
  const result = report(
    vault({
      "notes/a.md": "# Here ^here\n[[b#Gone]] [[B#gone]] [[b#^nope]] [[#Absent]] [[#Here]] [[#^here]]",
      "notes/b.md": "# There\n",
    }),
  );
  assert.deepEqual(
    result.broken.map((group) => [group.kind, group.target, group.links.map((found) => found.text)]),
    [
      ["place", "notes/a.md#Absent", ["[[#Absent]]"]],
      ["place", "notes/b.md#Gone", ["[[b#Gone]]", "[[B#gone]]"]],
      ["place", "notes/b.md#^nope", ["[[b#^nope]]"]],
    ],
  );
  assert.equal(result.counts.broken.place, 4);
});

test("a name that fits several files is ambiguous, not broken", () => {
  const result = report(
    vault({ "notes/a.md": "[[Plan]]\n[[Plan#Nothing]]", "notes/Plan.md": "", "sources/Plan.md": "" }),
  );
  const candidates = ["notes/Plan.md", "sources/Plan.md"];
  assert.deepEqual(result.ambiguous, [
    { ...link("notes/a.md", 1, "[[Plan]]"), candidates },
    { ...link("notes/a.md", 2, "[[Plan#Nothing]]"), candidates },
  ]);
  assert.equal(result.counts.ambiguous, 2);
  assert.deepEqual(result.broken, []);
});

test("valid links raise no finding, and places are checked only in notes that were read", () => {
  const dir = vault({
    "notes/a.md":
      "[[b|shown]] ![[pic.png|300]] [[doc.pdf#page=2]] [[agreements]] [[agreements#Rule]] [[linked#Any]] [[closed#x]]\n`[[no]]`",
    "notes/b.md": "",
    "notes/closed.md": "",
    "attachments/pic.png": "",
    "attachments/doc.pdf": "",
  });
  put(dir, "_system/agreements.md", "[[never read]]");
  symlinkSync(join(dir, "notes/b.md"), join(dir, "notes/linked.md"));
  const result = locked(join(dir, "notes/closed.md"), () => report(dir));
  assert.deepEqual(result.broken, []);
  assert.deepEqual(result.ambiguous, []);
});

test("an orphan is a note with no link to or from another existing note", () => {
  const result = report(
    vault({
      "notes/source.md": "[[target]]",
      "notes/target.md": "",
      "notes/alone.md": "[[alone]] [[#x]] [[missing]] [[Twin]] ![[pic.png]] [[agreements]] [[linked-to#nope]]",
      "notes/linked-to.md": "",
      "notes/Twin.md": "---\nstatus: draft\n---\n",
      "maps/Twin.md": "",
      "attachments/pic.png": "",
      "_system/agreements.md": "[[linked-to]]",
    }),
  );
  assert.deepEqual(result.orphans, [
    { note: "maps/Twin.md", draft: false },
    { note: "notes/Twin.md", draft: true },
    { note: "notes/alone.md", draft: false },
    { note: "notes/linked-to.md", draft: false },
  ]);
  assert.equal(result.counts.orphans, 4);
  assert.equal(result.healthy, false);
});

test("a link to a note that could not be read still connects the note that holds it", () => {
  const dir = vault({ "notes/a.md": "[[closed]]", "notes/closed.md": "" });
  const result = locked(join(dir, "notes/closed.md"), () => report(dir));
  assert.deepEqual(result.orphans, []);
  assert.equal(result.healthy, false);
});

test("a vault with nothing to report is healthy and says how many notes were checked", () => {
  const result = report(vault({ "notes/a.md": "[[b]]", "maps/b.md": "" }));
  assert.equal(result.healthy, true);
  assert.equal(result.complete, true);
  assert.equal(result.counts.notes.checked, 2);
  assert.equal(result.counts.orphans, 0);
  assert.deepEqual(result.orphans, []);
  assert.equal(report(vault()).healthy, true);
});

const pages = (dir) => {
  const first = report(dir);
  return [first, ...Array.from({ length: first.pages - 1 }, (_, i) => report(dir, "--page", String(i + 2)))];
};

// A vault whose report cannot fit on one page: one very large broken group, and many of everything else.
function large() {
  const notes = { "notes/many.md": "[[Gone]]\n".repeat(300), "notes/x/Twin.md": "", "notes/y/Twin.md": "" };
  for (let i = 0; i < 150; i++) {
    notes[`notes/lone ${String(i).padStart(3, "0")} Ї.md`] = `[[Missing ${i}]] [[Twin]]`;
  }
  return vault(notes);
}

const findings = (all) => ({
  broken: all.flatMap((page) => page.broken.flatMap(({ links, ...group }) => links.map((found) => ({ group, found })))),
  ambiguous: all.flatMap((page) => page.ambiguous),
  orphans: all.flatMap((page) => page.orphans),
});

test("a long report comes in pages that each fit and together hold every finding once", () => {
  const dir = large();
  const all = pages(dir);
  assert.ok(all.length > 3, `${all.length} pages`);
  for (const [i, page] of all.entries()) {
    assert.equal(page.page, i + 1);
    assert.equal(page.pages, all.length);
    assert.deepEqual(page.counts, all[0].counts);
    assert.equal(page.complete, true);
    assert.equal(page.healthy, false);
    const bytes = Buffer.byteLength(health(dir, "--page", String(i + 1)).stdout);
    assert.ok(bytes <= 8000, `page ${i + 1} has ${bytes} bytes`);
  }
  const { counts } = all[0];
  const { broken, ambiguous, orphans } = findings(all);
  assert.equal(broken.length, counts.broken.note);
  assert.equal(counts.broken.note, 450);
  assert.equal(ambiguous.length, 150);
  assert.equal(orphans.length, counts.orphans);
  for (const list of [broken, ambiguous, orphans]) {
    assert.equal(new Set(list.map((item) => JSON.stringify(item))).size, list.length);
  }
  assert.equal(broken.filter((item) => item.group.target === "Gone").length, 300);
  assert.ok(all.filter((page) => page.broken.some((group) => group.target === "Gone")).length > 1);
});

test("an unchanged vault gives the same pages", () => {
  const dir = large();
  assert.equal(health(dir, "--page", "2").stdout, health(dir, "--page", "2").stdout);
});

test("unchecked entries are paged too", () => {
  const dir = vault();
  mkdirSync(join(dir, "notes"));
  for (let i = 0; i < 200; i++) symlinkSync(join(dir, "nowhere"), join(dir, `notes/broken link ${i}.md`));
  const all = pages(dir);
  assert.ok(all.length > 1);
  assert.equal(all.flatMap((page) => page.unchecked).length, 200);
});

test("a short report is one page, and a page past the last is empty", () => {
  const dir = vault({ "notes/a.md": "[[gone]]" });
  assert.equal(report(dir).pages, 1);
  assert.equal(report(vault()).pages, 1);
  const past = report(dir, "--page", "3");
  assert.equal(past.page, 3);
  assert.equal(past.pages, 1);
  assert.equal(past.counts.broken.note, 1);
  assert.deepEqual([past.unchecked, past.broken, past.ambiguous, past.orphans], [[], [], [], []]);
});

// A copy of a committed fixture vault, so that tests can add what Git cannot hold.
function fixture(name) {
  const dir = tmp();
  cpSync(join(root, "tests/fixtures/vault-health", name), dir, { recursive: true });
  return dir;
}

test("the vault of valid writing raises no finding", () => {
  const dir = fixture("valid");
  const composed = "Йод".normalize("NFC");
  put(dir, `notes/${composed}.md`, "[[Start]]");
  put(dir, "notes/Forms.md", `[[${composed.normalize("NFD")}]]`);
  const before = snapshot(dir);
  const result = report(dir);
  assert.deepEqual(findings([result]), { broken: [], ambiguous: [], orphans: [] });
  assert.equal(result.healthy, true);
  assert.deepEqual(result.counts.notes, { checked: 6, notChecked: 0 });
  assert.deepEqual(snapshot(dir), before);
});

test("every seeded problem is found and every note is accounted for", () => {
  const dir = fixture("seeded");
  put(dir, "notes/Locked.md", "");
  symlinkSync(tmp(), join(dir, "notes/linked folder"));
  const before = snapshot(dir);
  const result = locked(join(dir, "notes/Locked.md"), () => report(dir));
  assert.equal(result.pages, 1);
  assert.equal(result.complete, false);
  assert.equal(result.healthy, false);
  assert.deepEqual(result.unchecked, [
    { path: "notes/Locked.md", type: "file", reason: "unreadable" },
    { path: "notes/linked folder", type: "folder", reason: "symlink" },
  ]);
  assert.deepEqual(result.counts.notes, { checked: 7, notChecked: 1 });
  assert.deepEqual(
    result.broken.map((group) => [
      group.kind,
      group.target,
      group.aliasHolders,
      group.links.map((found) => found.text),
    ]),
    [
      ["outside", "../../outside.md", [], ["[out](../../outside.md)"]],
      ["note", "Missing note", [], ["[[Missing note]]", "[[missing NOTE|again]]"]],
      ["note", "Nowhere", [], ["[[Nowhere]]"]],
      ["note", "Old name", ["notes/Renamed.md"], ["[[Old name]]"]],
      ["file", "missing.png", [], ["![[missing.png]]"]],
      ["place", "notes/Target.md#No such heading", [], ["[[Target#No such heading]]"]],
      ["place", "notes/Target.md#^nothing", [], ["[[Target#^nothing]]"]],
    ],
  );
  const candidates = ["notes/Plan.md", "sources/Plan.md"];
  assert.deepEqual(result.ambiguous, [
    { ...link("maps/Lonely draft.md", 5, "[[Plan]]"), candidates },
    { ...link("notes/Links.md", 5, "[[Plan]]"), candidates },
  ]);
  assert.deepEqual(result.orphans, [
    { note: "maps/Lonely draft.md", draft: true },
    { note: "notes/Lone.md", draft: false },
  ]);
  assert.deepEqual(snapshot(dir), before);
});

test("a vault of 1,000 notes is checked within 5 seconds", () => {
  const notes = {};
  for (let i = 0; i < 1000; i++) {
    const text = `[[Note ${(i + 1) % 1000}]] [[Note ${(i + 7) % 1000}#Heading]] [[gone ${i % 50}]]`;
    notes[`notes/Note ${i}.md`] =
      `---\nid: ${i}\n---\n\n# Heading\n\n${"A sentence of text. ".repeat(100)}\n\n${text}\n`;
  }
  const dir = vault(notes);
  const started = performance.now();
  const result = report(dir);
  const seconds = (performance.now() - started) / 1000;
  assert.equal(result.counts.notes.checked, 1000);
  assert.equal(result.counts.broken.note, 1000);
  assert.ok(seconds <= 5, `${seconds.toFixed(2)} s`);
});

test("an unreadable system folder or parent folder is refused with its code", () => {
  const dir = vault();
  locked(join(dir, "_system"), () => refused([dir], "vault.bad_marker"));
  const parent = tmp();
  put(parent, "v/_system/vault.json", marker());
  locked(parent, () => refused([join(parent, "v")], "vault.unreadable"));
});

test("a named pipe with a note's name is not read", () => {
  const dir = vault({ "notes/a.md": "" });
  execFileSync("mkfifo", [join(dir, "notes/pipe.md")]);
  const run = spawnSync(process.execPath, [join(root, "scripts/health.mjs"), dir], {
    encoding: "utf8",
    timeout: 10_000,
  });
  assert.equal(run.status, 0, run.stderr || "did not end");
  const result = JSON.parse(run.stdout);
  assert.equal(result.complete, false);
  assert.deepEqual(result.unchecked, [{ path: "notes/pipe.md", type: "file", reason: "unreadable" }]);
});
