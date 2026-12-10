import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

export const ruleName = 'private-functions-below-exports';

export const ruleTester = new RuleTester({ languageOptions: { parser: tseslint.parser } });

export function createPrivateFunctionError(name: string) {
  return {
    messageId: 'privateFunctionAboveExport',
    data: { name },
  };
}
