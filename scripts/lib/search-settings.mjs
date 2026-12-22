// The one generated `.qmd/index.yml`: what is indexed and with which models (vault-setup SAD §8).
// QMD runs only when the file on disk is identical to it, because a trusted local config can
// run shell hooks and read outside folders (SAD §11).
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const SETTINGS_PATH = ".qmd/index.yml";
// QMD looks for this name first, so its presence would bypass the checked file.
const SHADOWING_PATH = ".qmd/index.yaml";

export const COLLECTION = "vault";
export const COLLECTION_PATTERN = "**/*.md";
export const IGNORED_PATTERNS = ["_system/**", "attachments/**"];

// `file` and `bytes` describe the download in QMD's model cache (experiments/vault-setup).
export const MODELS = {
  embed: {
    uri: "hf:Qwen/Qwen3-Embedding-0.6B-GGUF/Qwen3-Embedding-0.6B-Q8_0.gguf",
    file: "hf_Qwen_Qwen3-Embedding-0.6B-Q8_0.gguf",
    bytes: 639150592,
  },
  rerank: {
    uri: "hf:ggml-org/Qwen3-Reranker-0.6B-Q8_0-GGUF/qwen3-reranker-0.6b-q8_0.gguf",
    file: "hf_ggml-org_qwen3-reranker-0.6b-q8_0.gguf",
    bytes: 639153184,
  },
  expand: {
    uri: "hf:tobil/qmd-query-expansion-1.7B-gguf/qmd-query-expansion-1.7B-q4_k_m.gguf",
    file: "hf_tobil_qmd-query-expansion-1.7B-q4_k_m.gguf",
    bytes: 1282438912,
  },
};

// Byte for byte as QMD 2.9.0 serialises it.
export const SEARCH_SETTINGS = `collections:
  ${COLLECTION}:
    path: .
    pattern: "${COLLECTION_PATTERN}"
    ignore:
${IGNORED_PATTERNS.map((pattern) => `      - ${pattern}`).join("\n")}
models:
  embed: ${MODELS.embed.uri}
  generate: ${MODELS.expand.uri}
  rerank: ${MODELS.rerank.uri}
`;

// Settings for `qmd pull`, which deletes a cached model whose version it cannot confirm, for example
// without a network. So one role names the model and the others a local file, which qmd only reads:
// it sees no other cached model and does not return to the one it has just downloaded.
export const pullSettings = (uri, placeholder) => `collections: {}
models:
  embed: ${uri}
  generate: ${JSON.stringify(placeholder)}
  rerank: ${JSON.stringify(placeholder)}
`;

const read = (vaultDir) => {
  try {
    return readFileSync(join(vaultDir, SETTINGS_PATH), "utf8");
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return null;
    throw error;
  }
};

/** @returns {"missing"|"identical"|"differs"|"shadowed"} */
export function settingsStatus(vaultDir) {
  if (existsSync(join(vaultDir, SHADOWING_PATH))) return "shadowed";
  const current = read(vaultDir);
  if (current === null) return "missing";
  return current === SEARCH_SETTINGS ? "identical" : "differs";
}

/** Lines a rewrite would remove (`- `) and add (`+ `), or null when there is nothing to show. */
export function diffSettings(vaultDir) {
  const current = read(vaultDir);
  if (current === null || current === SEARCH_SETTINGS) return null;
  const from = current.split("\n");
  const to = SEARCH_SETTINGS.split("\n");
  // Longest common subsequence, filled from the end so the walk below runs forwards.
  const common = Array.from({ length: from.length + 1 }, () => new Array(to.length + 1).fill(0));
  for (let i = from.length - 1; i >= 0; i--) {
    for (let j = to.length - 1; j >= 0; j--) {
      common[i][j] = from[i] === to[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
    }
  }
  const lines = [];
  let i = 0;
  let j = 0;
  while (i < from.length || j < to.length) {
    if (i < from.length && j < to.length && from[i] === to[j]) {
      i++;
      j++;
    } else if (j === to.length || (i < from.length && common[i + 1][j] >= common[i][j + 1])) {
      lines.push(`- ${from[i++]}`);
    } else {
      lines.push(`+ ${to[j++]}`);
    }
  }
  return lines.join("\n");
}

// Renaming over the old file replaces a symlink instead of writing through it.
export function writeSettings(vaultDir) {
  const path = join(vaultDir, SETTINGS_PATH);
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  try {
    writeFileSync(temporary, SEARCH_SETTINGS);
    renameSync(temporary, path);
  } finally {
    rmSync(temporary, { force: true });
  }
}
