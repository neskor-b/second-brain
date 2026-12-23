// Every vault command takes the chosen folder as an explicit absolute path (vault-setup SAD §8).
import { statSync } from "node:fs";
import { dirname, isAbsolute, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { CliError } from "./cli.mjs";
import { realPath } from "./vault-state.mjs";

const PLUGIN_ROOT = realPath(join(dirname(fileURLToPath(import.meta.url)), "..", ".."));

const refuse = (reason) => {
  throw new CliError(`vault.bad_path: ${reason}`);
};

/** The normalised path of a folder that may be used as a vault; it need not exist yet. */
export function vaultPath(path) {
  if (!isAbsolute(path)) refuse(`${path} is not an absolute path`);
  const vault = resolve(path);
  try {
    if (!statSync(vault).isDirectory()) refuse(`${vault} is not a folder`);
  } catch (error) {
    if (error.code === "ENOTDIR") refuse(`${vault} is under a file`);
    if (error.code !== "ENOENT") throw error;
  }
  const real = realPath(vault);
  if (real === PLUGIN_ROOT || real.startsWith(PLUGIN_ROOT + sep)) refuse(`${vault} is inside the plugin's own folder`);
  return vault;
}
