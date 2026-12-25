#!/usr/bin/env node
// The read-only health check of a vault (vault-health ADR-0001, contracts/cli.md). It reads the
// vault, prints one JSON report and writes nothing. Skills call `node <plugin-root>/scripts/health.mjs <vault>`.
import { lstatSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { CliError, printJson, runMain } from "./lib/cli.mjs";
import { decode, fold, hasPlace, indexFiles, parseLinks, readNote, resolveTarget } from "./lib/links.mjs";
import { vaultPath } from "./lib/vault-path.mjs";
import { linkedRefusal, MARKER_PATH, readMarker } from "./lib/vault-state.mjs";

// The most bytes one page prints, chosen to stay under what Claude Code and Codex show whole of a
// command's output. Not yet measured on either host (vault-health api-sync-report OQ-1).
const PAGE_BYTES = 8000;
const FINDINGS = ["unchecked", "broken", "ambiguous", "orphans"];

const byCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const isNote = (path) => path.toLowerCase().endsWith(".md");
// A missing target with one of these endings is a file; with any other, a note whose name has a dot.
const FILE_TARGET =
  /\.(png|jpe?g|gif|bmp|svg|webp|avif|heic|pdf|mp3|wav|m4a|ogg|3gp|flac|webm|mp4|mov|mkv|ogv|canvas|base|txt|csv|json|zip|docx|xlsx|pptx)$/i;

function isLink(path) {
  try {
    return lstatSync(path).isSymbolicLink();
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return false;
    throw error;
  }
}

function listFolder(path) {
  return readdirSync(path, { withFileTypes: true }).sort((a, b) => byCode(a.name, b.name));
}

// Refuses a folder that is not our vault, otherwise lists what it holds.
function openVault(vault) {
  let top;
  try {
    top = listFolder(vault);
  } catch (error) {
    if (error.code === "ENOENT") throw new CliError(`vault.not_vault: no vault marker in ${vault}`);
    throw new CliError(`vault.unreadable: ${vault} cannot be read (${error.code})`);
  }
  const badMarker = () => new CliError(`vault.bad_marker: ${MARKER_PATH} cannot be read or has an unknown format`);
  let marker;
  try {
    // Not `linkedPath`: a linked area such as `notes/` is only left unchecked.
    const linked = ["_system", MARKER_PATH].find((path) => isLink(join(vault, path)));
    if (linked) throw new CliError(linkedRefusal(linked));
    marker = readMarker(vault);
  } catch (error) {
    throw error instanceof CliError ? error : badMarker();
  }
  if (marker.kind === "none") throw new CliError(`vault.not_vault: no vault marker in ${vault}`);
  if (marker.kind === "bad") throw badMarker();
  return top;
}

// `vaultPath`, with a folder that cannot even be looked at reported like any unreadable vault.
function checkedPath(path) {
  try {
    return vaultPath(path);
  } catch (error) {
    if (error instanceof CliError) throw error;
    throw new CliError(`vault.unreadable: ${path} cannot be read (${error.code})`);
  }
}

const pointsAtFolder = (path) => {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
};

/**
 * Every file name a link can reach, the text of every note that could be read, and what could not be
 * checked. Symbolic links are never followed. The system folder is listed only.
 */
function walk(vault, top) {
  const files = [];
  const notes = new Map();
  const unchecked = [];
  let notChecked = 0;

  const visit = (entries, prefix, system) => {
    for (const entry of entries) {
      const path = prefix + entry.name;
      const full = join(vault, path);
      const skipped = (type, reason) => {
        if (system) return;
        unchecked.push({ path, type, reason });
        if (type === "file" && isNote(path)) notChecked++;
      };
      const inSystem = system || (prefix === "" && entry.name === "_system" && entry.isDirectory());

      if (entry.isDirectory()) {
        if (entry.name.startsWith(".")) continue;
        let inner;
        try {
          inner = listFolder(full);
        } catch {
          if (!inSystem) skipped("folder", "unreadable");
          continue;
        }
        visit(inner, `${path}/`, inSystem);
      } else if (entry.isSymbolicLink()) {
        if (pointsAtFolder(full)) {
          if (!entry.name.startsWith(".")) skipped("folder", "symlink");
        } else {
          files.push(path);
          skipped("file", "symlink");
        }
      } else {
        files.push(path);
        if (system || !isNote(path)) continue;
        // Reading a pipe or a device could never end.
        if (!entry.isFile()) {
          skipped("file", "unreadable");
          continue;
        }
        try {
          notes.set(path, readFileSync(full, "utf8"));
        } catch {
          skipped("file", "unreadable");
        }
      }
    }
  };
  visit(top, "", false);
  unchecked.sort((a, b) => byCode(a.path, b.path));
  return { files, notes, unchecked, notChecked };
}

// The missing target as the report names it, without the place.
const written = (link) => (link.markdown ? decode(link.target) : link.target) || link.text;

// Two ways of writing one missing target share a group.
const groupKey = (kind, target) => `${kind}\n${fold(target).replace(/\.md$/, "")}`;

// Which notes carry each name as an alias.
function aliasIndex(read) {
  const holders = new Map();
  for (const [path, note] of read) {
    for (const alias of new Set(note.aliases.map(fold))) holders.set(alias, [...(holders.get(alias) ?? []), path]);
  }
  return holders;
}

// Resolves every link of every note that was read against the list of files.
function findLinks(files, notes) {
  const index = indexFiles(files);
  const read = new Map([...notes].map(([path, text]) => [path, readNote(text)]));
  const aliases = aliasIndex(read);
  const groups = new Map();
  const ambiguous = [];
  const counts = { note: 0, file: 0, place: 0, outside: 0 };
  const connected = new Set();
  // Only a link from one note to another existing note connects them.
  const connect = (from, to) => {
    if (from === to || !isNote(to) || to.startsWith("_system/")) return;
    connected.add(from).add(to);
  };

  const broken = (kind, target, found) => {
    const key = groupKey(kind, target);
    const holders = kind === "note" ? (aliases.get(fold(target).replace(/\.md$/, "")) ?? []) : [];
    if (!groups.has(key)) groups.set(key, { kind, target, aliasHolders: holders, links: [] });
    groups.get(key).links.push(found);
    counts[kind]++;
  };

  for (const path of [...notes.keys()].sort(byCode)) {
    for (const link of parseLinks(notes.get(path))) {
      const found = { note: path, line: link.line, text: link.text };
      const target = resolveTarget(index, link, path);
      if (target.kind === "outside") broken("outside", written(link), found);
      else if (target.kind === "ambiguous") ambiguous.push({ ...found, candidates: target.candidates });
      else if (target.kind === "missing") {
        broken(FILE_TARGET.test(written(link)) ? "file" : "note", written(link), found);
      } else if (link.place !== null && read.has(target.path) && !hasPlace(read.get(target.path), link)) {
        broken("place", `${target.path}#${link.markdown ? decode(link.place) : link.place}`, found);
      } else connect(path, target.path);
    }
  }

  const sorted = [...groups.values()].sort((a, b) => byCode(a.target, b.target) || byCode(a.kind, b.kind));
  const orphans = [...read]
    .filter(([path]) => !connected.has(path))
    .map(([path, note]) => ({ note: path, draft: note.draft }))
    .sort((a, b) => byCode(a.note, b.note));
  return { broken: sorted, ambiguous, orphans, counts };
}

function check(vault) {
  const { files, notes, unchecked, notChecked } = walk(vault, openVault(vault));
  const links = findLinks(files, notes);
  const complete = unchecked.length === 0;
  return {
    vault,
    complete,
    healthy: complete && links.broken.length + links.ambiguous.length + links.orphans.length === 0,
    counts: {
      notes: { checked: notes.size, notChecked },
      unchecked: unchecked.length,
      broken: links.counts,
      ambiguous: links.ambiguous.length,
      orphans: links.orphans.length,
    },
    unchecked,
    broken: links.broken,
    ambiguous: links.ambiguous,
    orphans: links.orphans,
  };
}

const size = (value) => Buffer.byteLength(JSON.stringify(value));

// Fills pages in the report's order. A broken group goes link by link and repeats its fields on the
// next page. An entry too large for any page gets one of its own rather than being cut.
function paginate(report, envelope) {
  const empty = () => ({ unchecked: [], broken: [], ambiguous: [], orphans: [] });
  const pages = [empty()];
  let used = envelope;

  const place = (cost) => {
    if (used + cost() > PAGE_BYTES && used > envelope) {
      pages.push(empty());
      used = envelope;
    }
    used += cost();
    return pages.at(-1);
  };

  for (const kind of FINDINGS) {
    if (kind !== "broken") {
      for (const item of report[kind]) place(() => size(item) + 1)[kind].push(item);
      continue;
    }
    for (const { links, ...group } of report.broken) {
      let part;
      for (const link of links) {
        const open = () => part !== undefined && pages.at(-1).broken.includes(part);
        const page = place(() => size(link) + 1 + (open() ? 0 : size({ ...group, links: [] }) + 1));
        if (!page.broken.includes(part)) {
          part = { ...group, links: [] };
          page.broken.push(part);
        }
        part.links.push(link);
      }
    }
  }
  return pages;
}

function pageOf(report, number) {
  const { vault, complete, healthy, counts } = report;
  const summary = (page, pages) => ({ vault, page, pages, complete, healthy, counts });
  const nothing = Object.fromEntries(FINDINGS.map((kind) => [kind, []]));
  // Measured with the widest page numbers, and the newline that ends the output.
  const envelope = size({ ...summary(999_999, 999_999), ...nothing }) + 1;
  const pages = paginate(report, envelope);
  return { ...summary(number, pages.length), ...(pages[number - 1] ?? nothing) };
}

const usage = () => new CliError("cli.usage: health.mjs <vault> [--page N]", 2);

function parse([path, ...flags]) {
  const page = flags.length === 0 ? 1 : Number(flags[1]);
  const wellFormed = flags.length === 0 || (flags.length === 2 && flags[0] === "--page" && /^[1-9]\d*$/.test(flags[1]));
  if (!path || path.startsWith("--") || !wellFormed) throw usage();
  return { path, page };
}

await runMain(async (args) => {
  const { path, page } = parse(args);
  printJson(pageOf(check(checkedPath(path)), page));
});
