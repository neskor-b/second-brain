// Retrieval against the real qmd and models on a fixed, invented test set (spec AC-01 to AC-03).
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { writeSettings } from "../scripts/lib/search-settings.mjs";
import { writeMarker } from "../scripts/lib/vault-state.mjs";
import { isolatedHome, skipWithoutQmd as skip } from "./helpers/qmd.mjs";
import { put, root, runScript, tmp } from "./helpers/vault.mjs";

const FIXTURE = join(root, "tests", "fixtures", "semantic-search");
const queries = readFileSync(join(FIXTURE, "queries.tsv"), "utf8")
  .trim()
  .split("\n")
  .slice(1)
  .map((line) => {
    const [set, expected, query] = line.split("\t");
    return { set, expected: `notes/${expected}.md`, query };
  });

// A vault set up as the plugin does it, so the search under test runs on a proven index.
const fixtureVault = () => {
  const vault = tmp();
  const home = isolatedHome();
  writeMarker(vault, "unfinished");
  writeSettings(vault);
  put(vault, "_system/agreements.md");
  put(vault, "_system/style-profile.md");
  mkdirSync(join(vault, "notes"));
  for (const name of readdirSync(join(FIXTURE, "notes"))) {
    copyFileSync(join(FIXTURE, "notes", name), join(vault, "notes", name));
  }
  const run = (command, input) => {
    const result = runScript("qmd.mjs", [command, vault], {
      input,
      env: { ...process.env, HOME: home },
      timeout: 600_000,
    });
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };
  run("trial");
  return { vault, search: (query) => run("search", query).results };
};

test("the real search finds the stating note and follows the Owner's edits", { skip }, async (t) => {
  const { vault, search } = fixtureVault();

  // AC-01 counts the five results the skill reads; AC-02 the first three.
  for (const [set, criterion, first] of [
    ["reworded", "AC-01", 5],
    ["mixed", "AC-02", 3],
  ]) {
    await t.test(`${criterion}: ${set} queries`, (sub) => {
      const asked = queries.filter((query) => query.set === set);
      const misses = asked.filter(
        ({ expected, query }) =>
          !search(query)
            .slice(0, first)
            .some((result) => result.path === expected),
      );
      sub.diagnostic(`${set}: ${asked.length - misses.length} of ${asked.length} in the first ${first}`);
      for (const miss of misses) sub.diagnostic(`missed ${miss.expected} for "${miss.query}"`);
      assert.ok(misses.length <= asked.length * 0.2, `${misses.length} of ${asked.length} missed`);
    });
  }

  // What is returned for a note and under which name, not where it ranks: that is AC-01's concern.
  await t.test("AC-03: added, changed, renamed and removed notes", () => {
    const find = (query, path) => search(query).find((result) => result.path === path);
    const added = "notes/Квашення капусти.md";
    put(vault, added, "# Квашення капусти\n\nСіль витягує сік із капусти, і починається молочнокисле бродіння.\n");
    assert.match(find("чому квашена капуста стає кислою", added)?.snippet ?? "", /бродіння/);

    put(vault, added, "# Ланцюг велосипеда\n\nВелосипедний ланцюг треба чистити й змащувати, інакше він іржавіє.\n");
    const changed = "як доглядати за ланцюгом велосипеда";
    const now = find(changed, added);
    assert.match(now?.snippet ?? "", /змащувати/);
    assert.doesNotMatch(now.snippet, /бродіння/);

    const renamed = "notes/Догляд за ланцюгом.md";
    renameSync(join(vault, added), join(vault, renamed));
    assert.ok(find(changed, renamed), "found under its new name");
    assert.ok(!find(changed, added), "the old name is gone");

    rmSync(join(vault, renamed));
    assert.ok(!find(changed, renamed), "a removed note is not named");
  });
});
