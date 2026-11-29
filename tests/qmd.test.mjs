import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = join(dirname(fileURLToPath(import.meta.url)), "..", "scripts", "qmd.mjs");

const run = (args, env) =>
  spawnSync(process.execPath, [script, ...args], { encoding: "utf8", env: { ...process.env, ...env } });

const qmdOnPath = spawnSync("qmd", ["--version"], { encoding: "utf8" }).status === 0;

// A stand-in qmd that only answers when the wrapper set QMD_TRUST_LOCAL_CONFIG=1.
const fakeQmdDir = () => {
  const dir = mkdtempSync(join(tmpdir(), "second-brain-fake-qmd-"));
  const bin = join(dir, "qmd");
  writeFileSync(
    bin,
    '#!/bin/sh\n[ "$QMD_TRUST_LOCAL_CONFIG" = "1" ] || { echo "untrusted config" >&2; exit 3; }\necho "qmd 9.8.7 (fake)"\n',
  );
  chmodSync(bin, 0o755);
  return dir;
};

test("version prints JSON from the qmd on PATH, with the trust flag set", () => {
  const result = run(["version"], { PATH: fakeQmdDir(), QMD_TRUST_LOCAL_CONFIG: "" });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { qmd: "9.8.7" });
  assert.equal(result.stderr, "");
});

test("version fails loudly when qmd is absent", () => {
  const result = run(["version"], { PATH: "/nonexistent" });
  assert.notEqual(result.status, 0);
  assert.equal(result.stdout, "");
  assert.equal(result.stderr, "second-brain: qmd not found\n");
});

test("an unknown command is rejected", () => {
  const result = run(["nope"], {});
  assert.equal(result.status, 2);
  assert.match(result.stderr, /^second-brain: unknown command "nope"/);
});

test("version reports the real qmd", { skip: !qmdOnPath && "qmd not on PATH" }, () => {
  const result = run(["version"], {});
  assert.equal(result.status, 0, result.stderr);
  assert.match(JSON.parse(result.stdout).qmd, /^\d+\.\d+\.\d+/);
});
