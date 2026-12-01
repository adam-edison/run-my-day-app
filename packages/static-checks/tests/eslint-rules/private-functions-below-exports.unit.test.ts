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
  valid: [
    {
      name: 'accepts a private function below the export',
      code: dedent`
        export function formatName(name: string): string {
          return trimName(name);
        }

        function trimName(name: string): string {
          return name.trim();
        }
      `,
    },
    {
      name: 'accepts a file without an export',
      code: dedent`
        function trimName(name: string): string {
          return name.trim();
        }

        trimName(' Ada ');
      `,
    },
    {
      name: 'accepts a private const above the export',
      code: dedent`
        const rule = { create: () => ({}) };

        export default rule;
      `,
    },
    {
      name: 'accepts a type and an interface above the export',
      code: dedent`
        type Name = string;

        interface Person {
          name: Name;
        }

        export const people: Person[] = [];
      `,
    },
    {
      name: 'accepts an arrow function read at load',
      code: dedent`
        const toUpperCase = (name: string): string => name.toUpperCase();

        export const names = ['ada'].map(toUpperCase);
      `,
    },
    {
      name: 'accepts a function in an export list',
      code: dedent`
        function trimName(name: string): string {
          return name.trim();
        }

        export { trimName };
      `,
    },
  ],
  invalid: [
    {
      name: 'moves a private function below the export',
      code: dedent`
        import { log } from './log';

        function trimName(name: string): string {
          return name.trim();
        }

        export function formatName(name: string): string {
          return trimName(name);
        }
      `,
      output: dedent`
        import { log } from './log';

        export function formatName(name: string): string {
          return trimName(name);
        }

        function trimName(name: string): string {
          return name.trim();
        }
      `,
      errors: [createPrivateFunctionError('trimName')],
    },
    {
      name: 'moves an arrow function const',
      code: dedent`
        const trimName = (name: string): string => name.trim();

        export function formatName(name: string): string {
          return trimName(name);
        }
      `,
      output: dedent`
        export function formatName(name: string): string {
          return trimName(name);
        }

        const trimName = (name: string): string => name.trim();
      `,
      errors: [createPrivateFunctionError('trimName')],
    },
    {
      name: 'moves the directive with the function',
      code: dedent`
        // eslint-disable-next-line max-params -- the reason
        function joinNames(first: string, second: string, third: string): string {
          return [first, second, third].join(' ');
        }

        export const joinName = joinNames;
      `,
      output: dedent`
        export const joinName = joinNames;

        // eslint-disable-next-line max-params -- the reason
        function joinNames(first: string, second: string, third: string): string {
          return [first, second, third].join(' ');
        }
      `,
      errors: [createPrivateFunctionError('joinNames')],
    },
    {
      name: 'moves each function in source order',
      code: dedent`
        function trimName(name: string): string {
          return name.trim();
        }

        export type Name = string;

        function capitalizeName(name: string): string {
          return name.toUpperCase();
        }

        export function formatName(name: Name): string {
          return capitalizeName(trimName(name));
        }
      `,
      output: dedent`
        export type Name = string;

        export function formatName(name: Name): string {
          return capitalizeName(trimName(name));
        }

        function trimName(name: string): string {
          return name.trim();
        }

        function capitalizeName(name: string): string {
          return name.toUpperCase();
        }
      `,
      errors: [
        createPrivateFunctionError('trimName'),
        createPrivateFunctionError('capitalizeName'),
      ],
    },
    {
      name: 'moves a function below a default export',
      code: dedent`
        function checkProgram(): void {}

        const rule = { create: () => ({ Program: checkProgram }) };

        export default rule;
      `,
      output: dedent`
        const rule = { create: () => ({ Program: checkProgram }) };

        export default rule;

        function checkProgram(): void {}
      `,
      errors: [createPrivateFunctionError('checkProgram')],
    },
  ],
});
