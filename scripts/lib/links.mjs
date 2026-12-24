// What the health check reads in one note and how a link finds its target (vault-health SAD §8).
// A simplification of Obsidian's and Markdown's rules; it never touches the disk.

const FENCE = /^\s*(`{3,}|~{3,})(.*)$/;
const LIST_ITEM = /^\s*([-*+]|\d{1,9}[.)])(\s|$)/;
// The list markers and task boxes a line starts with; a code fence may follow them.
const LIST_MARKERS = /^(\s*([-*+]|\d{1,9}[.)])\s+(\[.\]\s+)?)+/;
const HEADING = /^ {0,3}#{1,6}(\s|$)/;
const QUOTE = /^(?: {0,3}> ?)*/;

const blank = (text) => text.replace(/[^\n]/g, " ");

// The line without its first `depth` quote markers.
function unquoted(line, depth) {
  let rest = line;
  for (let i = 0; i < depth; i++) rest = rest.replace(/^ {0,3}> ?/, "");
  return rest;
}

// Blanks inline code spans in one block of text; a run without a partner stays ordinary text.
function blankInlineCode(text) {
  const runs = [...text.matchAll(/`+/g)];
  let result = text;
  for (let i = 0; i < runs.length; i++) {
    let start = runs[i].index;
    let length = runs[i][0].length;
    const escapes = /\\*$/.exec(text.slice(0, start))[0].length;
    if (escapes % 2 === 1) {
      start += 1;
      length -= 1;
    }
    if (length === 0) continue;
    const close = runs.findIndex((run, j) => j > i && run[0].length === length);
    if (close === -1) continue;
    const end = runs[close].index + length;
    result = result.slice(0, start) + blank(result.slice(start, end)) + result.slice(end);
    i = close;
  }
  return result;
}

/** The number of lines the frontmatter takes, 0 when there is none. */
function frontmatterLength(lines) {
  if (lines[0]?.trimEnd() !== "---") return 0;
  const end = lines.findIndex((line, i) => i > 0 && /^(---|\.\.\.)\s*$/.test(line));
  return end === -1 ? 0 : end + 1;
}

/** The lines of a note, and the same lines with code blanked out; columns are unchanged. */
function read(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);
  const front = frontmatterLength(lines);
  const masked = [...lines];
  let fence = null;
  let block = [];
  let depth = 0;
  let inList = false;
  let listOutside = false; // a list that goes on around the quote being read
  let canIndent = true; // an indented line cannot interrupt a paragraph

  const flush = () => {
    if (block.length === 0) return;
    const clean = blankInlineCode(block.map((i) => masked[i]).join("\n")).split("\n");
    block.forEach((i, n) => {
      masked[i] = clean[n];
    });
    block = [];
  };

  for (let i = front; i < lines.length; i++) {
    const quote = QUOTE.exec(lines[i])[0];
    const content = lines[i].slice(quote.length);
    const quoteDepth = quote.split(">").length - 1;

    if (fence && quoteDepth >= fence.depth) {
      const close = FENCE.exec(unquoted(lines[i], fence.depth));
      if (close && close[1][0] === fence.mark[0] && close[1].length >= fence.mark.length && !close[2].trim()) {
        fence = null;
        canIndent = true;
      }
      masked[i] = blank(lines[i]);
      continue;
    }
    fence = null;

    if (quoteDepth !== depth) {
      flush();
      if (depth === 0) listOutside = inList && /^\s/.test(lines[i]);
      depth = quoteDepth;
      inList = depth === 0 && listOutside;
      canIndent = true;
    }
    if (!content.trim()) {
      flush();
      canIndent = true;
      continue;
    }

    const indented = /^( {4}| {0,3}\t)/.test(content);
    if (indented && canIndent && !inList) {
      flush();
      masked[i] = blank(lines[i]);
      continue;
    }

    const open = FENCE.exec(content.replace(LIST_MARKERS, ""));
    if (open && !(open[1][0] === "`" && open[2].includes("`"))) {
      flush();
      if (LIST_ITEM.test(content)) inList = true;
      fence = { mark: open[1], depth: quoteDepth };
      masked[i] = blank(lines[i]);
      continue;
    }

    const item = LIST_ITEM.test(content);
    const heading = HEADING.test(content);
    if (item) inList = true;
    else if (inList && canIndent && !/^\s/.test(content)) inList = false;

    if (item || heading || content.trimStart().startsWith("|")) flush();
    block.push(i);
    if (heading) flush();
    canIndent = heading;
  }
  flush();
  return { lines, masked, front };
}

const WIKILINK = /(!?)\[\[([^[\]]+?)\]\]/g;
// The destination of a Markdown link: in angle brackets, or without spaces and with balanced parentheses.
const DESTINATION =
  /^\(\s*(<[^<>]*>|(?:[^()\s]|\((?:[^()\s]|\([^()\s]*\))*\))+)(?:\s+(?:"[^"]*"|'[^']*'|\([^()]*\)))?\s*\)/;
const SCHEME = /^([a-z][a-z0-9+.-]+):(?!\s)/i;

const escaped = (text, index) => /\\*$/.exec(text.slice(0, index))[0].length % 2 === 1;

const split = (target) => {
  const hash = target.indexOf("#");
  return hash === -1 ? [target.trim(), null] : [target.slice(0, hash).trim(), target.slice(hash + 1).trim() || null];
};

function link(text, address, embed, markdown) {
  const scheme = markdown ? SCHEME.exec(address)?.[1].toLowerCase() : undefined;
  if (markdown && ((scheme && scheme !== "file") || address.startsWith("//"))) return null;
  const [target, place] = split(address);
  if (!target && place === null) return null;
  return { text, target, place, embed, markdown, outside: scheme === "file" };
}

/** The index of the `[` that the `]` at `close` ends, or -1. */
function opening(line, close) {
  let depth = 0;
  for (let i = close; i >= 0; i--) {
    if (escaped(line, i)) continue;
    if (line[i] === "]") depth++;
    else if (line[i] === "[" && --depth === 0) return i;
  }
  return -1;
}

function linksInLine(original, masked) {
  const links = [];
  let rest = masked;
  for (const match of masked.matchAll(WIKILINK)) {
    const [whole, bang, inner] = match;
    const bracket = match.index + bang.length;
    if (escaped(masked, bracket)) continue;
    const embed = bang !== "" && !escaped(masked, match.index);
    const start = embed ? match.index : bracket;
    const end = match.index + whole.length;
    links.push({ start, ...link(original.slice(start, end), inner.split(/\\?\|/)[0], embed, false) });
    rest = rest.slice(0, match.index) + blank(whole) + rest.slice(end);
  }
  for (let close = rest.indexOf("]("); close !== -1; close = rest.indexOf("](", close + 1)) {
    const destination = DESTINATION.exec(rest.slice(close + 1));
    const open = destination ? opening(rest, close) : -1;
    if (open === -1) continue;
    const embed = rest[open - 1] === "!" && !escaped(rest, open - 1);
    const start = embed ? open - 1 : open;
    const address = destination[1].replace(/^<(.*)>$/, "$1");
    const text = original.slice(start, close + 1 + destination[0].length);
    links.push({ start, ...link(text, address, embed, true) });
  }
  // Ignored addresses and empty targets carry only their position.
  return links.filter((found) => found.text).sort((a, b) => a.start - b.start);
}

/**
 * The internal links of one note, in reading order.
 * @returns {{line: number, text: string, target: string, place: string|null, embed: boolean,
 *   markdown: boolean, outside: boolean}[]}
 */
export function parseLinks(text) {
  const { lines, masked } = read(text);
  return lines.flatMap((line, i) =>
    linksInLine(line, masked[i]).map(({ start, ...found }) => ({ line: i + 1, ...found })),
  );
}

/** Names, paths, aliases and headings are compared this way. */
export const fold = (text) => text.normalize("NFC").toLowerCase();

/** A Markdown link target or place as meant: percent-decoded, unless a sequence is malformed. */
export function decode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

const add = (map, key, value) => map.set(key, [...(map.get(key) ?? []), value]);

/** The vault's files, by vault-relative path with `/`, ready for `resolveTarget`. */
export function indexFiles(files) {
  const index = { paths: new Map(), names: new Map(), stems: new Map() };
  for (const file of files) {
    const path = fold(file);
    const name = path.slice(path.lastIndexOf("/") + 1);
    add(index.paths, path, file);
    add(index.names, name, file);
    if (name.endsWith(".md")) add(index.stems, name.slice(0, -3), file);
  }
  return index;
}

// The path with `.` and `..` applied, or null when it leaves the vault.
function normalise(path) {
  const parts = [];
  for (const part of path.split("/")) {
    if (part === "..") {
      if (parts.length === 0) return null;
      parts.pop();
    } else if (part !== "" && part !== ".") parts.push(part);
  }
  return parts.join("/");
}

// A note first, then a file written with its extension.
function byPath(index, target, from) {
  const rooted = target.startsWith("/");
  const fromRoot = normalise(target);
  const folder = from.slice(0, from.lastIndexOf("/") + 1);
  const fromFolder = rooted ? fromRoot : normalise(folder + target);
  const relative = /(^|\/)\.\.?(\/|$)/.test(target);
  for (const path of [/^\.\.?\//.test(target) ? null : fromRoot, fromFolder]) {
    if (path === null) continue;
    const matches = index.paths.get(fold(`${path}.md`)) ?? index.paths.get(fold(path));
    if (matches) return matches;
  }
  if (!rooted && !relative) {
    for (const ending of [fold(`${target}.md`), fold(target)]) {
      const name = ending.slice(ending.lastIndexOf("/") + 1);
      const matches = (index.names.get(name) ?? []).filter((file) => fold(file).endsWith(`/${ending}`));
      if (matches.length > 0) return matches;
    }
  }
  return fromFolder === null ? null : [];
}

/**
 * Where a link from the note `from` leads.
 * @returns {{kind: "found", path: string} | {kind: "ambiguous", candidates: string[]} |
 *   {kind: "missing"} | {kind: "outside"}}
 */
export function resolveTarget(index, link, from) {
  if (link.outside) return { kind: "outside" };
  const target = link.markdown ? decode(link.target) : link.target;
  if (!target) return { kind: "found", path: from };
  const matches =
    target.includes("/") || target === ".."
      ? byPath(index, target, from)
      : (index.stems.get(fold(target)) ?? index.names.get(fold(target)) ?? []);
  if (matches === null) return { kind: "outside" };
  if (matches.length === 0) return { kind: "missing" };
  if (matches.length === 1) return { kind: "found", path: matches[0] };
  return { kind: "ambiguous", candidates: [...matches].sort() };
}

// Formatting and the characters a link cannot hold are left out on both sides of a comparison.
const plain = (text) =>
  fold(text)
    .replace(/[*_~`=[\]#|^:%\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// A heading as it is read, and as a link to it may be written when it holds a link of its own.
function headingForms(text) {
  const inline = text.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  const shown = inline.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1");
  return [...new Set([plain(shown), plain(inline)])];
}

const unquote = (value) => {
  const quoted = /^"((?:[^"\\]|\\.)*)"|^'((?:[^']|'')*)'/.exec(value);
  if (!quoted) return value.replace(/\s+#.*$/, "").trim();
  return quoted[1] !== undefined ? quoted[1].replace(/\\(.)/g, "$1") : quoted[2].replaceAll("''", "'");
};

const items = (value) =>
  [...value.matchAll(/\s*("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^,]+)\s*(?:,|$)/g)].map((match) =>
    unquote(match[1].trim()),
  );

// Only the usual forms of the two properties the check needs; this is not a YAML parser.
function readProperties(lines) {
  const properties = { aliases: [], draft: false };
  for (let i = 0; i < lines.length; i++) {
    const [, key, raw] = /^(aliases|alias|status)\s*:(.*)$/i.exec(lines[i]) ?? [];
    if (!key) continue;
    const value = raw.trim();
    if (key.toLowerCase() === "status") {
      properties.draft = fold(unquote(value)) === "draft";
    } else if (value.startsWith("[")) {
      properties.aliases.push(...items(value.slice(1, value.lastIndexOf("]"))));
    } else if (value && !value.startsWith("#")) {
      properties.aliases.push(...(/^["']/.test(value) ? [unquote(value)] : items(unquote(value))));
    } else {
      for (let j = i + 1; j < lines.length && /^(\s*-(\s|$)|\s*#|\s*$)/.test(lines[j]); j++) {
        const item = /^\s*-\s+(.*)$/.exec(lines[j])?.[1].trim();
        if (item) properties.aliases.push(unquote(item));
      }
    }
  }
  properties.aliases = properties.aliases.filter(Boolean);
  return properties;
}

/**
 * What other links can point at inside a note, and the properties the report uses.
 * @returns {{headings: string[][], blocks: Set<string>, aliases: string[], draft: boolean}}
 */
export function readNote(text) {
  const { lines, masked, front } = read(text);
  const headings = [];
  const blocks = new Set();
  for (let i = front; i < lines.length; i++) {
    const block = /(?:^|\s)\^([A-Za-z0-9-]+)\s*$/.exec(masked[i]);
    if (block) blocks.add(fold(block[1]));
    const content = (line) => line.slice(QUOTE.exec(line)[0].length);
    if (/^ {0,3}#{1,6}\s/.test(content(masked[i]))) {
      const title = content(lines[i]).replace(/^ {0,3}#{1,6}\s+/, "");
      headings.push(headingForms(title.replace(/(\s+\^[A-Za-z0-9-]+)?(\s+#+)?\s*$/, "")));
    } else if (/^ {0,3}(=+|-+)\s*$/.test(content(masked[i])) && i > front) {
      const above = content(masked[i - 1]);
      if (above.trim() && !LIST_ITEM.test(above) && !HEADING.test(above)) {
        headings.push(headingForms(content(lines[i - 1]).trim()));
      }
    }
  }
  return { headings, blocks, ...readProperties(lines.slice(1, Math.max(front - 1, 1))) };
}

/** Whether the note has the heading or block a link names. */
export function hasPlace(note, { place, markdown }) {
  const wanted = markdown ? decode(place) : place;
  if (wanted.startsWith("^")) return note.blocks.has(fold(wanted.slice(1)));
  const nested = (parts) => {
    let next = 0;
    return parts.every((part) => {
      const at = note.headings.findIndex((forms, i) => i >= next && forms.includes(part));
      next = at + 1;
      return at !== -1;
    });
  };
  // A `#` can also belong to one heading's own text.
  return nested([plain(wanted)]) || nested(wanted.split("#").map(plain).filter(Boolean));
}
