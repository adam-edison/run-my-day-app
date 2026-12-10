import dedent from 'dedent';
import { RuleTester } from 'eslint';

import noComments from '../../src/eslint-rules/no-comments';
import { createLocatedErrorBuilder } from '../_fixtures/rule-errors';

const ruleTester = new RuleTester();

const createCommentError = createLocatedErrorBuilder('comment');

ruleTester.run('no-comments', noComments, {
  valid: [
    {
      name: 'accepts an eslint-disable directive',
      code: dedent`
        // eslint-disable-next-line no-console -- the script prints a report
        console.log('report');
      `,
    },
    {
      name: 'accepts a TypeScript directive',
      code: dedent`
        // @ts-expect-error -- the value has no type
        const value = readValue();
      `,
    },
    {
      name: 'accepts a shebang line',
      code: dedent`
        #!/usr/bin/env tsx
        runCheck();
      `,
    },
    {
      name: 'accepts a step comment in an it body',
      code: dedent`
        it('first', () => {
          // Send two requests
          send();
        });
      `,
      options: [{ allowInTestBodies: true }],
    },
    {
      name: 'accepts a step comment in a test body',
      code: dedent`
        test('first', async () => {
          // Send two requests
          await send();
        });
      `,
      options: [{ allowInTestBodies: true }],
    },
    {
      name: 'accepts a step comment in an it.each body',
      code: dedent`
        it.each([1])('first %i', value => {
          // Send the value
          send(value);
        });
      `,
      options: [{ allowInTestBodies: true }],
    },
  ],
  invalid: [
    {
      name: 'reports a line comment',
      code: dedent`
        // Reads the port from the env file
        const port = readPort();
      `,
      errors: [createCommentError({ line: 1, column: 1 })],
    },
    {
      name: 'reports a block comment',
      code: dedent`
        /**
         * Reads the port from the env file
         */
        function readPort() {}
      `,
      errors: [createCommentError({ line: 1, column: 1 })],
    },
    {
      name: 'reports a comment after code on a line',
      code: 'const port = 3000; // the default port',
      errors: [createCommentError({ line: 1, column: 20 })],
    },
    {
      name: 'reports a test body comment by default',
      code: dedent`
        it('first', () => {
          // Send two requests
          send();
        });
      `,
      errors: [createCommentError({ line: 2, column: 3 })],
    },
    {
      name: 'reports a comment in a describe body',
      code: dedent`
        describe('sample', () => {
          // The tests share one database
          it('first', () => {});
        });
      `,
      options: [{ allowInTestBodies: true }],
      errors: [createCommentError({ line: 2, column: 3 })],
    },
    {
      name: 'reports a comment in a test helper',
      code: dedent`
        function createApp() {
          // Capture the log lines
          return buildApp();
        }
      `,
      options: [{ allowInTestBodies: true }],
      errors: [createCommentError({ line: 2, column: 3 })],
    },
    {
      name: 'reports a comment beside an it title',
      code: dedent`
        it('first' /* the first case */, () => {
          send();
        });
      `,
      options: [{ allowInTestBodies: true }],
      errors: [createCommentError({ line: 1, column: 12 })],
    },
  ],
});
