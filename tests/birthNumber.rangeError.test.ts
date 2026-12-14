// The RangeError of a referenceDate that leaves a fixed date range empty carries the facts as data
// (`option`, `kind`, `earliest` / `latest`), so the CLI builds its message from them (issue #68).
import { describe, expect, it } from 'vitest';
import { createBirthNumber } from '../src/birthNumber/index.js';

function thrown(call: () => unknown): RangeError & Record<string, unknown> {
  try {
    call();
  } catch (error) {
    if (error instanceof RangeError) return error as RangeError & Record<string, unknown>;
  }
  throw new Error('expected a RangeError');
}

describe('birthNumber RangeError carries option and the range bound', () => {
  it('before the range: option, kind and earliest, message names both dates', () => {
    const error = thrown(() => createBirthNumber({ seed: 1, referenceDate: '1940-01-01' }).generate());
    expect(error).toMatchObject({ option: 'referenceDate', kind: 'beforeRange', earliest: '1954-01-01' });
    expect(error.message).toBe('referenceDate "1940-01-01": before 1954-01-01, the earliest date in range');
  });

  it('month+20 gives its own earliest date', () => {
    const error = thrown(() => createBirthNumber({ seed: 1, referenceDate: '2000-01-01' }).edge('month+20'));
    expect(error).toMatchObject({ option: 'referenceDate', kind: 'beforeRange', earliest: '2004-04-01' });
  });

  it('leapDay gives the first leap day as earliest', () => {
    const error = thrown(() => createBirthNumber({ seed: 1, referenceDate: '1900-01-01' }).edge('leapDay'));
    expect(error).toMatchObject({ option: 'referenceDate', kind: 'beforeRange', earliest: '1904-02-29' });
  });

  it.each(['2053-12-31', '2060-01-01'])('futureDate with referenceDate %s: option, kind and latest', (referenceDate) => {
    const error = thrown(() => createBirthNumber({ seed: 1, referenceDate }).invalid('futureDate'));
    expect(error).toMatchObject({ option: 'referenceDate', kind: 'afterRange', latest: '2053-12-31' });
    expect(error).not.toHaveProperty('earliest');
    expect(error.message).toBe(`referenceDate "${referenceDate}": on or after 2053-12-31, the latest date in range`);
  });

  it('an invalid calendar date has its own kind and no bound', () => {
    const error = thrown(() => createBirthNumber({ referenceDate: '2026-02-30' }));
    expect(error).toMatchObject({ option: 'referenceDate', kind: 'invalidDate' });
    expect(error).not.toHaveProperty('earliest');
    expect(error).not.toHaveProperty('latest');
  });

  it('futureDate still works the day before the range ends', () => {
    expect(() => createBirthNumber({ seed: 1, referenceDate: '2053-12-30' }).invalid('futureDate')).not.toThrow();
  });
});
