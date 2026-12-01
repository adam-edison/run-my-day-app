import dedent from 'dedent';
import { RuleTester } from 'eslint';

import noBlankLinesInShortFunctions from '../../src/eslint-rules/no-blank-lines-in-short-functions';

const ruleName = 'no-blank-lines-in-short-functions';

const ruleTester = new RuleTester();

ruleTester.run(ruleName, noBlankLinesInShortFunctions, {
  valid: [
    {
      name: 'accepts a tight two statement body',
      code: dedent`
        function sample() {
          const first = 1;
          return first;
        }
      `,
    },
    {
      name: 'bodies over the limit may keep blank lines',
      code: dedent`
        function sample() {
          const first = 1;
          const second = 2;
          const third = 3;

          return first + second + third;
        }
      `,
    },
    {
      name: 'accepts a blank line in a 5-line body with a custom limit of 4 lines',
      options: [4],
      code: dedent`
        function sample() {
          const first = 1;
          const second = 2;
          const third = 3;
          const fourth = 4;

          return first + second + third + fourth;
        }
      `,
    },
    {
      name: 'expression-only arrow bodies are skipped',
      code: dedent`
        const identity = value => value;
      `,
    },
  ],
  invalid: [
    {
      name: 'removes the lone blank line between two statements',
      code: dedent`
        function sample() {
          const first = 1;

          return first;
        }
      `,
      output: dedent`
        function sample() {
          const first = 1;
          return first;
        }
      `,
      errors: [{ messageId: 'unexpectedBlankLine' }],
    },
    {
      name: 'removes every blank line in a three-line body at exactly the limit',
      code: dedent`
        function sample() {
          const first = 1;

          const second = 2;

          return first + second;
        }
      `,
      output: dedent`
        function sample() {
          const first = 1;
          const second = 2;
          return first + second;
        }
      `,
      errors: [{ messageId: 'unexpectedBlankLine' }, { messageId: 'unexpectedBlankLine' }],
    },
    {
      name: 'flags block-bodied arrow functions',
      code: dedent`
        const sample = () => {
          const first = 1;

          return first;
        };
      `,
      output: dedent`
        const sample = () => {
          const first = 1;
          return first;
        };
      `,
      errors: [{ messageId: 'unexpectedBlankLine' }],
    },
    {
      name: 'removes a blank line in a 3-line body with a custom limit of 4 lines',
      options: [4],
      code: dedent`
        function sample() {
          const first = 1;

          const second = 2;
          return first + second;
        }
      `,
      output: dedent`
        function sample() {
          const first = 1;
          const second = 2;
          return first + second;
        }
      `,
      errors: [{ messageId: 'unexpectedBlankLine' }],
    },
    {
      name: 'removes a blank line in a 4-line body with a custom limit of 4 lines',
      options: [4],
      code: dedent`
        function sample() {
          const first = 1;
          const second = 2;

          const third = 3;
          return first + second + third;
        }
      `,
      output: dedent`
        function sample() {
          const first = 1;
          const second = 2;
          const third = 3;
          return first + second + third;
        }
      `,
      errors: [{ messageId: 'unexpectedBlankLine' }],
    },
  ],
});
