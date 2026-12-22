import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

export const tmp = () => realpathSync(mkdtempSync(join(tmpdir(), "second-brain-test-")));

export const put = (dir, path, text = "") => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text);
};

// Every folder and file with its content, for before-and-after comparisons. Links are recorded,
// never followed (Node's recursive readdir would walk into them).
export const snapshot = (dir, prefix = "") =>
  Object.fromEntries(
    readdirSync(dir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))
      .flatMap((entry) => {
        const path = join(dir, entry.name);
        const name = prefix + entry.name;
        if (entry.isSymbolicLink()) return [[name, `-> ${readlinkSync(path)}`]];
        if (!entry.isDirectory()) return [[name, readFileSync(path, "latin1")]];
        return [[`${name}/`, null], ...Object.entries(snapshot(path, `${name}/`))];
      }),
  );

export const runScript = (script, args, options = {}) =>
  spawnSync(process.execPath, [join(root, "scripts", script), ...args], { encoding: "utf8", ...options });
