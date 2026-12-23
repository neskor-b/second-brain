import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const readJson = (rel) => JSON.parse(readFileSync(join(root, rel), "utf8"));

const frontmatter = (text) => {
  const match = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) return null;
  const fields = {};
  for (const line of match[1].split("\n")) {
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (kv) fields[kv[1]] = kv[2].trim();
  }
  return fields;
};

test("Claude Code plugin manifest parses and names the plugin", () => {
  const manifest = readJson(".claude-plugin/plugin.json");
  assert.equal(manifest.name, "second-brain");
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
});

test("Claude Code marketplace lists the plugin from the repo root", () => {
  const marketplace = readJson(".claude-plugin/marketplace.json");
  const entry = marketplace.plugins.find((p) => p.name === "second-brain");
  assert.ok(entry, "marketplace lists second-brain");
  assert.equal(entry.source, "./");
});

test("Claude Code dependencies from other marketplaces are allowlisted", () => {
  const { dependencies } = readJson(".claude-plugin/plugin.json");
  const marketplace = readJson(".claude-plugin/marketplace.json");
  assert.deepEqual(dependencies, [{ name: "obsidian", marketplace: "obsidian-skills" }]);
  assert.ok(marketplace.allowCrossMarketplaceDependenciesOn.includes("obsidian-skills"));
});

test("Codex plugin manifest parses, names the plugin and points at the shared skills tree", () => {
  const manifest = readJson(".codex-plugin/plugin.json");
  const claude = readJson(".claude-plugin/plugin.json");
  assert.equal(manifest.name, "second-brain");
  assert.equal(manifest.version, claude.version, "Codex and Claude Code versions match");
  assert.equal(manifest.skills, "./skills/");
});

test("Codex marketplace lists the plugin from the repo root", () => {
  const marketplace = readJson(".agents/plugins/marketplace.json");
  const entry = marketplace.plugins.find((p) => p.name === "second-brain");
  assert.ok(entry, "marketplace lists second-brain");
  assert.deepEqual(entry.source, { source: "local", path: "./" });
});

test("every skill has name and description frontmatter", () => {
  const skillsDir = join(root, "skills");
  const skills = readdirSync(skillsDir, { withFileTypes: true }).filter((d) => d.isDirectory());
  assert.ok(skills.length > 0, "at least one skill exists");
  for (const dir of skills) {
    const path = join(skillsDir, dir.name, "SKILL.md");
    assert.ok(existsSync(path), `${dir.name}/SKILL.md exists`);
    const fields = frontmatter(readFileSync(path, "utf8"));
    assert.ok(fields, `${dir.name}/SKILL.md has frontmatter`);
    assert.equal(fields.name, dir.name, `${dir.name}: name matches folder`);
    assert.ok(fields.description, `${dir.name}: description is set`);
  }
});
