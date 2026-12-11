import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { localPlugin } from '../src/eslint-rules/local-plugin';
import { nestedCallConfigs } from '../src/nested-call-restrictions';
import { createFileMessageLister } from './_fixtures/lint-results';

const listNestedCallMessages = createFileMessageLister([
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parser: tseslint.parser },
    plugins: { local: localPlugin },
  },
  ...nestedCallConfigs,
]);

describe('nestedCallConfigs', () => {
  describe('when a source file passes a call result straight into another call', () => {
    it('reports each nested call', () => {
      const message =
        'Store the call result in a named variable before passing it to another call.';
      const examples = [
        { code: 'init(toOptions(settings));\n', filePath: 'apps/server/src/sentry.client.ts' },
        { code: 'app.use(express.static(folder));\n', filePath: 'apps/server/src/web.ts' },
        { code: 'new URL(readPath(), origin);\n', filePath: 'apps/client/src/link.ts' },
        { code: 'save(this.toRow(task));\n', filePath: 'packages/core/src/task/task.ts' },
      ];

      for (const { code, filePath } of examples) {
        const messages = listNestedCallMessages(code, filePath);

        expect.soft(messages, code).toEqual([message]);
      }
    });
  });

  describe('when a source file uses an awaited result without naming it', () => {
    it('reports each awaited result', () => {
      const message = 'Store the awaited result in a named variable before using it.';
      const examples = [
        'async function run() { return toOutcome(await request); }\n',
        'async function run() { return { task: await create() }; }\n',
      ];

      for (const code of examples) {
        const messages = listNestedCallMessages(code, 'apps/client/src/run.ts');

        expect.soft(messages, code).toEqual([message]);
      }
    });
  });

  describe('when a source file names each call result or passes a bound method', () => {
    it('reports nothing', () => {
      const codes = [
        'const options = toOptions(settings);\ninit(options);\n',
        'app.use(this.handleRequest.bind(this));\n',
        'async function run() { const result = await request; return toOutcome(result); }\n',
      ];

      for (const code of codes) {
        const messages = listNestedCallMessages(code, 'apps/server/src/app.ts');

        expect.soft(messages, code).toEqual([]);
      }
    });
  });

  describe('when a schema, contract, container, or test file nests calls', () => {
    it('reports nothing', () => {
      const code = "const id = uuid('id').default(sql(text('gen_random_uuid()')));\n";
      const filePaths = [
        'apps/server/src/task/task.schema.ts',
        'packages/core/src/contract/task.contract.ts',
        'apps/server/src/app.container.ts',
        'apps/server/tests/task/task.unit.test.ts',
      ];

      for (const filePath of filePaths) {
        const messages = listNestedCallMessages(code, filePath);

        expect.soft(messages, filePath).toEqual([]);
      }
    });
  });
});
