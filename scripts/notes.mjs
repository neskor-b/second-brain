#!/usr/bin/env node
// Facts about the notes for the link command (link-command ADR-0001). Skills call
// `node <plugin-root>/scripts/notes.mjs <command> <vault>` with the input on stdin. Writes nothing.
import { CliError, printJson, runMain } from "./lib/cli.mjs";
import { linkFacts, matchName, readVault } from "./lib/notes.mjs";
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

const commands = { facts };

await runMain(async ([name, ...args]) => {
  const command = Object.hasOwn(commands, name ?? "") ? commands[name] : undefined;
  if (!command) {
    throw new CliError(`cli.usage: unknown command "${name ?? ""}" (expected: ${Object.keys(commands).join(", ")})`, 2);
  }
  if (args.length !== 1) throw new CliError(`cli.usage: notes.mjs ${name} <vault>`, 2);
  printJson(await command(vaultPath(args[0])));
});
