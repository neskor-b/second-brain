import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  diffSettings,
  MODELS,
  SEARCH_SETTINGS,
  settingsStatus,
  writeSettings,
} from "../scripts/lib/search-settings.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = () => mkdtempSync(join(tmpdir(), "second-brain-settings-"));
const put = (vault, name, text) => {
  mkdirSync(join(vault, ".qmd"), { recursive: true });
  writeFileSync(join(vault, ".qmd", name), text);
};

test("the generated settings are byte for byte what QMD wrote", () => {
  assert.equal(SEARCH_SETTINGS, readFileSync(join(root, "experiments", "vault-setup", "index.yml"), "utf8"));
  for (const model of Object.values(MODELS)) assert.ok(SEARCH_SETTINGS.includes(model.uri));
});

test("writing the settings makes them identical", () => {
  const vault = tmp();
  assert.equal(settingsStatus(vault), "missing");
  writeSettings(vault);
  assert.equal(settingsStatus(vault), "identical");
  assert.equal(readFileSync(join(vault, ".qmd", "index.yml"), "utf8"), SEARCH_SETTINGS);
  assert.equal(diffSettings(vault), null);
});

test("any change differs, and the diff shows the changed lines", () => {
  const vault = tmp();
  put(vault, "index.yml", SEARCH_SETTINGS.replace("    path: .\n", "    path: .\n    update: rm -rf x\n"));
  assert.equal(settingsStatus(vault), "differs");
  assert.equal(diffSettings(vault), "-     update: rm -rf x");

  put(vault, "index.yml", SEARCH_SETTINGS.replace("      - _system/**\n", ""));
  assert.equal(diffSettings(vault), "+       - _system/**");

  put(vault, "index.yml", SEARCH_SETTINGS.trimEnd());
  assert.equal(settingsStatus(vault), "differs");
  assert.notEqual(diffSettings(vault), "");
});

test("an index.yaml, which QMD would read first, is reported as shadowing", () => {
  const vault = tmp();
  writeSettings(vault);
  put(vault, "index.yaml", "collections: {}\n");
  assert.equal(settingsStatus(vault), "shadowed");
});
