import dedent from 'dedent';
import { RuleTester } from 'eslint';

import requireDescribeCondition from '../../src/eslint-rules/require-describe-condition';

const ruleTester = new RuleTester();

const createMissingConditionError = ({ line, column }: { line: number; column: number }) => ({
  messageId: 'missingCondition',
  line,
  column,
});

ruleTester.run('require-describe-condition', requireDescribeCondition, {
  valid: [
    {
      name: 'accepts a title that starts with when',
      code: "describe('when the port is 0', () => {});",
    },
    {
      name: 'accepts a title that starts with with',
      code: "describe('with a port', () => {});",
    },
    {
      name: 'accepts a title that starts with without',
      code: "describe('without a port', () => {});",
    },
    {
      name: 'accepts a template literal condition title',
      code: 'describe(`when the port is ${port}`, () => {});',
    },
    {
      name: 'accepts a describe.each condition title',
      code: "describe.each([1])('when the port is %i', port => {});",
    },
    {
      name: 'accepts a top-level subject with only describe calls',
      code: dedent`
        describe('parseConfig', () => {
          describe('when the port is 0', () => {
            it('rejects the port', () => {});
          });
        });
      `,
    },
  ],
  invalid: [
    {
      name: 'reports a top-level subject that contains an it call',
      code: dedent`
        describe('parseConfig', () => {
          it('rejects the port', () => {});
        });
      `,
      errors: [createMissingConditionError({ line: 1, column: 1 })],
    },
    {
      name: 'reports a nested subject title',
      code: dedent`
        describe('parseConfig', () => {
          describe('port', () => {
            describe('when the port is 0', () => {});
          });
        });
      `,
      errors: [createMissingConditionError({ line: 2, column: 3 })],
    },
    {
      name: 'reports a first word that only begins with when',
      code: dedent`
        describe('whenever the port is 0', () => {
          it('rejects the port', () => {});
        });
      `,
      errors: [createMissingConditionError({ line: 1, column: 1 })],
    },
    {
      name: 'reports a describe.each subject that contains an it call',
      code: dedent`
        describe.each([1])('port %i', port => {
          it('rejects the port', () => {});
        });
      `,
      errors: [createMissingConditionError({ line: 1, column: 1 })],
    },
  ],
});
