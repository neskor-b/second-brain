// What the link command needs to know about the notes of a vault (link-command ADR-0001).
// Nothing here writes, and no file-system link is followed.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { basename, join, posix } from "node:path";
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

// A quoted value, kept, or a comment, dropped.
const QUOTED_OR_COMMENT = new RegExp(`(${SCALAR.source})|(^|\\s)#.*$`, "g");
const NEXT_KEY = /^[^\s\]#"'[-][^:]*:(\s|$)/;

/** A bracketed list that starts with `first`, joined up to the line that closes it. */
const bracketed = (first, following) => {
  let joined = "";
  for (const line of [first, ...following]) {
    if (joined && NEXT_KEY.test(line)) break;
    joined += ` ${line.replace(QUOTED_OR_COMMENT, "$1").trim()}`;
    if (joined.endsWith("]")) break;
  }
  return joined.trim();
};

/** The values of a property, whether written as one value, `[a, b]` or a block list. */
const propertyValues = (properties, key) => {
  const lines = properties.split("\n");
  const start = lines.findIndex((line) => line.startsWith(`${key}:`));
  if (start === -1) return [];
  let rest = lines[start].slice(key.length + 1).trim();
  let next = start + 1;
  if (!rest || rest.startsWith("#")) {
    const found = lines.findIndex((line, index) => index > start && line.trim() && !line.trim().startsWith("#"));
    if (found !== -1 && lines[found].trim().startsWith("[")) {
      rest = lines[found].trim();
      next = found + 1;
    }
  }
  if (rest.startsWith("[")) return flowList(bracketed(rest, lines.slice(next))).filter(Boolean);
  if (rest && !rest.startsWith("#")) return [scalar(rest)].filter(Boolean);
  const values = [];
  for (const line of lines.slice(start + 1)) {
    const item = /^\s*-(?:\s+(.*))?$/.exec(line);
    if (item) values.push(scalar(item[1] ?? ""));
    else if (line.trim() && !line.trim().startsWith("#")) break;
  }
  return values.filter(Boolean);
};

// A fence, after the list, task and quote markers it may open behind.
const FENCE = /^((?:\s*(?:>|(?:[-*+]|\d{1,9}[.)])(?=\s)(?:\s+\[[ xX]\](?=\s))?))*\s*)(`{3,}|~{3,})(.*)$/;
const TASK_BOX = /\[[ xX]\]\s+/g;
const LIST_MARKER = /[-*+\d]/;
const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*))?$/;

/** The column a text ends at, with tab stops every four. */
const columns = (text) => [...text].reduce((at, char) => at + (char === "\t" ? 4 - (at % 4) : 1), 0);

// A list marker and the space after it: what follows is the item's own text.
const ITEM_START = /^\s*(?:[-*+]|\d{1,9}[.)])(?:[ \t]+|$)/;

/** Each line of a body, marked when it belongs to a code block. */
export const bodyLines = (body) => {
  let fence = null;
  // A fence left open ends with the quote or the list item that holds it.
  const outside = (line) =>
    fence.quoted ? !/^\s*>/.test(line) : line.trim() !== "" && columns(/^\s*/.exec(line)[0]) < fence.indent;
  // The text columns of the list items that are open, outermost first.
  const items = [];
  // Whether a less indented line would only carry on the text above it.
  let lazy = false;
  const follow = (line) => {
    const indent = columns(/^\s*/.exec(line)[0]);
    const start = ITEM_START.exec(line)?.[0];
    if (!line.trim()) {
      lazy = false;
      return;
    }
    const block = start || HEADING.test(line) || FENCE.test(line) || /^\s*>/.test(line);
    if (block || !lazy) while (items.length && items.at(-1) > indent) items.pop();
    if (start) items.push(/\s$/.test(start) ? columns(start) : columns(start) + 1);
    lazy = !HEADING.test(line);
  };
  return body.split("\n").map((line) => {
    const [, prefix = "", mark, info] = FENCE.exec(line) ?? [];
    if (fence && !outside(line)) {
      // Behind a list marker, or a quote marker the fence did not open behind, it is code shown in the block.
      const nested = LIST_MARKER.test(prefix) || (!fence.quoted && prefix.includes(">"));
      // Indented past the block's own text it is shown code too, as it would be when opening.
      const deeper = !fence.quoted && columns(prefix) - fence.column > 3;
      if (mark?.startsWith(fence.mark) && !nested && !deeper && !info.trim()) fence = null;
      return { line, code: true };
    }
    fence = null;
    follow(line);
    if (mark && !(mark.startsWith("`") && info.includes("`"))) {
      const listed = LIST_MARKER.test(prefix);
      const quoted = prefix.includes(">");
      // Without a marker of its own, the fence belongs to the item it is indented under, if any.
      const under = items.findLast((column) => column <= columns(prefix)) ?? 0;
      // Indented further than that it is no fence: a closing mark left over from a block that ended
      // with its item would otherwise open one that never ends.
      if (listed || quoted || columns(prefix) - under <= 3) {
        lazy = false;
        // An item's own lines start under its text, which for a task is its checkbox.
        const indent = listed ? columns(prefix.replace(TASK_BOX, "")) : under;
        // Its closing mark is measured from where the fence itself opened, past a task's checkbox.
        fence = { mark, indent, column: listed ? columns(prefix) : under, quoted };
        return { line, code: true };
      }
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
  const text = content.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const { properties, body } = splitProperties(text);
  const headings = bodyLines(body).map(headingOf).filter(Boolean);
  const types = propertyValues(properties, "type");
  return {
    path,
    text,
    headings,
    title: headings.find((heading) => heading.level === 1 && heading.text)?.text ?? fileName(path),
    aliases: propertyValues(properties, "aliases"),
    id: propertyValues(properties, "id")[0] ?? null,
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

/** The item spelled exactly `name`, else the one that differs from it in Unicode composition only. */
export const spelled = (items, name, nameOf) =>
  items.find((item) => nameOf(item) === name) ??
  items.find((item) => nameOf(item).normalize("NFC") === name.normalize("NFC"));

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

// The text may hold square brackets; the link starts at the innermost "[[" and ends at the first "]]".
const WIKILINK = /\[\[(?!\[)((?:(?!\[\[|\]\])[^\n])+)\]\]/g;
// `](target)`, with `<...>` or one level of parentheses, and an optional title.
const MARKDOWN_LINK = /\]\(\s*(<[^<>\n]*>|(?:[^()\s]|\([^()\s]*\))+)(?:\s+(?:"[^"\n]*"|'[^'\n]*'))?\s*\)/g;
const REFERENCE_LINK = /^ {0,3}\[[^\]\n^]+\]:[ \t]*(<[^<>\n]*>|\S+)/gm;
// An escaped backtick opens no code span.
const CODE_SPAN = /(?<=(?<![\\`])(?:\\\\)*)(`+)(?!`)[\s\S]*?[^`]\1(?!`)/g;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]+:/i;
// A heading, list item or table row: no code span reaches into one from above, nor into a quote.
const BLOCK_START = /^\s*(?:#{1,6}(?:\s|$)|[-*+]\s|\d+[.)]\s|\|)/;
const QUOTE_MARKERS = /^(?:\s{0,3}>[ \t]?)+/;
// The line under a table's header.
export const TABLE_DELIMITER = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)+\|?\s*$/;

const isTable = (block) => block[0]?.trimStart().startsWith("|") || TABLE_DELIMITER.test(block[1] ?? "");

/** The prose lines in blocks no code span reaches out of, each without its quote markers. */
const proseBlocks = (lines) => {
  const blocks = [[]];
  let quoted = false;
  lines.forEach(({ line, code }, index) => {
    const inner = line.replace(QUOTE_MARKERS, "");
    const quoteStarts = inner !== line && !quoted;
    quoted = inner !== line;
    const ends = code || !inner.trim();
    if (ends || quoteStarts || BLOCK_START.test(inner)) blocks.push([]);
    if (!ends) blocks.at(-1).push({ index, inner });
    if (HEADING.test(inner)) blocks.push([]);
  });
  return blocks.filter((block) => block.length);
};

const decoded = (target) => {
  try {
    return decodeURIComponent(target);
  } catch {
    return target;
  }
};

const COMMENT_END = { "%%": "%%", "<!--": "-->" };
const COMMENT_OR_BACKTICKS = /%%|<!--|`+/g;
const SPAN_HERE = new RegExp(CODE_SPAN.source, "y");

/** The stretches of the text that a code span cannot leave: a prose block, or one table cell. */
const spanLimits = (lines, starts) =>
  proseBlocks(lines).flatMap((block) => {
    const range = ({ index }) => [starts[index], starts[index] + lines[index].line.length];
    if (!isTable(block.map(({ inner }) => inner))) return [[range(block[0])[0], range(block.at(-1))[1]]];
    return block.flatMap((row) => {
      const [from, to] = range(row);
      const pipes = [...lines[row.index].line.matchAll(/(?<!\\)\|/g)].map((found) => from + found.index);
      const edges = [from - 1, ...pipes, to];
      return edges.slice(1).map((edge, i) => [edges[i] + 1, edge]);
    });
  });

/**
 * The comments of a text as [from, to, closing mark's length] and its code spans as [from, to], read
 * left to right: whichever opens first hides the marks of the other. A code span inside a comment
 * ends with it.
 */
const marksIn = (text, limits) => {
  const comments = [];
  const code = [];
  const marks = new RegExp(COMMENT_OR_BACKTICKS);
  let limit = 0;
  // Where the comment being read starts to close, and where it is closed.
  let closing = 0;
  let closed = 0;
  for (let mark = marks.exec(text); mark; mark = marks.exec(text)) {
    const [opener] = mark;
    if (opener.startsWith("`")) {
      while (limit < limits.length && limits[limit][1] <= mark.index) limit += 1;
      if (limit === limits.length || limits[limit][0] > mark.index) continue;
      const end = mark.index < closing ? Math.min(limits[limit][1], closing) : limits[limit][1];
      SPAN_HERE.lastIndex = mark.index;
      if (SPAN_HERE.test(text.slice(0, end))) {
        marks.lastIndex = SPAN_HERE.lastIndex;
        code.push([mark.index, SPAN_HERE.lastIndex]);
      }
      continue;
    }
    if (mark.index < closed) continue;
    const closer = COMMENT_END[opener];
    const close = text.indexOf(closer, mark.index + opener.length);
    if (close === -1) continue;
    closing = close;
    closed = close + closer.length;
    comments.push([mark.index, closed, closer.length]);
  }
  return { comments, code };
};

/** A body's lines with where each starts, and the comments and code spans found over all of them. */
const scanned = (body) => {
  const lines = bodyLines(body);
  // A comment mark inside a code block is not one, so it is filled over, keeping every position.
  const searched = lines.map(({ line, code }) => (code ? "x".repeat(line.length) : line)).join("\n");
  const starts = [];
  let start = 0;
  for (const { line } of lines) {
    starts.push(start);
    start += line.length + 1;
  }
  return { lines, starts, ...marksIn(searched, spanLimits(lines, starts)) };
};

/** The lines with the given ranges of the whole text blanked, keeping every position. */
const blanked = (lines, starts, ranges) => {
  const shown = lines.map(({ line }) => line);
  let first = 0;
  // The ranges come in order and do not overlap, so the lines before one are never needed again.
  for (const [from, to] of ranges) {
    while (first < lines.length && starts[first] + lines[first].line.length <= from) first += 1;
    for (let i = first; i < lines.length && starts[i] < to; i++) {
      const left = Math.max(from - starts[i], 0);
      const right = Math.min(to - starts[i], shown[i].length);
      if (left < right) shown[i] = shown[i].slice(0, left) + " ".repeat(right - left) + shown[i].slice(right);
    }
  }
  return shown;
};

/** What a note points at, without headings, blocks or display text. Code is not a link. */
const linkTargets = (text) => {
  const { properties, body } = splitProperties(text);
  const { lines, starts, code } = scanned(body);
  const shown = blanked(lines, starts, code);
  // A link inside a comment counts, so only code is taken out.
  const prose = proseBlocks(lines)
    .map((block) => block.map(({ index }) => shown[index].replace(QUOTE_MARKERS, "")).join("\n"))
    .join("\n");
  const whole = `${properties}\n${prose}`;
  const wiki = [...whole.matchAll(WIKILINK)].map(([, inside]) => inside.split("|")[0].replace(/\\$/, ""));
  const markdown = [...whole.matchAll(MARKDOWN_LINK), ...whole.matchAll(REFERENCE_LINK)]
    .map(([, target]) => target.replace(/^<(.*)>$/, "$1"))
    .filter((target) => !HAS_SCHEME.test(target))
    // The fragment is cut off first: an encoded "#" belongs to the file name.
    .map((target) => decoded(target.split("#")[0]));
  return [...wiki.map((target) => target.split(/[#^]/)[0]), ...markdown].map((target) => target.trim()).filter(Boolean);
};

const withoutExtension = (path) => path.replace(/\.md$/i, "");

const grouped = (notes, namesOf) => {
  const groups = new Map();
  for (const note of notes) {
    for (const name of namesOf(note)) {
      const key = nameKey(name);
      groups.set(key, [...(groups.get(key) ?? []), note]);
    }
  }
  return groups;
};

/** A function from a note to the paths it links to; a name that fits several notes means each. */
const linkResolver = (notes) => {
  const atPath = grouped(notes, (note) => [withoutExtension(note.path)]);
  const byName = grouped(notes, (note) => [fileName(note.path)]);
  const byAlias = grouped(notes, (note) => note.aliases);

  const resolve = (target, from) => {
    const wanted = withoutExtension(target.replace(/^\//, ""));
    // Written from the linking note's folder, as Markdown links can be.
    const relative = atPath.get(nameKey(posix.join(posix.dirname(from), wanted)));
    if (target.startsWith(".")) return relative ?? [];
    const suffix = `/${nameKey(wanted)}`;
    const named = (byName.get(nameKey(posix.basename(wanted))) ?? []).filter((note) =>
      `/${nameKey(withoutExtension(note.path))}`.endsWith(suffix),
    );
    return [...named, ...(byAlias.get(nameKey(target)) ?? [])];
  };

  return (note) =>
    new Set(linkTargets(note.text).flatMap((target) => resolve(target, note.path).map((found) => found.path)));
};

/** The notes linked with `named` in either direction, and what each navigation note lists. */
export const linkFacts = (notes, named) => {
  const linksOf = linkResolver(notes);
  const outward = linksOf(named);
  const linked = [];
  const navigationNotes = [];
  for (const note of notes) {
    if (note.path === named.path) continue;
    const pointsBack = linksOf(note).has(named.path);
    if (note.navigation) navigationNotes.push({ path: note.path, listsNote: pointsBack });
    else if (pointsBack || outward.has(note.path)) linked.push(note.path);
  }
  return { linked, navigationNotes };
};

/**
 * What lies at a vault-relative path spelled exactly so: "file", "link" when the path goes through
 * a file-system link, or null. The file system itself would ignore letter case.
 */
export const entryAt = (vault, path) => {
  let folder = vault;
  let entry;
  for (const name of path.split("/")) {
    if (entry && !entry.isDirectory()) return null;
    let entries;
    try {
      entries = readdirSync(folder, { withFileTypes: true });
    } catch (error) {
      if (error.code === "ENOENT" || error.code === "ENOTDIR") return null;
      throw error;
    }
    entry = spelled(entries, name, (found) => found.name);
    if (!entry) return null;
    if (entry.isSymbolicLink()) return "link";
    folder = join(folder, entry.name);
  }
  return entry.isFile() ? "file" : null;
};

/** The digest of a file's bytes. */
export const fingerprintOf = (vault, path) =>
  `sha256:${createHash("sha256")
    .update(readFileSync(join(vault, path)))
    .digest("hex")}`;

/** The notes with this `id` property. */
export const notesById = (vault, id) =>
  readVault(vault)
    .notes.filter((note) => note.id === id)
    .map((note) => note.path);

/** The `id` property of a file, or null. */
export const idOf = (vault, path) => parseNote(path, readFileSync(join(vault, path), "utf8")).id;

/** The notes that hold exactly these bytes; a note that cannot be read holds nothing. */
export const notesWith = (vault, fingerprint) =>
  listNotes(vault).paths.filter((path) => {
    try {
      return fingerprintOf(vault, path) === fingerprint;
    } catch {
      return false;
    }
  });

// A part is what one search by meaning is asked about: `body` under the note's `title`, and the
// heading it falls under, or null before the first heading.

export const partText = ({ title, body }) => `# ${title}\n\n${body}`;

const trimmed = (lines) =>
  lines
    .map(({ line }) => line)
    .join("\n")
    .replace(/^(?:[ \t]*\n)+/, "")
    .trimEnd();

const DIVIDER = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/gm;

// A list item or quote with nothing in it.
const EMPTY_ITEM = /^[ \t]*(?:(?:[-*+]|\d+[.)])(?:[ \t]+\[[ xX]?\])?|>)[ \t]*$/gm;

/**
 * The body's lines with comments blanked in `shown`, found over the whole body so that one may span
 * paragraphs. `inComment` marks a line that starts inside one, and `closesAt` is the column of the
 * mark that ends it there.
 */
const readLines = (body) => {
  const { lines, starts, comments } = scanned(body);
  const shown = blanked(lines, starts, comments);
  return lines.map(({ line, code }, index) => {
    const start = starts[index];
    const around = comments.find(([from, to]) => from < start && start < to);
    const closesAt = around && around[1] <= start + line.length ? around[1] - around[2] - start : null;
    return { line, code, shown: shown[index], inComment: Boolean(around), closesAt };
  });
};

const headingIn = (line) => (line.inComment ? null : headingOf(line));

const textOf = (lines) =>
  lines
    .filter((line) => !headingIn(line))
    .map(({ shown }) => shown)
    .join("\n")
    .replace(DIVIDER, "")
    .replace(EMPTY_ITEM, "");

// Text other than headings, comments, dividers and empty items.
const hasProse = (lines) => textOf(lines).trim() !== "";

/** The heading above the first words of `lines`, else the one they were under before. */
const headingAbove = (lines, before) => {
  let above = before;
  for (const line of lines) {
    const heading = headingIn(line);
    if (heading) above = heading.text;
    else if (hasProse([line])) break;
  }
  return above;
};

/**
 * The title and the thought of a note: without properties and the sections under `skipHeadings`.
 * Null when no thought is left (AC-09b, AC-10c).
 */
export const cutNote = (note, skipHeadings) => {
  let skippedLevel = null;
  let titled = false;
  // Under a skipped heading that a comment holds, only the comment's own lines are left out.
  let hidden = false;
  const kept = [];
  const keep = (line) => {
    if (!line.inComment) hidden = false;
    else if (skipHeadings.includes(headingOf(line)?.text)) hidden = true;
    if (hidden) {
      if (line.closesAt === null) return false;
      // The mark stays, so the comment stays closed, and so does what follows it.
      hidden = false;
      if (skippedLevel !== null) return false;
      kept.push({ ...line, line: line.line.slice(line.closesAt), shown: line.shown.slice(line.closesAt) });
      return false;
    }
    const heading = headingIn(line);
    if (heading && skippedLevel !== null && heading.level <= skippedLevel) skippedLevel = null;
    if (heading && skippedLevel === null && skipHeadings.includes(heading.text)) skippedLevel = heading.level;
    if (skippedLevel !== null) return false;
    // The title goes in front of every part, so it is taken out of the text.
    const isTitle = !titled && heading?.level === 1 && heading.text === note.title;
    titled ||= isTitle;
    return !isTitle;
  };
  for (const line of readLines(splitProperties(note.text).body)) if (keep(line)) kept.push(line);
  return hasProse(kept) ? { title: note.title, heading: null, body: trimmed(kept) } : null;
};

/** Cuts `lines` before each line that `startsChunk` picks. */
const chunked = (lines, startsChunk) => {
  const chunks = [[]];
  lines.forEach((line, index) => {
    if (chunks.at(-1).length && startsChunk(line, index)) chunks.push([]);
    chunks.at(-1).push(line);
  });
  // A heading with no text of its own belongs to what follows it, the last one to what is before.
  const merged = [];
  for (const chunk of chunks) {
    const last = merged.at(-1);
    if (last && !hasProse(last)) merged[merged.length - 1] = [...last, ...chunk];
    else merged.push(chunk);
  }
  if (merged.length > 1 && !hasProse(merged.at(-1))) merged.splice(-2, 2, [...merged.at(-2), ...merged.at(-1)]);
  return merged;
};

/** A part cut at its highest headings that cut it, else at paragraphs; [] when it cannot be cut. */
export const splitPart = ({ title, heading, body }) => {
  const lines = readLines(body);
  const headings = lines.map(headingIn);
  const levels = [...new Set(headings.filter(Boolean).map((found) => found.level))].sort();
  const blank = ({ line, code }) => !code && !line.trim();
  const cuts = [
    ...levels.map((level) => (_line, index) => headings[index]?.level === level),
    (line, index) => !blank(line) && index > 0 && blank(lines[index - 1]),
  ];
  for (const startsChunk of cuts) {
    // No cut falls inside a comment.
    const chunks = chunked(lines, (line, index) => !line.inComment && startsChunk(line, index));
    if (chunks.length < 2) continue;
    let current = heading;
    return chunks.map((chunk) => {
      const under = headingAbove(chunk, current);
      current = chunk.map(headingIn).filter(Boolean).at(-1)?.text ?? current;
      return { title, heading: under, body: trimmed(chunk) };
    });
  }
  return [];
};

const EXCERPT_LENGTH = 80;

/** How the skill names a part to the Owner. */
export const describePart = ({ heading, body }) => {
  const lines = readLines(body);
  const words = lines
    .filter((line) => !headingIn(line))
    .map(({ line }) => line)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  // A cut can leave half of a character behind.
  const excerpt = words.slice(0, EXCERPT_LENGTH).replace(/[\uD800-\uDBFF]$/, "");
  return { heading: headingAbove(lines, heading), excerpt: excerpt.trimEnd() };
};
