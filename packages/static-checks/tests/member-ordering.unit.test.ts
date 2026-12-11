import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { memberOrderingConfigs } from '../src/member-ordering';
import { createFileMessageLister } from './_fixtures/lint-results';

const listMemberOrderMessages = createFileMessageLister([
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parser: tseslint.parser },
    plugins: { '@typescript-eslint': tseslint.plugin },
  },
  ...memberOrderingConfigs,
]);

describe('memberOrderingConfigs', () => {
  it('accepts fields, a constructor, public methods and accessors, then private methods', () => {
    const code = `
      class Client {
        private readonly name = 'client';
        constructor() {}
        get label() { return this.name; }
        start() {}
        private stop() {}
        #reset() {}
      }
    `;

    const messages = listMemberOrderMessages(code, 'apps/client/src/client.ts');

    expect(messages).toEqual([]);
  });

  it('reports a public method that follows a private method in source and tests', () => {
    const code = 'class Client { #reset() {} start() {} }';
    const filePaths = [
      'apps/server/src/client.ts',
      'packages/core/src/client.ts',
      'apps/client/tests/_fixtures/client.ts',
      'packages/core/tests/client.unit.test.ts',
      'tools/tests/client.boundary.test.ts',
      'e2e/_fixtures/client.ts',
    ];

    for (const filePath of filePaths) {
      const messages = listMemberOrderMessages(code, filePath);

      expect
        .soft(messages, filePath)
        .toEqual([expect.stringMatching(/^Member start should be declared before /)]);
    }
  });

  it('reports a field after the constructor and a getter before it in a class expression', () => {
    const code = 'const Client = class { get label() {} constructor() {} name = "client"; };';

    const messages = listMemberOrderMessages(code, 'apps/client/src/client.ts');

    expect(messages).toEqual([
      expect.stringMatching(/^Member constructor should be declared before /),
      expect.stringMatching(/^Member name should be declared before /),
    ]);
  });
});
