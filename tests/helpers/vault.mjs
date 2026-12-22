import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

export const tmp = () => realpathSync(mkdtempSync(join(tmpdir(), "second-brain-test-")));

export const put = (dir, path, text = "") => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text);
};

// Every folder and file with its content, for before-and-after comparisons.
export const snapshot = (dir) =>
  Object.fromEntries(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .map((entry) => {
        const path = join(entry.parentPath, entry.name);
        const name = relative(dir, path);
        return entry.isDirectory() ? [`${name}/`, null] : [name, readFileSync(path, "latin1")];
      })
      .sort(([a], [b]) => a.localeCompare(b)),
  );

export const runScript = (script, args, options = {}) =>
  spawnSync(process.execPath, [join(root, "scripts", script), ...args], { encoding: "utf8", ...options });
