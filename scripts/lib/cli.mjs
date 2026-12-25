// Shared CLI conventions for helper scripts (architecture-map §Conventions → Error handling):
// machine output is JSON on stdout; human errors are one `second-brain: <message>` line on
// stderr with a non-zero exit.

export class CliError extends Error {
  constructor(message, exitCode = 1) {
    super(message);
    this.name = "CliError";
    this.exitCode = exitCode;
  }
}

export function printJson(value) {
  process.stdout.write(`${JSON.stringify(value)}\n`);
}

export function fail(message, exitCode = 1) {
  // A message may echo input that holds line breaks.
  process.stderr.write(`second-brain: ${message.replace(/[\r\n]+/g, " ")}\n`);
  process.exit(exitCode);
}

export async function runMain(main) {
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    if (error instanceof CliError) fail(error.message, error.exitCode);
    fail(error?.message ?? String(error));
  }
}
