// Settings resolution and the clock – docs/rules/core.md section 3 (amendment A1).
import { isCalendarDate } from './date.js';
import { assertSeed } from './random.js';
import type { Settings, SettingsOptions } from './types.js';

// src/ has no DOM or Node.js types; this is the one Web Crypto function the core uses
// (docs/rules/core.md section 3). It is a global in Node.js >= 19 and in browsers.
interface WebCrypto {
  getRandomValues(array: Uint8Array): Uint8Array;
}

function randomSeed(): number {
  // Looked up on every call, not at module load, and never Math.random (decision Q1).
  const { crypto } = globalThis as typeof globalThis & { readonly crypto: WebCrypto };
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0);
}

/**
 * The current date in UTC as `YYYY-MM-DD`.
 *
 * The only clock read in `src/` (docs/rules/core.md section 3). UTC, so the default reference date does
 * not depend on the machine's time zone (amendment A1).
 */
export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * A `RangeError` that names the option it is about as data, so a front end (the CLI) can build its own message
 * without parsing the text. Exactly one of `invalid`, `earliest` and `latest` is set for `referenceDate`.
 */
export interface OptionRangeError extends RangeError {
  /** The library option name, e.g. `'referenceDate'`. */
  readonly option: string;
  /** `true` when the value is not a calendar date `YYYY-MM-DD`. */
  readonly invalid?: true;
  /** The first date of the range that the option leaves empty (`YYYY-MM-DD`), when the option is before it. */
  readonly earliest?: string;
  /** The last date of the range that the option leaves empty (`YYYY-MM-DD`), when the option is on or after it. */
  readonly latest?: string;
}

/** Whether `error` is an {@link OptionRangeError}. */
export function isOptionRangeError(error: unknown): error is OptionRangeError {
  return error instanceof RangeError && typeof (error as Partial<OptionRangeError>).option === 'string';
}

/** What a `referenceDate` leaves empty: the range starts at `earliest`, or ends at `latest`. */
export type EmptyRange = { readonly referenceDate: string } & (
  | { readonly earliest: string; readonly latest?: never }
  | { readonly latest: string; readonly earliest?: never }
);

/**
 * The error for a date range that `referenceDate` leaves empty: it is before `earliest`, or on or after `latest`.
 * The facts are data for front ends (the CLI builds its own message from them).
 */
export function emptyRangeError({ referenceDate, ...bound }: EmptyRange): OptionRangeError {
  const text = bound.earliest === undefined ? `on or after ${bound.latest}, the latest` : `before ${bound.earliest}, the earliest`;
  return Object.assign(new RangeError(`referenceDate "${referenceDate}": ${text} date in range`), { option: 'referenceDate', ...bound });
}

/**
 * Checks a `referenceDate` option, or defaults it to {@link todayUtc} when omitted.
 *
 * @throws OptionRangeError naming `referenceDate` (`invalid: true`) if it is not a real calendar date written as `YYYY-MM-DD`.
 */
export function resolveReferenceDate(referenceDate: string | undefined): string {
  if (referenceDate === undefined) {
    return todayUtc();
  }
  if (!isCalendarDate(referenceDate)) {
    throw Object.assign(
      new RangeError(`referenceDate must be a calendar date written as YYYY-MM-DD, got ${JSON.stringify(referenceDate)}`),
      { option: 'referenceDate', invalid: true as const },
    );
  }
  return referenceDate;
}

/**
 * Resolves the options of `createCz` and every `create<Id>` into {@link Settings}: a missing seed comes
 * from `crypto.getRandomValues`, a missing reference date is today in UTC (docs/rules/core.md section 3).
 *
 * @param options - Optional `seed` and `referenceDate`.
 * @throws RangeError naming `seed` or `referenceDate` for an invalid value.
 */
export function resolveSettings(options: SettingsOptions = {}): Settings {
  const seed = options.seed ?? randomSeed();
  assertSeed(seed);
  return { seed, referenceDate: resolveReferenceDate(options.referenceDate) };
}
