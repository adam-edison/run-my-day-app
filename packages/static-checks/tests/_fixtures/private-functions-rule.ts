import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

export const ruleName = 'private-functions-below-exports';

export const ruleTester = new RuleTester({ languageOptions: { parser: tseslint.parser } });

export const createPrivateFunctionError = (name: string) => ({
  messageId: 'privateFunctionAboveExport',
  data: { name },
});
