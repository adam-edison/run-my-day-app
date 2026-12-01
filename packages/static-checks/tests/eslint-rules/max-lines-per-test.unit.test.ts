import dedent from 'dedent';
import { Linter, RuleTester } from 'eslint';
import { describe, expect, it } from 'vitest';

import maxLinesPerTest from '../../src/eslint-rules/max-lines-per-test';

const ruleName = 'max-lines-per-test';

const ruleTester = new RuleTester();

const linter = new Linter();

const createTooLongError = ({ lineCount, max }: { lineCount: number; max: number }) => ({
  messageId: 'tooLong',
  data: { lineCount: String(lineCount), max: String(max) },
  line: 1,
  column: 1,
});

function runRuleWithOptions(options: unknown[]): void {
  const config: Linter.Config = {
    plugins: { local: { rules: { [ruleName]: maxLinesPerTest } } },
    rules: { [`local/${ruleName}`]: ['error', ...options] },
  };
  linter.verify("it('sample', () => {});\n", config);
}

ruleTester.run(ruleName, maxLinesPerTest, {
  valid: [
    {
      name: 'accepts an it callback under 30 lines',
      options: [30],
      code: dedent`
        it('sample', () => {
          ${'call();\n'.repeat(27)}
        });
      `,
    },
    {
      name: 'accepts an it callback of exactly 30 lines',
      options: [30],
      code: dedent`
        it('sample', () => {
          ${'call();\n'.repeat(28)}
        });
      `,
    },
    {
      name: 'accepts an it callback under a custom limit',
      options: [5],
      code: dedent`
        it('sample', () => {
          ${'call();\n'.repeat(2)}
        });
      `,
    },
    {
      name: 'accepts an it callback at a custom limit',
      options: [5],
      code: dedent`
        it('sample', () => {
          ${'call();\n'.repeat(3)}
        });
      `,
    },
    {
      name: 'does not count blank lines or comments',
      options: [30],
      code: dedent`
        it('sample', () => {
          ${'call();\n\n// note\n/* note */\n'.repeat(28)}
        });
      `,
    },
    {
      name: 'does not check describe callbacks',
      options: [30],
      code: dedent`
        describe('sample', () => {
          ${'call();\n'.repeat(38)}
        });
      `,
    },
    {
      name: 'does not check test.describe callbacks',
      options: [30],
      code: dedent`
        test.describe('sample', () => {
          ${'call();\n'.repeat(38)}
        });
      `,
    },
    {
      name: 'does not check test.describe.serial callbacks',
      options: [30],
      code: dedent`
        test.describe.serial('sample', () => {
          ${'call();\n'.repeat(38)}
        });
      `,
    },
  ],
  invalid: [
    {
      name: 'reports an it callback of 31 lines',
      options: [30],
      code: dedent`
        it('sample', () => {
          ${'call();\n'.repeat(29)}
        });
      `,
      errors: [createTooLongError({ lineCount: 31, max: 30 })],
    },
    {
      name: 'reports a test callback over the limit',
      options: [30],
      code: dedent`
        test('sample', function () {
          ${'call();\n'.repeat(29)}
        });
      `,
      errors: [createTooLongError({ lineCount: 31, max: 30 })],
    },
    {
      name: 'reports an it.only callback over the limit',
      options: [30],
      code: dedent`
        it.only('sample', async () => {
          ${'call();\n'.repeat(29)}
        });
      `,
      errors: [createTooLongError({ lineCount: 31, max: 30 })],
    },
    {
      name: 'reports an it.each callback over the limit',
      options: [30],
      code: dedent`
        it.each([1])('sample %i', value => {
          ${'call();\n'.repeat(29)}
        });
      `,
      errors: [createTooLongError({ lineCount: 31, max: 30 })],
    },
    {
      name: 'reports the it line when the callback starts on a later line',
      options: [30],
      code: dedent`
        it(
          'sample',
          () => {
            ${'call();\n'.repeat(29)}
          }
        );
      `,
      errors: [createTooLongError({ lineCount: 31, max: 30 })],
    },
    {
      name: 'honors a custom limit',
      options: [5],
      code: dedent`
        it('sample', () => {
          ${'call();\n'.repeat(4)}
        });
      `,
      errors: [createTooLongError({ lineCount: 6, max: 5 })],
    },
  ],
});

describe('when the rule config does not have a limit', () => {
  it('rejects the rule config', () => {
    const runWithoutLimit = () => runRuleWithOptions([]);
    expect(runWithoutLimit).toThrow('Key "rules": Key "local/max-lines-per-test"');
  });
});

describe('when the limit is a whole positive integer', () => {
  it('accepts a limit of 1', () => {
    const runWithLimitOfOne = () => runRuleWithOptions([1]);
    expect(runWithLimitOfOne).not.toThrow();
  });

  it('accepts a limit of 2', () => {
    const runWithLimitOfTwo = () => runRuleWithOptions([2]);
    expect(runWithLimitOfTwo).not.toThrow();
  });
});

describe('when the limit is not a whole positive integer', () => {
  it('rejects a limit of 0', () => {
    const runWithZeroLimit = () => runRuleWithOptions([0]);
    expect(runWithZeroLimit).toThrow('Key "rules": Key "local/max-lines-per-test"');
  });

  it('rejects a negative limit', () => {
    const runWithNegativeLimit = () => runRuleWithOptions([-1]);
    expect(runWithNegativeLimit).toThrow('Key "rules": Key "local/max-lines-per-test"');
  });

  it('rejects a fractional limit', () => {
    const runWithFractionalLimit = () => runRuleWithOptions([2.5]);
    expect(runWithFractionalLimit).toThrow('Key "rules": Key "local/max-lines-per-test"');
  });

  it('rejects a limit in a string', () => {
    const runWithStringLimit = () => runRuleWithOptions(['30']);
    expect(runWithStringLimit).toThrow('Key "rules": Key "local/max-lines-per-test"');
  });
});
