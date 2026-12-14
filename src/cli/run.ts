// CLI logic as a pure function (contract: cli.md sections 1, 5 and 7); src/cli.ts only does the I/O.
import pkg from '../../package.json' with { type: 'json' };
import { generate, validate } from './commands.js';
import type { CliResult } from './commands.js';
import { identifierHelp, topHelp } from './help.js';
import { UsageError, parse } from './parse.js';
import type { Parsed } from './parse.js';
import { IDENTIFIERS } from './table.js';
import type { CliIdentifier } from './table.js';

export type { CliResult };

function find(id: string | undefined): CliIdentifier | undefined {
  return IDENTIFIERS.find((entry) => entry.id === id);
}

// The identifier the arguments are about, for help and for the error hint. Raw positions on purpose: help must work
// without parsing (section 6), so options before the identifier (`-f json ico --help`) fall back to the general help.
function target(args: readonly string[]): CliIdentifier | undefined {
  return find(args[0] === 'validate' ? args[1] : args[0]);
}

function out(stdout: string): CliResult {
  return { stdout, stderr: '', exitCode: 0 };
}

function validateCommand(rest: readonly string[], parsed: Parsed, stdin: string | undefined): CliResult {
  const [id, ...values] = rest;
  const entry = find(id);
  if (entry === undefined) throw new UsageError(id === undefined ? 'missing identifier' : `unknown identifier: ${id}`);
  return validate(entry, values, parsed, stdin);
}

function generateCommand(command: string | undefined, rest: readonly string[], parsed: Parsed): CliResult {
  const entry = find(command);
  if (entry === undefined) throw new UsageError(command === undefined ? 'missing identifier' : `unknown identifier: ${command}`);
  if (rest.length > 0) throw new UsageError(`unexpected argument: ${rest[0] ?? ''}`);
  return generate(entry, parsed);
}

function dispatch(args: readonly string[], stdin: string | undefined): CliResult {
  if (args.includes('--help') || args.includes('-h')) {
    const entry = target(args);
    return out(entry === undefined ? topHelp() : identifierHelp(entry));
  }
  if (args.length === 0) return out(topHelp());
  const parsed = parse(args);
  if (parsed.given.has('version')) return out(`${pkg.version}\n`);
  const [command, ...rest] = parsed.positionals;
  return command === 'validate' ? validateCommand(rest, parsed, stdin) : generateCommand(command, rest, parsed);
}

// The library names `referenceDate`; a CLI user knows `--reference-date`. The message is built from the error's
// data (`option`, `earliest`), never by rewriting the library text (issue #68).
function cliMessage(error: RangeError, args: readonly string[]): string {
  const { option, earliest } = error as RangeError & { readonly option?: unknown; readonly earliest?: unknown };
  if (option !== 'referenceDate') return error.message;
  const flag = args.findIndex((arg) => arg === '--reference-date' || arg.startsWith('--reference-date='));
  const given = args[flag] ?? '';
  const date = given.includes('=') ? given.slice(given.indexOf('=') + 1) : (args[flag + 1] ?? '');
  return typeof earliest === 'string'
    ? `--reference-date ${date} is before ${earliest}, the earliest birth date this generator can produce`
    : `--reference-date must be a calendar date written as YYYY-MM-DD, got ${JSON.stringify(date)}`;
}

/**
 * Runs the CLI on `args` (without node and script) and returns what to print and the exit code:
 * 0 success, 1 `validate` found an invalid value, 2 usage error or a library `RangeError`.
 *
 * @param args - Command line arguments.
 * @param stdin - Whole piped input, `undefined` when stdin is not piped (a TTY).
 */
export function run(args: readonly string[], stdin?: string): CliResult {
  try {
    return dispatch(args, stdin);
  } catch (error) {
    if (!(error instanceof UsageError || error instanceof RangeError)) throw error;
    const entry = target(args);
    const message = error instanceof UsageError ? error.message : cliMessage(error, args);
    const hint = `Run 'czech-test-data${entry === undefined ? '' : ` ${entry.id}`} --help' for usage.`;
    return { stdout: '', stderr: `czech-test-data: ${message}\n${hint}\n`, exitCode: 2 };
  }
}

/**
 * Whether the bin must read stdin for `args`: only `validate <id>` without values and without a usage error
 * (help and version never do). Reuses {@link run}, so parsing and option rules stay in one place.
 *
 * @param args - Command line arguments.
 */
export function needsStdin(args: readonly string[]): boolean {
  if (args.includes('--help') || args.includes('-h')) return false;
  try {
    const parsed = parse(args);
    const [command, , ...values] = parsed.positionals;
    if (parsed.given.has('version') || command !== 'validate' || values.length > 0) return false;
    // A placeholder line runs the option checks of `validate` without waiting for real input.
    return run(args, 'x').exitCode !== 2;
  } catch {
    return false;
  }
}
