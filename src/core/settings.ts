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
 * A `RangeError` that also carries the facts as data, so callers (the CLI) need not parse the message.
 *
 * `option` is the library option at fault, e.g. `'referenceDate'`; `earliest` is set only for an empty date
 * range: the first date of the range, `YYYY-MM-DD`.
 */
export interface OptionRangeError extends RangeError {
  readonly option: string;
  readonly earliest?: string;
}

/** Builds an {@link OptionRangeError}; `earliest` is only set for an empty range. */
function optionRangeError(message: string, option: string, earliest?: string): OptionRangeError {
  return Object.assign(new RangeError(message), earliest === undefined ? { option } : { option, earliest });
}

/**
 * The error for a date range that `referenceDate` leaves empty. With `earliest` (the first date of the range)
 * the range lies after `referenceDate`; without it the range lies before it.
 */
export function referenceDateBeforeRange(referenceDate: string, earliest?: string): OptionRangeError {
  const reason = earliest === undefined ? 'leaves no date in range' : `before ${earliest}, the earliest date in range`;
  return optionRangeError(`referenceDate ${JSON.stringify(referenceDate)}: ${reason}`, 'referenceDate', earliest);
}

/**
 * Checks a `referenceDate` option, or defaults it to {@link todayUtc} when omitted.
 *
 * @throws RangeError naming `referenceDate` if it is not a real calendar date written as `YYYY-MM-DD`.
 */
export function resolveReferenceDate(referenceDate: string | undefined): string {
  if (referenceDate === undefined) {
    return todayUtc();
  }
  if (!isCalendarDate(referenceDate)) {
    throw optionRangeError(
      `referenceDate must be a calendar date written as YYYY-MM-DD, got ${JSON.stringify(referenceDate)}`,
      'referenceDate',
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
