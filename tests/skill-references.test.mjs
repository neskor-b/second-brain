import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const references = join(dirname(fileURLToPath(import.meta.url)), "..", "skills", "vault-setup", "references");
const read = (name) => readFileSync(join(references, name), "utf8");

// One numbered item per rule, so a later comparison can name each missing rule on its own.
const rules = () =>
  read("agreements.md")
    .split("\n")
    .filter((line) => /^\d+\. /.test(line));

test("starting agreements state every rule", () => {
  const expected = [
    /explains? a thought .*first.*default/i,
    /every write .*approved.*short proposal/i,
    /direct authoring .*only after 10 accepted notes .*own explanations/i,
    /every note .*at least .*`id`.*`type`.*`status`/i,
  ];
  assert.equal(rules().length, expected.length);
  for (const pattern of expected) {
    assert.equal(rules().filter((rule) => pattern.test(rule)).length, 1, `one rule matches ${pattern}`);
  }
});

test("a new style profile has a zero count, empty sections and no questionnaire", () => {
  const profile = read("style-profile.md");
  assert.match(profile, /^---\naccepted_notes: 0\n---\n/);
  assert.ok(!profile.includes("?"), "no questions");
  const sections = profile.split(/^## .+$/m).slice(1);
  assert.ok(sections.length > 0, "has sections");
  for (const body of sections) assert.equal(body.trim(), "", "section is empty");
});
