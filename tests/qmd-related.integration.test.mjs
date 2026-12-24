// Candidates for a named note with the real qmd and models on a linked, invented vault
// (link-command spec AC-05 and AC-09).
import assert from "node:assert/strict";
import { cpSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { writeSettings } from "../scripts/lib/search-settings.mjs";
import { writeMarker } from "../scripts/lib/vault-state.mjs";
import { isolatedHome, skipWithoutQmd as skip } from "./helpers/qmd.mjs";
import { put, root, runScript, snapshot, tmp } from "./helpers/vault.mjs";

const FIXTURE = join(root, "tests", "fixtures", "link-command");
const NAMED = "notes/Повторення з перервами.md";
const HEADINGS = ["Зв’язки", "Джерела"];

// A vault set up as the plugin does it, so the search under test runs on a proven index.
const vaultWith = (fill) => {
  const vault = tmp();
  const home = isolatedHome();
  writeMarker(vault, "unfinished");
  writeSettings(vault);
  put(vault, "_system/agreements.md");
  put(vault, "_system/style-profile.md");
  mkdirSync(join(vault, "notes"));
  fill(vault);
  const run = (script, command, input) => {
    const result = runScript(script, [command, vault], {
      input,
      env: { ...process.env, HOME: home },
      timeout: 600_000,
    });
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };
  run("qmd.mjs", "trial");
  return {
    vault,
    facts: (name) => run("notes.mjs", "facts", name),
    related: (path, skipHeadings = []) => run("qmd.mjs", "related", JSON.stringify({ path, skipHeadings })),
  };
};

const fixtureVault = () => vaultWith((vault) => cpSync(FIXTURE, vault, { recursive: true }));

const owned = (vault) =>
  Object.fromEntries(Object.entries(snapshot(vault)).filter(([path]) => !path.startsWith(".qmd/")));

test("linked notes in every form take no candidate's place, and no note changes", { skip }, (t) => {
  const { vault, facts, related } = fixtureVault();
  const before = owned(vault);
  const { linked, navigationNotes } = facts("повторення з перервами");
  assert.deepEqual(linked, [
    "notes/Ефект тестування.md",
    "notes/Зубріння перед іспитом.md",
    "notes/Картки.md",
    "notes/Приклад розкладу повторень.md",
    "sources/Крива забування.md",
  ]);
  assert.deepEqual(navigationNotes, [{ path: "maps/Навчання.md", listsNote: false }]);

  const found = related(NAMED, HEADINGS);
  const paths = found.candidates.map((candidate) => candidate.path);
  t.diagnostic(`candidates: ${paths.join(", ")}`);
  assert.equal(paths.length, 5);
  for (const excluded of [NAMED, ...linked, "maps/Навчання.md"]) assert.ok(!paths.includes(excluded), excluded);
  assert.deepEqual([found.searchedParts, found.skippedParts, found.shortfall], [1, [], null]);
  assert.deepEqual(owned(vault), before);
});

const THOUGHT = "Повторення з перервами закріплює пам’ять краще, ніж зубріння за один раз.";

test("a shortfall is reported when linked notes fill the search's reach", { skip }, (t) => {
  const near = Array.from({ length: 45 }, (_, i) => `Повторення ${i + 1}`);
  const far = ["Квашена капуста", "Ланцюг велосипеда", "Полив кактусів", "Припливи", "Шини взимку", "Заточування ножа"];
  const { related } = vaultWith((vault) => {
    put(vault, "notes/Named.md", `# Named\n\n${THOUGHT}\n\n${near.map((name) => `[[${name}]]`).join(" ")}\n`);
    for (const name of near) put(vault, `notes/${name}.md`, `# Named\n\n${THOUGHT}\n\n${name}.\n`);
    for (const name of far) cpSync(join(FIXTURE, "notes", `${name}.md`), join(vault, "notes", `${name}.md`));
  });
  const found = related("notes/Named.md");
  t.diagnostic(JSON.stringify(found.shortfall));
  assert.ok(found.candidates.length < 5, "linked notes fill the reach");
  assert.deepEqual(found.shortfall, { fewestEligible: found.candidates.length, eligibleNotes: far.length });
});

// Paragraphs of different words, so that a long note is long in tokens too.
const paragraph = (seed, sentences) =>
  Array.from(
    { length: sentences },
    (_, i) => `Спостереження ${seed}.${i}: повторення з перервами змінює те, як людина пригадує вивчене.`,
  ).join(" ");

test("a note too long to search whole is searched in parts, and what cannot be split is named", { skip }, (t) => {
  const sections = [1, 2, 3].map((n) => `## Розділ ${n}\n\n${paragraph(n, 25)}\n\n${paragraph(n + 10, 25)}`);
  const { related } = vaultWith((vault) => {
    cpSync(FIXTURE, vault, { recursive: true });
    put(vault, "notes/Long.md", `# Long\n\n${sections.join("\n\n")}\n\n## Суцільний\n\n${paragraph(99, 400)}\n`);
  });
  const found = related("notes/Long.md");
  t.diagnostic(`searched ${found.searchedParts}, skipped ${found.skippedParts.length}`);
  assert.ok(found.searchedParts >= 2, "searched in parts");
  assert.deepEqual(
    found.skippedParts.map((part) => part.heading),
    ["Суцільний"],
  );
  assert.ok(found.candidates.length >= 5);
  assert.equal(new Set(found.candidates.map((candidate) => candidate.path)).size, found.candidates.length);
});

const SHAPES = {
  "blank lines": (first, later) => `${first}\n\n${later}`,
  "a single line break": (first, later) => `${first}\n${later}`,
  "headings without blank lines": (first, later) => `## Перше\n${first}\n## Друге\n${later}`,
  "list items": (first, later) => `- ${first}\n- ${later}`,
};

for (const [shape, joined] of Object.entries(SHAPES))
  test(`a later subject after ${shape} still reaches the candidates`, { skip }, (t) => {
    const first = paragraph(1, 8);
    const later =
      "Окремо: сіль витягує сік із капусти, починається молочнокисле бродіння, і квашена капуста стає кислою.";
    const { related } = vaultWith((vault) => {
      cpSync(FIXTURE, vault, { recursive: true });
      // Close matches of the opening, enough to take all five places.
      const close = [
        "Перерва між повтореннями змушує пригадувати, і тому пам’ять міцнішає.",
        "Повторювати вивчене варто тоді, коли воно вже починає забуватися.",
        "Розклад повторень із дедалі довшими проміжками береже час.",
        "Пригадування після паузи навчає краще, ніж перечитування поспіль.",
      ];
      for (const [i, text] of close.entries()) put(vault, `notes/Пауза ${i + 1}.md`, `# Пауза ${i + 1}\n\n${text}\n`);
      put(vault, "notes/Two.md", `# Повторення\n\n${joined(first, later)}\n`);
    });
    const paths = related("notes/Two.md").candidates.map((candidate) => candidate.path);
    t.diagnostic(`candidates: ${paths.join(", ")}`);
    assert.ok(paths.includes("notes/Квашена капуста.md"));
  });
