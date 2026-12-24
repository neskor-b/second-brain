// What the link command needs to know about the notes of a vault (link-command ADR-0001).
// Nothing here writes, and no file-system link is followed.
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { SAMPLE_NAME } from "./search.mjs";

// The set the search index covers: qmd also passes over these folders, at any depth.
const SKIPPED_FOLDERS = ["node_modules", "vendor", "dist", "build"];
// And the plugin's settings leave out these, at the top of the vault.
const SKIPPED_TOP_FOLDERS = ["_system", "attachments"];

const byPath = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const listNotes = (vault) => {
  const paths = [];
  const unread = [];
  const walk = (folder) => {
    let entries;
    try {
      entries = readdirSync(join(vault, folder), { withFileTypes: true });
    } catch (error) {
      if (folder === "") throw error;
      unread.push(folder);
      return;
    }
    // A link is neither a folder nor a file here, so it is passed over.
    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;
      const path = folder ? `${folder}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (SKIPPED_FOLDERS.includes(entry.name) || (!folder && SKIPPED_TOP_FOLDERS.includes(entry.name))) continue;
        walk(path);
      } else if (entry.isFile() && entry.name.endsWith(".md") && !SAMPLE_NAME.test(entry.name)) {
        paths.push(path);
      }
    }
  };
  walk("");
  return { paths: paths.sort(byPath), unread };
};

const PROPERTIES = /^\uFEFF?---[ \t]*\n(?:([\s\S]*?)\n)?(?:---|\.\.\.)[ \t]*(?:\n|$)/;

/** The properties block without its fences, and the text after it. */
const splitProperties = (text) => {
  const found = PROPERTIES.exec(text);
  return found ? { properties: found[1] ?? "", body: text.slice(found[0].length) } : { properties: "", body: text };
};

const SCALAR = /"(?:\\.|[^"\\])*"|'(?:''|[^'])*'/;

const unquote = (value) => {
  if (value.startsWith("'")) return value.slice(1, -1).replaceAll("''", "'");
  if (!value.startsWith('"')) return value;
  try {
    return JSON.parse(value);
  } catch {
    return value.slice(1, -1);
  }
};

// One value as written after `key:` or `- `, without quotes or a trailing comment.
const scalar = (written) => {
  const text = written.trim();
  const quoted = SCALAR.exec(text);
  return quoted?.index === 0 ? unquote(quoted[0]) : text.replace(/(^|\s)#.*$/, "").trim();
};

const flowList = (written) =>
  [...written.matchAll(new RegExp(`${SCALAR.source}|[^,\\[\\]\\s][^,\\]]*`, "g"))].map(([value]) => scalar(value));

/** The values of a property, whether written as one value, `[a, b]` or a block list. */
const propertyValues = (properties, key) => {
  const lines = properties.split("\n");
  const start = lines.findIndex((line) => line.startsWith(`${key}:`));
  if (start === -1) return [];
  const rest = lines[start].slice(key.length + 1).trim();
  if (rest.startsWith("[")) return flowList(rest).filter(Boolean);
  if (rest && !rest.startsWith("#")) return [scalar(rest)].filter(Boolean);
  const values = [];
  for (const line of lines.slice(start + 1)) {
    const item = /^\s*-(?:\s+(.*))?$/.exec(line);
    if (item) values.push(scalar(item[1] ?? ""));
    else if (line.trim() && !line.trim().startsWith("#")) break;
  }
  return values.filter(Boolean);
};

const FENCE = /^\s*(`{3,}|~{3,})(.*)$/;
const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*))?$/;

/** Each line of a body, marked when it belongs to a code block. */
const bodyLines = (body) => {
  let fence = null;
  return body.split("\n").map((line) => {
    const mark = FENCE.exec(line);
    if (fence) {
      if (mark?.[1].startsWith(fence) && !mark[2].trim()) fence = null;
      return { line, code: true };
    }
    if (mark && !(mark[1].startsWith("`") && mark[2].includes("`"))) {
      fence = mark[1];
      return { line, code: true };
    }
    return { line, code: false };
  });
};

const headingOf = ({ line, code }) => {
  const found = code ? null : HEADING.exec(line);
  if (!found) return null;
  // A closing run of hashes is decoration, but the one in "C#" is not.
  const text = (found[2] ?? "").replace(/(^|[ \t])#+[ \t]*$/, "").trim();
  return { level: found[1].length, text };
};

const fileName = (path) => basename(path).slice(0, -".md".length);

/** What a note says about itself; `text` may be empty when the note cannot be read. */
export const parseNote = (path, content) => {
  const text = content.replace(/\r\n?/g, "\n");
  const { properties, body } = splitProperties(text);
  const headings = bodyLines(body).map(headingOf).filter(Boolean);
  const types = propertyValues(properties, "type");
  return {
    path,
    text,
    headings,
    title: headings.find((heading) => heading.level === 1 && heading.text)?.text ?? fileName(path),
    aliases: propertyValues(properties, "aliases"),
    navigation: path.startsWith("maps/") || types[0]?.toLowerCase() === "navigation",
  };
};

/** Every note of the vault, and the notes and folders that could not be read. */
export const readVault = (vault) => {
  const { paths, unread } = listNotes(vault);
  const notes = paths.map((path) => {
    try {
      return parseNote(path, readFileSync(join(vault, path), "utf8"));
    } catch {
      unread.push(path);
      return { ...parseNote(path, ""), unreadable: true };
    }
  });
  return { notes, unread: unread.sort(byPath) };
};

// Names are compared ignoring letter case and Unicode composition (SAD §8).
const nameKey = (name) => name.toLowerCase().normalize("NFC");

/** The notes a line names, by exact path first, then by file name or alias. */
export const matchName = (notes, line) => {
  const selected = notes.filter((note) => note.path.normalize("NFC") === line.normalize("NFC"));
  const key = nameKey(line);
  const found = selected.length
    ? selected
    : notes.filter((note) => [fileName(note.path), ...note.aliases].some((name) => nameKey(name) === key));
  if (found.length === 0) return { match: "none", notes: found };
  if (found.length > 1) return { match: "many", notes: found };
  return { match: found[0].navigation ? "navigation" : "one", notes: found };
};
