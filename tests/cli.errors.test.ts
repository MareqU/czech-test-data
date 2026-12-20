// CLI errors and exit codes – docs/rules/cli.md section 5 (and the usage rules of sections 1, 2 and 4).
import { describe, expect, it } from 'vitest';
import { createDic } from '../src/dic/index.js';
import { run } from '../src/cli/run.js';
import { IDENTIFIERS, REFERENCE_DATE, SEED } from './support/cli.js';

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
    [['ico', '-n', '2', '--edge'], 'option --edge needs a value', 'ico'],
    [['ico', '-s'], 'option --seed needs a value', 'ico'],
    [['ico', '--count', '--seed', '1'], 'option --count needs a value', 'ico'],
    [['ico', '-f', '-j'], 'option --format needs a value', 'ico'],
    [['bank-account', '--with-prefix=1'], 'option --with-prefix takes no value', 'bank-account'],
  ])('reports %j in the CLI own words', (args, message, id) => {
    const { stdout, stderr, exitCode } = run(args);
    expect(exitCode).toBe(2);
    expect(stdout).toBe('');
    const lines = stderr.split('\n');
    expect(lines[0]).toBe(`czech-test-data: ${message}`);
    expect(lines[1]).toBe(`Run 'czech-test-data ${id} --help' for usage.`);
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

describe('unknown --edge / --invalid variant is checked by the CLI itself (section 2.1)', () => {
  const HINT = (id: string): string => `Run 'czech-test-data ${id} --help' for usage.`;
  const expectUsageError = (args: string[], id: string, message: string): void => {
    const { stdout, stderr, exitCode } = run(args);
    expect(exitCode).toBe(2);
    expect(stdout).toBe('');
    const lines = stderr.split('\n');
    expect(lines[0]).toBe(`czech-test-data: ${message}`);
    expect(lines[1]).toBe(HINT(id));
  };

  it.each([
    [
      ['ico', '--edge', 'nope'],
      'ico',
      'unknown edge variant: nope (use leadingZeros, checkDigitZero, checkDigitOne, all or random)',
    ],
    [
      ['ico', '--invalid', 'nope'],
      'ico',
      'unknown invalid variant: nope (use badChecksum, wrongLength, letters, all or random)',
    ],
    [
      ['birth-number', '--edge', 'nope'],
      'birth-number',
      'unknown edge variant: nope (use pre1954, mod11Exception, month+20, month+70, leapDay, withoutSlash, all or random)',
    ],
  ])('%j', (args, id, message) => {
    expectUsageError(args, id, message);
  });

  it.each(IDENTIFIERS.flatMap((entry) => (['edge', 'invalid'] as const).map((kind) => [entry, kind] as const)))(
    'lists the generator variants of $id for --%s',
    (entry, kind) => {
      const generator = entry.create({ seed: SEED, referenceDate: REFERENCE_DATE });
      const names = kind === 'edge' ? generator.edgeVariants : generator.invalidVariants;
      expectUsageError(
        [entry.id, `--${kind}`, 'nope'],
        entry.id,
        `unknown ${kind} variant: nope (use ${names.join(', ')}, all or random)`,
      );
    },
  );

  it.each(['toString', '__proto__'])('treats the inherited name %s as unknown', (name) => {
    expectUsageError(
      ['ico', '--edge', name],
      'ico',
      `unknown edge variant: ${name} (use leadingZeros, checkDigitZero, checkDigitOne, all or random)`,
    );
  });

  it('still reports a bad --format first', () => {
    expectUsageError(['ico', '--edge', 'nope', '--format', 'xml'], 'ico', 'unknown format: xml (use text, json or csv)');
  });

  it('reports an unknown variant before a --reference-date outside the range', () => {
    expectUsageError(
      ['birth-number', '--edge', 'nope', '--reference-date', '1900-01-01'],
      'birth-number',
      'unknown edge variant: nope (use pre1954, mod11Exception, month+20, month+70, leapDay, withoutSlash, all or random)',
    );
  });
});
