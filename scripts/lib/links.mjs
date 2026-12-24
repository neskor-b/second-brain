// What the health check reads in one note and how a link finds its target (vault-health SAD §8).
// A simplification of Obsidian's and Markdown's rules; it never touches the disk.

const FENCE = /^\s*(`{3,}|~{3,})(.*)$/;
const LIST_ITEM = /^\s*([-*+]|\d{1,9}[.)])(\s|$)/;
// The list markers and task boxes a line starts with; a code fence may follow them.
const LIST_MARKERS = /^(\s*([-*+]|\d{1,9}[.)])\s+(\[.\]\s+)?)+/;
const HEADING = /^ {0,3}#{1,6}(\s|$)/;
const QUOTE = /^(?: {0,3}> ?)*/;

const blank = (text) => text.replace(/[^\n]/g, " ");

// An odd number of backslashes before a character makes it ordinary text.
function escaped(text, index) {
  let start = index;
  while (text[start - 1] === "\\") start--;
  return (index - start) % 2 === 1;
}

// `$$…$$`, and `$…$` that does not read as two money amounts: none opens right after a digit.
const DISPLAY_MATH = /(?<!\\)\$\$[\s\S]*?\$\$/g;
const INLINE_MATH = /(?<![\\$\d])\$(?![\s$])(?:\\.|[^$\\\n])*?(?<![\s\\])\$(?![\d$])/g;
const MATH_MARK = /(?<![\\$])\$\$(?!\$)/g; // `$$$` is not a mark
const LINK_SPAN = /\[\[[^[\n]*?\]\]/g;

// A `$` inside a complete `[[…]]` is part of a name: it neither opens nor closes math.
const hideLinkDollars = (text) => text.replace(LINK_SPAN, (span) => span.replaceAll("$", "_"));

// Blanks every match at once, so that many of them in one block cost no more than one.
function blankAll(text, matches) {
  const parts = [];
  let from = 0;
  for (const { 0: found, index } of matches) {
    parts.push(text.slice(from, index), blank(found));
    from = index + found.length;
  }
  return parts.join("") + text.slice(from);
}

function blankMath(text) {
  let seen = hideLinkDollars(text);
  let result = text;
  for (const pattern of [DISPLAY_MATH, INLINE_MATH]) {
    const matches = [...seen.matchAll(pattern)];
    seen = blankAll(seen, matches);
    result = blankAll(result, matches);
  }
  return result;
}

// The `$$` marks of a line that are outside code and links.
function mathMarks(text) {
  return [...blankInlineCode(hideLinkDollars(text)).matchAll(MATH_MARK)].map((mark) => mark.index);
}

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
    if (escaped(text, start)) {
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

// The line and column where the equation opened before line `from` ends, or null when nothing closes it
// before its quote ends, a code fence, a heading or, when it opened on a list item, the next item that is
// no deeper. `alone` asks for a closing `$$` that starts its line. Only a `$$` alone on its opening line
// lets the equation go over a blank line.
function mathClosing(lines, from, depth, alone) {
  const opener = unquoted(lines[from - 1], depth);
  const item = LIST_ITEM.test(opener) ? opener.search(/\S/) : -1;
  const bare = opener.replace(LIST_MARKERS, "").trim() === "$$";
  for (let i = from; i < lines.length; i++) {
    if (QUOTE.exec(lines[i])[0].split(">").length - 1 < depth) return null;
    const rest = unquoted(lines[i], depth);
    if (FENCE.test(rest) || HEADING.test(rest)) return null;
    if (!bare && !rest.trim()) return null;
    if (LIST_ITEM.test(rest) && rest.search(/\S/) <= item) return null;
    const mark = rest.search(new RegExp(MATH_MARK.source));
    if (mark !== -1 && (!alone || rest.trimStart().startsWith("$$")))
      return { line: i, end: lines[i].length - rest.length + mark + 2 };
  }
  return null;
}

/**
 * The lines of a note, the same lines with code and math blanked out (columns are unchanged), and the
 * runs of lines a link can go over.
 */
function read(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);
  const front = frontmatterLength(lines);
  const masked = [...lines];
  const blocks = Array.from({ length: front }, (_, i) => [i]);
  let fence = null;
  let block = [];
  let depth = 0;
  let inList = false;
  let listOutside = false; // a list that goes on around the quote being read
  let canIndent = true; // an indented line cannot interrupt a paragraph
  let math = null; // where the display equation being read ends

  let unpaired = false; // the block holds an odd number of `$$`

  const flush = () => {
    unpaired = false;
    if (block.length === 0) return;
    const clean = blankMath(blankInlineCode(block.map((i) => masked[i]).join("\n"))).split("\n");
    block.forEach((i, n) => {
      masked[i] = clean[n];
    });
    blocks.push(block);
    block = [];
  };

  // Blanks an equation that starts on line `i` and goes on below it. Its `$$` starts the line, or ends
  // it and is then closed by a `$$` that starts one.
  const openMath = (i, quoteDepth) => {
    const rest = unquoted(masked[i], quoteDepth);
    const marks = mathMarks(rest);
    if (marks.length % 2 === 0) return null;
    unpaired = !unpaired;
    if (!unpaired) return null; // it closes a `$$` further up in the block
    const starts = rest.replace(LIST_MARKERS, "").trimStart().startsWith("$$");
    if (!starts && !rest.trimEnd().endsWith("$$")) return null;
    const close = mathClosing(lines, i + 1, quoteDepth, !starts);
    if (close) {
      const start = masked[i].length - rest.length + marks.at(-1);
      masked[i] = masked[i].slice(0, start) + blank(masked[i].slice(start));
      flush();
    }
    return close;
  };

  for (let i = front; i < lines.length; i++) {
    if (math) {
      if (i < math.line) {
        masked[i] = blank(lines[i]);
      } else {
        masked[i] = blank(lines[i].slice(0, math.end)) + lines[i].slice(math.end);
        block.push(i);
        math = openMath(i, depth);
        canIndent = false;
      }
      continue;
    }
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
    math = openMath(i, quoteDepth);
    if (heading) flush();
    canIndent = heading;
  }
  flush();
  return { lines, masked, front, blocks };
}

// The display text after `|` may hold single brackets.
const WIKILINK = /(!?)\[\[([^[\]\n|]+(?:\|(?:[^[\]\n]|\[[^[\]\n]*\])*)?)\]\]/g;
// The destination of a Markdown link: in angle brackets, or without spaces and with balanced
// parentheses. Written so that a long destination does not use up the regex stack.
const DESTINATION =
  /\(\s*(<[^<>\n]*>|(?=[^\s)])[^()\s\\]*(?:(?:\\\S|\([^()\s]*(?:\([^()\s]*\)[^()\s]*)*\))[^()\s\\]*)*)(?:\s+(?:"[^"]*"|'[^']*'|\([^()]*\)))?\s*\)/y;
const SCHEME = /^([a-z][a-z0-9+.-]+):(?!\s)/i;
// An address with a scheme is ignored before its destination, which may be megabytes, is read.
const IGNORED = /\(\s*<?(?!file:)[a-z][a-z0-9+.-]+:(?!\s)/iy;

const matchAt = (pattern, text, index) => {
  pattern.lastIndex = index;
  return pattern.exec(text);
};

const split = (target) => {
  const hash = target.indexOf("#");
  return hash === -1 ? [target.trim(), null] : [target.slice(0, hash).trim(), target.slice(hash + 1).trim() || null];
};

function link(text, written, embed, markdown) {
  // Backslash escapes and `&amp;` in a Markdown destination stand for the characters themselves.
  const address = markdown ? written.replace(/\\([!-/:-@[-`{-~])/g, "$1").replaceAll("&amp;", "&") : written;
  const scheme = markdown ? SCHEME.exec(address)?.[1].toLowerCase() : undefined;
  if (markdown && ((scheme && scheme !== "file") || address.startsWith("//"))) return null;
  const [target, place] = split(address);
  if (!target && place === null) return null;
  return { text, target, place, embed, markdown, outside: scheme === "file" };
}

/** The `[` that each `]` ends, both by position. */
function brackets(text) {
  const open = [];
  const pairs = new Map();
  for (let i = 0; i < text.length; i++) {
    if ((text[i] !== "[" && text[i] !== "]") || escaped(text, i)) continue;
    if (text[i] === "[") open.push(i);
    else if (open.length > 0) pairs.set(i, open.pop());
  }
  return pairs;
}

// The links of one block of lines, each with the position it starts at.
function linksInBlock(original, masked) {
  const links = [];
  const rest = masked.replace(WIKILINK, (whole, bang, _inner, index) => {
    const bracket = index + bang.length;
    if (escaped(masked, bracket)) return whole;
    const embed = bang !== "" && !escaped(masked, index);
    const start = embed ? index : bracket;
    const inner = original.slice(bracket + 2, index + whole.length - 2);
    const address = inner.split(/\\?\|/)[0];
    links.push({ start, ...link(original.slice(start, index + whole.length), address, embed, false) });
    return blank(whole);
  });
  const pairs = brackets(rest);
  for (let close = rest.indexOf("]("); close !== -1; close = rest.indexOf("](", close + 1)) {
    const open = pairs.get(close);
    if (open === undefined || matchAt(IGNORED, rest, close + 1)) continue;
    const destination = matchAt(DESTINATION, rest, close + 1);
    if (!destination) continue;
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
  const { lines, masked, blocks } = read(text);
  return blocks.flatMap((block) => {
    const join = (from) => block.map((i) => from[i]).join("\n");
    const original = join(lines);
    let line = block[0] + 1;
    let counted = 0;
    return linksInBlock(original, join(masked)).map(({ start, ...found }) => {
      for (; counted < start; counted++) if (original[counted] === "\n") line++;
      return { line, ...found };
    });
  });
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
