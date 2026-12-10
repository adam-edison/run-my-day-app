import dedent from 'dedent';
import { RuleTester } from 'eslint';

import noCodeInDescribeBody from '../../src/eslint-rules/no-code-in-describe-body';
import { createLocatedErrorBuilder } from '../_fixtures/rule-errors';

const ruleTester = new RuleTester();

const createCodeInDescribeError = createLocatedErrorBuilder('codeInDescribe');

ruleTester.run('no-code-in-describe-body', noCodeInDescribeBody, {
  valid: [
    {
      name: 'accepts it calls in a describe body',
      code: dedent`
        describe('sample', () => {
          it('first', () => {});
          it.each([1])('second %i', value => {});
        });
      `,
    },
    {
      name: 'accepts a nested describe',
      code: dedent`
        describe('sample', () => {
          describe.each([1])('when %i', value => {
            it('first', () => {});
          });
        });
      `,
    },
    {
      name: 'accepts a hook at the top level of the file',
      code: dedent`
        beforeAll(() => {});

        describe('sample', () => {
          it('first', () => {});
        });
      `,
    },
    {
      name: 'accepts setup code inside an it callback',
      code: dedent`
        describe('sample', () => {
          it('first', () => {
            const value = 1;
          });
        });
      `,
    },
  ],
  invalid: [
    {
      name: 'reports a hook in a describe body',
      code: dedent`
        describe('sample', () => {
          beforeEach(() => {});
          it('first', () => {});
        });
      `,
      errors: [createCodeInDescribeError({ line: 2, column: 3 })],
    },
    {
      name: 'reports a variable in a describe body',
      code: dedent`
        describe('sample', () => {
          const value = 1;
          it('first', () => {});
        });
      `,
      errors: [createCodeInDescribeError({ line: 2, column: 3 })],
    },
    {
      name: 'reports a function in a describe body',
      code: dedent`
        describe('sample', function () {
          function createValue() {}
          it('first', () => {});
        });
      `,
      errors: [createCodeInDescribeError({ line: 2, column: 3 })],
    },
    {
      name: 'reports code in a describe.each body',
      code: dedent`
        describe.each([1])('when %i', value => {
          setUp(value);
          it('first', () => {});
        });
      `,
      errors: [createCodeInDescribeError({ line: 2, column: 3 })],
    },
    {
      name: 'reports code in a nested describe body',
      code: dedent`
        describe('sample', () => {
          describe('when ready', () => {
            afterEach(() => {});
          });
        });
      `,
      errors: [createCodeInDescribeError({ line: 3, column: 5 })],
    },
    {
      name: 'reports a call in an expression body',
      code: "describe('sample', () => setUp());",
      errors: [createCodeInDescribeError({ line: 1, column: 26 })],
    },
    {
      name: 'reports a test call in a describe body',
      code: dedent`
        describe('sample', () => {
          test('first', () => {});
        });
      `,
      errors: [createCodeInDescribeError({ line: 2, column: 3 })],
    },
  ],
});
