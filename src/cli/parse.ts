// Argument parsing and the usage checks that belong to the CLI itself; values of generator options and
// reference dates are checked by the library (contract: cli.md section 2.2).
import { parseArgs } from 'node:util';
import { FORMATS } from './format.js';
import type { Format } from './format.js';

/** A usage error: reported with exit code 2 and a hint to the help. */
export class UsageError extends Error {}

const OPTIONS = {
  count: { type: 'string', short: 'n' },
  seed: { type: 'string', short: 's' },
  'reference-date': { type: 'string' },
  format: { type: 'string', short: 'f' },
  edge: { type: 'string' },
  invalid: { type: 'string' },
  gender: { type: 'string' },
  'birth-date': { type: 'string' },
  from: { type: 'string' },
  'bank-code': { type: 'string' },
  'with-prefix': { type: 'boolean' },
  account: { type: 'string' },
  type: { type: 'string' },
  distributor: { type: 'string' },
  help: { type: 'boolean', short: 'h' },
  version: { type: 'boolean', short: 'v' },
} as const;

/** Options every generation accepts; the rest are the identifier's generator options. */
export const GENERATE_COMMON = ['count', 'seed', 'reference-date', 'format', 'edge', 'invalid'];
/** Options `validate` accepts. */
export const VALIDATE_OPTIONS = ['reference-date', 'format'];

const MAX_COUNT = 10_000;
const MAX_SEED = 2 ** 32 - 1;

/** Parsed command line. */
export interface Parsed {
  readonly positionals: readonly string[];
  /** Every option given, by long name; boolean options have the value `true`. */
  readonly given: ReadonlyMap<string, string | true>;
}

const NUMERIC_LONG: Readonly<Record<string, string>> = { '--count': '--count', '-n': '--count', '--seed': '--seed', '-s': '--seed' };

// parseArgs takes a value starting with a dash only as `--name=value`; join `--count -1` that way so the
// value reaches our own range check instead of Node's "argument is ambiguous" message.
function joinNegativeNumbers(args: readonly string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? '';
    const next = args[i + 1];
    const long = NUMERIC_LONG[arg];
    if (arg === '--') {
      out.push(...args.slice(i));
      break;
    }
    if (long !== undefined && next !== undefined && /^-\d/u.test(next)) {
      out.push(`${long}=${next}`);
      i++;
    } else {
      out.push(arg);
    }
  }
  return out;
}

// Node's wording of parseArgs errors, said in the CLI's own words. The "unknown option" text ends with an
// unbalanced quote and a hint about positionals that does not apply here. "Ambiguous" means the next argument
// starts with a dash, which no valid value does, so it is a missing value.
function translate(message: string): string {
  const unknown = /^Unknown option '(.+?)'\. To specify a positional/u.exec(message);
  if (unknown) return `unknown option ${unknown[1] ?? ''}`;
  const value = /^Option '(?:-(\w)|(?:-\w, )?--([\w-]+))(?: <value>)?' (argument missing|argument is ambiguous|does not take an argument)/u.exec(message);
  if (!value) return message;
  // Node names the option as typed: a short one alone, so map it back to the long name.
  const long = value[2] ?? Object.entries(OPTIONS).find(([, o]) => 'short' in o && o.short === value[1])?.[0] ?? '';
  return `option --${long} ${value[3] === 'does not take an argument' ? 'takes no value' : 'needs a value'}`;
}

/** Parses arguments strictly; each option may be given at most once. */
export function parse(args: readonly string[]): Parsed {
  let result;
  try {
    result = parseArgs({ args: joinNegativeNumbers(args), options: OPTIONS, allowPositionals: true, strict: true, tokens: true });
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new UsageError(translate(error.message));
  }
  const given = new Map<string, string | true>();
  for (const token of result.tokens) {
    if (token.kind !== 'option') continue;
    if (given.has(token.name)) throw new UsageError(`option --${token.name} given more than once`);
    given.set(token.name, token.value ?? true);
  }
  return { positionals: result.positionals, given };
}

/** Rejects options the command does not take. */
export function allowOnly(parsed: Parsed, allowed: readonly string[], where: string): void {
  for (const name of parsed.given.keys()) {
    if (!allowed.includes(name)) throw new UsageError(`option --${name} is not available ${where}`);
  }
}

/** `--format`, default text. */
export function formatOf(parsed: Parsed): Format {
  const format = parsed.given.get('format') ?? 'text';
  if (typeof format === 'string' && FORMATS.includes(format)) return format as Format;
  throw new UsageError(`unknown format: ${String(format)} (use text, json or csv)`);
}

function integer(parsed: Parsed, name: string, min: number, max: number): number | undefined {
  const text = parsed.given.get(name);
  if (text === undefined) return undefined;
  const value = typeof text === 'string' && /^\d+$/u.test(text) ? Number(text) : Number.NaN;
  if (value >= min && value <= max) return value;
  throw new UsageError(`--${name} must be an integer from ${String(min)} to ${String(max)}`);
}

/** `--count`, default 1. */
export function countOf(parsed: Parsed): number {
  return integer(parsed, 'count', 1, MAX_COUNT) ?? 1;
}

/** `--seed`, undefined when not given. */
export function seedOf(parsed: Parsed): number | undefined {
  return integer(parsed, 'seed', 0, MAX_SEED);
}
