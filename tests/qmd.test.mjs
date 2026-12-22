import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runQmd } from "../scripts/lib/qmd-process.mjs";
import { SEARCH_SETTINGS, writeSettings } from "../scripts/lib/search-settings.mjs";
import { writeMarker } from "../scripts/lib/vault-state.mjs";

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
  assert.match(result.stderr, /^second-brain: cli\.usage: unknown command "nope"/);
});

test("version reports the real qmd", { skip: !qmdOnPath && "qmd not on PATH" }, () => {
  const result = run(["version"], {});
  assert.equal(result.status, 0, result.stderr);
  assert.match(JSON.parse(result.stdout).qmd, /^\d+\.\d+\.\d+/);
});

// Records that it was started, where, and with which environment.
const recordingQmd = () => {
  const dir = mkdtempSync(join(tmpdir(), "second-brain-recording-qmd-"));
  const log = join(dir, "log");
  writeFileSync(join(dir, "qmd"), `#!/bin/sh\n{ /bin/pwd -P; /usr/bin/env; } > "${log}"\necho ran\n`);
  chmodSync(join(dir, "qmd"), 0o755);
  return { log, env: { ...process.env, PATH: dir } };
};

const acceptedVault = () => {
  const vault = realpathSync(mkdtempSync(join(tmpdir(), "second-brain-vault-")));
  writeMarker(vault, "unfinished");
  writeSettings(vault);
  return vault;
};

test("qmd runs inside the vault, trusted, without variables that redirect it", () => {
  const vault = acceptedVault();
  const qmd = recordingQmd();
  const redirects = [
    "QMD_CONFIG_DIR",
    "XDG_CONFIG_HOME",
    "XDG_CACHE_HOME",
    "INDEX_PATH",
    "QMD_EMBED_MODEL",
    "QMD_RERANK_MODEL",
    "QMD_GENERATE_MODEL",
  ];
  for (const name of redirects) qmd.env[name] = "/elsewhere";
  qmd.env.PWD = "/elsewhere";
  qmd.env.QMD_TRUST_LOCAL_CONFIG = "";

  assert.equal(runQmd(["update"], { vault, env: qmd.env }), "ran\n");

  const [cwd, ...env] = readFileSync(qmd.log, "utf8").split("\n");
  assert.equal(cwd, vault);
  assert.ok(env.includes(`PWD=${vault}`));
  assert.ok(env.includes("QMD_TRUST_LOCAL_CONFIG=1"));
  for (const name of redirects) assert.ok(!env.some((line) => line.startsWith(`${name}=`)), `${name} is dropped`);
});

test("qmd is not started unless the folder is a vault with the generated settings", () => {
  const cases = {
    "differing settings": [
      /vault\.settings_differ/,
      (vault) => {
        writeFileSync(join(vault, ".qmd", "index.yml"), `${SEARCH_SETTINGS}# edited\n`);
      },
    ],
    "shadowing index.yaml": [
      /vault\.settings_differ/,
      (vault) => {
        writeFileSync(join(vault, ".qmd", "index.yaml"), "collections: {}\n");
      },
    ],
    "no settings": [
      /vault\.settings_differ/,
      (vault) => {
        renameSync(join(vault, ".qmd"), join(vault, "gone"));
      },
    ],
    "no marker": [
      /vault\.not_vault/,
      (vault) => {
        renameSync(join(vault, "_system"), join(vault, "gone"));
      },
    ],
  };
  for (const [name, [code, damage]] of Object.entries(cases)) {
    const vault = acceptedVault();
    damage(vault);
    const qmd = recordingQmd();
    assert.throws(() => runQmd(["update"], { vault, env: qmd.env }), code, name);
    assert.ok(!existsSync(qmd.log), `${name}: qmd was not started`);
  }
});

test("without a vault only --version runs", () => {
  const qmd = recordingQmd();
  assert.throws(() => runQmd(["update"], { env: qmd.env }));
  assert.ok(!existsSync(qmd.log));
  assert.equal(runQmd(["--version"], { env: qmd.env }), "ran\n");
});
