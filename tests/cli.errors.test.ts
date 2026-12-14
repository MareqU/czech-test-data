// CLI errors and exit codes – docs/rules/cli.md section 5 (and the usage rules of sections 1, 2 and 4).
import { describe, expect, it } from 'vitest';
import { createDic } from '../src/dic/index.js';
import { run } from '../src/cli/run.js';

const GENERAL_HINT = "Run 'czech-test-data --help' for usage.";

function libraryMessage(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    if (error instanceof RangeError) return error.message;
  }
  throw new Error('the library did not throw a RangeError');
}

describe('usage errors exit 2 with stderr only', () => {
  const usage: readonly (readonly [string, string[]])[] = [
    ['unknown identifier', ['foo']],
    ['camelCase identifier (kebab-case only)', ['birthNumber']],
    ['unknown identifier in validate', ['validate', 'foo', '1']],
    ['validate without identifier', ['validate']],
    ['missing identifier', ['-n', '2']],
    ['unexpected positional argument', ['ico', 'extra']],
    ['unknown option', ['ico', '--bogus']],
    ['option without value', ['ico', '--count']],
    ['repeated option', ['ico', '--count', '1', '--count', '2']],
    ['count 0', ['ico', '--count', '0']],
    ['count above 10000', ['ico', '--count', '10001']],
    ['count not an integer', ['ico', '--count', '1.5']],
    ['count negative', ['ico', '--count', '-1']],
    ['count not a number', ['ico', '--count', 'abc']],
    ['seed negative', ['ico', '--seed', '-1']],
    ['seed above 2^32 - 1', ['ico', '--seed', '4294967296']],
    ['seed with a decimal point', ['ico', '--seed', '1.5']],
    ['seed in exponent notation', ['ico', '--seed', '1e3']],
    ['seed in hex', ['ico', '--seed', '0x10']],
    ['unknown format', ['ico', '--format', 'xml']],
    ['malformed reference date', ['ico', '--reference-date', 'yesterday']],
    ['unknown edge variant', ['ico', '--edge', 'nope']],
    ['unknown invalid variant', ['ico', '--invalid', 'nope']],
    ['--edge together with --invalid', ['ico', '--edge', 'all', '--invalid', 'all']],
    ['generator option the identifier does not have', ['ico', '--gender', 'male']],
    ['--with-prefix on phone', ['phone', '--with-prefix']],
    ['generator option with --edge', ['birth-number', '--gender', 'male', '--edge', 'all']],
    ['generator option with --invalid', ['phone', '--type', 'fixed', '--invalid', 'random']],
    ['validate with --count', ['validate', 'ico', '--count', '2', '00177041']],
    ['validate with --seed', ['validate', 'ico', '--seed', '2', '00177041']],
    ['validate with --edge', ['validate', 'ico', '--edge', 'all', '00177041']],
    ['validate with a generator option', ['validate', 'birth-number', '--gender', 'male', '1']],
    ['validate with no values (stdin not piped)', ['validate', 'ico']],
  ];

  it.each(usage)('%s', (_title, args) => {
    const { stdout, stderr, exitCode } = run(args);
    expect(exitCode).toBe(2);
    expect(stdout).toBe('');
    expect(stderr).toMatch(/^czech-test-data: .+\n/u);
    expect(stderr.endsWith('\n')).toBe(true);
    expect(stderr).not.toMatch(/\n\s+at /u);
    expect(stderr).toContain("Run 'czech-test-data");
  });

  it.each(['', '\n', '\r\n\r\n'])('validate with empty stdin %j', (stdin) => {
    const { stdout, exitCode } = run(['validate', 'ico'], stdin);
    expect(exitCode).toBe(2);
    expect(stdout).toBe('');
  });

  it.each(['--variant', '-x'])('reports unknown option %s with its own short message', (option) => {
    const { stderr, exitCode } = run(['ico', option]);
    expect(exitCode).toBe(2);
    expect(stderr).toContain(`unknown option ${option}\n`);
    expect(stderr).not.toContain('positional');
    expect(stderr).toContain("Run 'czech-test-data ico --help' for usage.");
  });

  it.each([
    [['ico', '--count', '-1'], '--count must be an integer from 1 to 10000'],
    [['ico', '-n', '-1'], '--count must be an integer from 1 to 10000'],
    [['ico', '--seed', '-5'], '--seed must be an integer from 0 to 4294967295'],
    [['ico', '-s', '-5'], '--seed must be an integer from 0 to 4294967295'],
  ])('negative number after %j gives the range error, not Node\'s "ambiguous"', (args, message) => {
    const { stderr, exitCode } = run(args);
    expect(exitCode).toBe(2);
    expect(stderr).toContain(`czech-test-data: ${message}\n`);
    expect(stderr).not.toContain('ambiguous');
  });

  it('says "missing identifier" for validate without an identifier', () => {
    const { stderr, exitCode } = run(['validate']);
    expect(exitCode).toBe(2);
    expect(stderr).toBe(`czech-test-data: missing identifier\n${GENERAL_HINT}\n`);
  });

  it('points to the general help when the identifier is unknown', () => {
    expect(run(['foo']).stderr).toContain(GENERAL_HINT);
  });

  it('points to the identifier help when the identifier is known', () => {
    expect(run(['birth-number', '--bogus']).stderr).toContain("Run 'czech-test-data birth-number --help' for usage.");
    expect(run(['ico', '--count', '0']).stderr).toContain("Run 'czech-test-data ico --help' for usage.");
  });
});

describe('library RangeError becomes an error line with exit 2 (section 2.2)', () => {
  it('prints the library message for an invalid option combination', () => {
    const message = libraryMessage(() => createDic({ seed: 1 })({ from: 'ico', gender: 'male' } as never));
    const { stdout, stderr, exitCode } = run(['dic', '--from', 'ico', '--gender', 'male', '-s', '1']);
    expect(exitCode).toBe(2);
    expect(stdout).toBe('');
    expect(stderr).toContain(`czech-test-data: ${message}`);
    expect(stderr).not.toMatch(/\n\s+at /u);
  });

  it.each([
    ['unknown bank code', ['bank-account', '--bank-code', 'ZZZZ']],
    ['malformed account for IBAN', ['iban', '--account', 'not-an-account']],
    ['bad birth date', ['birth-number', '--birth-date', '1990-02-31']],
    ['unknown --from', ['dic', '--from', 'passport']],
  ])('%s', (_title, args) => {
    const { stdout, stderr, exitCode } = run([...args, '-s', '1']);
    expect(exitCode).toBe(2);
    expect(stdout).toBe('');
    expect(stderr).toMatch(/^czech-test-data: .+\n/u);
  });

  it('prints nothing on stdout even when the error comes after earlier values (all generated first)', () => {
    expect(run(['bank-account', '-n', '5', '--bank-code', 'ZZZZ', '-s', '1']).stdout).toBe('');
  });
});

describe('--invalid futureDate past its range (issue #68)', () => {
  it.each(['2060-01-01', '2053-12-31'])('names --reference-date %s and the latest date', (date) => {
    const { stderr, exitCode } = run(['birth-number', '--invalid', 'futureDate', '--reference-date', date]);
    expect(exitCode).toBe(2);
    expect(stderr).toContain(
      `czech-test-data: --reference-date ${date} is on or after 2053-12-31, the latest date for --invalid futureDate\n`,
    );
    expect(stderr).toContain("Run 'czech-test-data birth-number --help' for usage.");
  });

  it('uses the last value of a repeated --reference-date', () => {
    const { stderr } = run(['birth-number', '--reference-date=2000-01-01', '--reference-date', '1940-01-01']);
    expect(stderr).toContain('--reference-date 1940-01-01 is before 1954-01-01');
  });
});

describe('--reference-date errors use the CLI option name (issue #68)', () => {
  const HINT = "Run 'czech-test-data birth-number --help' for usage.";

  it('names --reference-date for an invalid calendar date', () => {
    const { stderr, exitCode } = run(['birth-number', '--reference-date', '2026-02-30']);
    expect(exitCode).toBe(2);
    expect(stderr).toContain(
      'czech-test-data: --reference-date must be a calendar date written as YYYY-MM-DD, got "2026-02-30"\n',
    );
    expect(stderr).toContain(HINT);
  });

  it.each([
    [['--reference-date', '1940-01-01'], '1954-01-01'],
    [['--reference-date', '1870-01-01'], '1954-01-01'],
    [['--edge', 'month+20', '--reference-date', '2000-01-01'], '2004-04-01'],
  ])('explains an empty range for %j', (args, earliest) => {
    const date = args[args.indexOf('--reference-date') + 1] ?? '';
    const { stderr, exitCode } = run(['birth-number', ...args]);
    expect(exitCode).toBe(2);
    expect(stderr).toContain(
      `czech-test-data: --reference-date ${date} is before ${earliest}, the earliest birth date this generator can produce\n`,
    );
    expect(stderr).toContain(HINT);
  });
});
