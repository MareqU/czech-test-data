// CLI and library errors for a `--reference-date` that leaves a birth-number range empty – issue #68,
// docs/rules/cli.md sections 2.2 and 5.
import { describe, expect, it } from 'vitest';
import { createBirthNumber } from '../src/birthNumber/index.js';
import { run } from '../src/cli/run.js';

const HINT = "Run 'czech-test-data birth-number --help' for usage.";

function thrown(action: () => unknown): RangeError {
  try {
    action();
  } catch (error) {
    if (error instanceof RangeError) return error;
  }
  throw new Error('expected a RangeError');
}

const before = (date: string, earliest: string): string =>
  `--reference-date ${date} is before ${earliest}, the earliest birth date this generator can produce`;
const after = (date: string): string =>
  `--reference-date ${date} is on or after 2053-12-31, the latest date for --invalid futureDate`;

describe('CLI names the flag, not the library option (issue #68)', () => {
  it.each<[string, string[], string]>([
    ['an impossible date', ['--reference-date', '2026-02-30'], '--reference-date must be a calendar date written as YYYY-MM-DD, got "2026-02-30"'],
    ['before the default range', ['--reference-date', '1940-01-01'], before('1940-01-01', '1954-01-01')],
    ['before the default range (1870)', ['--reference-date', '1870-01-01'], before('1870-01-01', '1954-01-01')],
    ['the = form', ['--reference-date=1940-01-01'], before('1940-01-01', '1954-01-01')],
    ['invalid variant', ['--invalid', 'badChecksum', '--reference-date', '1940-01-01'], before('1940-01-01', '1954-01-01')],
    ['mod11Exception', ['--edge', 'mod11Exception', '--reference-date', '1940-01-01'], before('1940-01-01', '1954-01-01')],
    ['month+20', ['--edge', 'month+20', '--reference-date', '2000-01-01'], before('2000-01-01', '2004-04-01')],
    ['month+70', ['--edge', 'month+70', '--reference-date', '2000-01-01'], before('2000-01-01', '2004-04-01')],
    ['pre1954', ['--edge', 'pre1954', '--reference-date', '1870-01-01'], before('1870-01-01', '1900-01-01')],
    ['leapDay', ['--edge', 'leapDay', '--reference-date', '1900-01-01'], before('1900-01-01', '1904-02-29')],
    ['futureDate after the range', ['--invalid', 'futureDate', '--reference-date', '2060-01-01'], after('2060-01-01')],
    ['futureDate on the last day', ['--invalid', 'futureDate', '--reference-date', '2053-12-31'], after('2053-12-31')],
  ])('%s', (_title, args, message) => {
    const { stdout, stderr, exitCode } = run(['birth-number', ...args, '-s', '1']);
    expect(exitCode).toBe(2);
    expect(stdout).toBe('');
    expect(stderr).toBe(`czech-test-data: ${message}\n${HINT}\n`);
  });
});

describe('library RangeError carries the facts as data (issue #68)', () => {
  it('names the date and the start of the range, with option and earliest', () => {
    const error = thrown(() => createBirthNumber({ seed: 1, referenceDate: '1940-01-01' })());
    expect(error.message).toBe('referenceDate "1940-01-01": before 1954-01-01, the earliest date in range');
    expect(error['option' as keyof RangeError]).toBe('referenceDate');
    expect(error['earliest' as keyof RangeError]).toBe('1954-01-01');
  });

  it('uses the range of the variant that was used', () => {
    const error = thrown(() => createBirthNumber({ seed: 1, referenceDate: '2000-01-01' }).edge('month+20'));
    expect(error.message).toBe('referenceDate "2000-01-01": before 2004-04-01, the earliest date in range');
    expect(error['earliest' as keyof RangeError]).toBe('2004-04-01');
  });

  it.each(['2060-01-01', '2053-12-31'])('futureDate with %s has latest', (referenceDate) => {
    const error = thrown(() => createBirthNumber({ seed: 1, referenceDate }).invalid('futureDate'));
    expect(error.message).toBe(`referenceDate "${referenceDate}": on or after 2053-12-31, the latest date in range`);
    expect(error['option' as keyof RangeError]).toBe('referenceDate');
    expect(error['latest' as keyof RangeError]).toBe('2053-12-31');
  });

  it('marks an invalid date by option without earliest or latest', () => {
    const error = thrown(() => createBirthNumber({ seed: 1, referenceDate: '2026-02-30' }));
    expect(error['option' as keyof RangeError]).toBe('referenceDate');
    expect(error['earliest' as keyof RangeError]).toBeUndefined();
    expect(error['latest' as keyof RangeError]).toBeUndefined();
  });
});
