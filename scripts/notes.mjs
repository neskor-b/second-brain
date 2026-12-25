#!/usr/bin/env node
// Facts about the notes for the link command (link-command ADR-0001). Skills call
// `node <plugin-root>/scripts/notes.mjs <command> <vault>` with the input on stdin. Writes nothing.
import { CliError, printJson, runMain } from "./lib/cli.mjs";
import { entryAt, fingerprintOf, idOf, linkFacts, matchName, notesById, notesWith, readVault } from "./lib/notes.mjs";
import { vaultPath } from "./lib/vault-path.mjs";
import { readMarker } from "./lib/vault-state.mjs";

const badInput = (message) => new CliError(`notes.bad_input: ${message}`, 2);

const readInput = async () => {
  process.stdin.setEncoding("utf8");
  let text = "";
  for await (const chunk of process.stdin) text += chunk;
  return text;
};

// A marker in any state will do: nothing here searches (ADR-0001).
const requireVault = (vault) => {
  if (readMarker(vault).kind !== "vault") {
    throw new CliError(`vault.not_vault: no vault marker in ${vault}; run vault setup`);
  }
};

const unreadable = (path) => new CliError(`notes.unreadable: cannot read ${path}; fix its permissions, then retry`);

async function facts(vault) {
  const name = (await readInput()).trim();
  if (!name || name.includes("\n")) throw badInput("send the note's name or path on one line of stdin");
  requireVault(vault);
  const { notes, unread } = readVault(vault);
  const { match, notes: found } = matchName(notes, name);
  if (match === "none") return { match, unread };
  if (match !== "one") return { match, matches: found.map((note) => note.path), unread };
  const [note] = found;
  if (note.unreadable) throw unreadable(note.path);
  const { path, title, headings } = note;
  return { match, note: { path, title, headings }, ...linkFacts(notes, note), unread };
}

const FILES_SHAPE = 'send {"paths":["..."]} on stdin';
const CHANGED_SHAPE = 'send {"files":[{"path":"...","fingerprint":"sha256:..."}]} on stdin';
const FINGERPRINT = /^sha256:[0-9a-f]{64}$/;

const readList = async (key, shape) => {
  let list;
  try {
    list = JSON.parse(await readInput())?.[key];
  } catch {
    list = undefined;
  }
  if (!Array.isArray(list)) throw badInput(shape);
  return list;
};

const isVaultPath = (path) =>
  typeof path === "string" && path.split("/").every((name) => name !== "" && name !== "." && name !== "..");

// The fingerprint of the file at exactly this path, or null when there is none.
const currentFingerprint = (vault, path) => {
  try {
    const kind = entryAt(vault, path);
    if (kind === "link") throw badInput(`${path} goes through a link`);
    return kind === "file" ? fingerprintOf(vault, path) : null;
  } catch (error) {
    if (error instanceof CliError) throw error;
    throw unreadable(path);
  }
};

async function fingerprint(vault) {
  const paths = await readList("paths", FILES_SHAPE);
  if (!paths.every(isVaultPath)) throw badInput(`${FILES_SHAPE}, each path relative to the vault`);
  requireVault(vault);
  const files = paths.map((path) => {
    const taken = currentFingerprint(vault, path);
    const id = taken && idOf(vault, path);
    return { path, fingerprint: taken, ...(id && { id }) };
  });
  return { files };
}

// Where a file that is gone went: the one note with its bytes, else the one note with its id.
const whereabouts = (vault, path, taken, id) => {
  const same = notesWith(vault, taken);
  if (same.length === 1) return { path, change: "renamed", renamedTo: same[0] };
  const known = typeof id === "string" && id ? notesById(vault, id) : [];
  if (known.length !== 1) return { path, change: "missing" };
  const [renamedTo] = known;
  return { path, change: "renamed", renamedTo, ...(!same.includes(renamedTo) && { modified: true }) };
};

async function changed(vault) {
  const files = await readList("files", CHANGED_SHAPE);
  if (!files.every((file) => isVaultPath(file?.path) && FINGERPRINT.test(file.fingerprint))) {
    throw badInput(CHANGED_SHAPE);
  }
  requireVault(vault);
  return {
    changed: files.flatMap(({ path, fingerprint: taken, id }) => {
      const now = currentFingerprint(vault, path);
      if (now === taken) return [];
      return [now === null ? whereabouts(vault, path, taken, id) : { path, change: "modified" }];
    }),
  };
}

const commands = { facts, fingerprint, changed };

await runMain(async ([name, ...args]) => {
  const command = Object.hasOwn(commands, name ?? "") ? commands[name] : undefined;
  if (!command) {
    throw new CliError(`cli.usage: unknown command "${name ?? ""}" (expected: ${Object.keys(commands).join(", ")})`, 2);
  }
  if (args.length !== 1) throw new CliError(`cli.usage: notes.mjs ${name} <vault>`, 2);
  printJson(await command(vaultPath(args[0])));
});
