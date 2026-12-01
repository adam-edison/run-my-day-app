import { RuleTester } from 'eslint';

import { createSelectorRule } from '../../src/eslint-rules/selector-rule';

const ruleTester = new RuleTester();

const selectorRule = createSelectorRule('Disallows debugger statements', [
  { selector: 'DebuggerStatement', message: 'Remove the debugger statement.' },
  { selector: 'DebuggerStatement', message: 'Debugger statements stop the test run.' },
  { selector: 'WithStatement', message: 'Remove the with statement.' },
]);

ruleTester.run('selector-rule', selectorRule, {
  valid: [
    {
      name: 'accepts code without a matching node',
      code: 'start();',
    },
  ],
  invalid: [
    {
      name: 'reports each message for a shared selector',
      code: 'debugger;',
      errors: [
        { message: 'Remove the debugger statement.' },
        { message: 'Debugger statements stop the test run.' },
      ],
    },
    {
      name: 'reports the message for a second selector',
      code: 'with (settings) { start(); }',
      languageOptions: { sourceType: 'script' },
      errors: [{ message: 'Remove the with statement.' }],
    },
  ],
});
