import dedent from 'dedent';
import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

import privateFunctionsBelowExports from '../../src/eslint-rules/private-functions-below-exports';

const ruleName = 'private-functions-below-exports';

const ruleTester = new RuleTester({ languageOptions: { parser: tseslint.parser } });

const createPrivateFunctionError = (name: string) => ({
  messageId: 'privateFunctionAboveExport',
  data: { name },
});

ruleTester.run(ruleName, privateFunctionsBelowExports, {
  valid: [],
  invalid: [
    {
      name: 'moves the disable and enable comment pair with the function',
      code: dedent`
        /* eslint-disable no-restricted-syntax -- the reason */
        function findName(name: string): string | undefined {
          return name;
        }
        /* eslint-enable no-restricted-syntax */

        function trimName(name: string): string {
          return name.trim();
        }

        export const formatName = (name: string): string => trimName(name);
      `,
      output: dedent`
        export const formatName = (name: string): string => trimName(name);

        /* eslint-disable no-restricted-syntax -- the reason */
        function findName(name: string): string | undefined {
          return name;
        }
        /* eslint-enable no-restricted-syntax */

        function trimName(name: string): string {
          return name.trim();
        }
      `,
      errors: [createPrivateFunctionError('findName'), createPrivateFunctionError('trimName')],
    },
    {
      name: 'reports two functions in one comment pair without a fix',
      code: dedent`
        /* eslint-disable max-params -- the reason */
        function joinNames(first: string, second: string, third: string): string {
          return [first, second, third].join(' ');
        }

        function joinWords(first: string, second: string, third: string): string {
          return [first, second, third].join(' ');
        }
        /* eslint-enable max-params */

        export const joinName = joinNames;
      `,
      output: null,
      errors: [createPrivateFunctionError('joinNames'), createPrivateFunctionError('joinWords')],
    },
    {
      name: 'reports a function in a pair with an export without a fix',
      code: dedent`
        /* eslint-disable max-params -- the reason */
        function joinNames(first: string, second: string, third: string): string {
          return [first, second, third].join(' ');
        }

        export const joinName = joinNames;
        /* eslint-enable max-params */
      `,
      output: null,
      errors: [createPrivateFunctionError('joinNames')],
    },
  ],
});
