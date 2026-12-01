import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { localPlugin } from '../../src/eslint-rules/local-plugin';

const EMPTY_RETURN_MESSAGE =
  'Do not return null or undefined. Return an empty list, throw an error, or restructure the data.';

const linter = new Linter();

function listRestrictedSyntaxMessages(code: string): string[] {
  const config: Linter.Config = {
    languageOptions: { parser: tseslint.parser },
    plugins: { local: localPlugin },
    rules: { 'local/no-empty-returns': 'error' },
  };
  const messages = linter.verify(code, config);
  return messages.map(message => message.message);
}

describe('local/no-empty-returns', () => {
  describe('when a function returns null or undefined', () => {
    it('reports each empty return', () => {
      const codes = [
        'function find(): string | undefined {}\n',
        'async function find(): Promise<string | null> {}\n',
        'const find = (): null => value;\n',
        'interface Repository { find(): string | null; }\n',
        'class Repository { find(): undefined {} }\n',
        'function find() { return null; }\n',
        'function find() { return undefined; }\n',
      ];

      for (const code of codes) {
        const messages = listRestrictedSyntaxMessages(code);
        expect.soft(messages, code).toEqual([EMPTY_RETURN_MESSAGE]);
      }
    });
  });

  describe('when a function does not return null or undefined', () => {
    it('reports nothing', () => {
      const codes = [
        'function find(): string[] { return []; }\n',
        'function stop(): void { return; }\n',
        'function find(value: string | undefined): string { return String(value); }\n',
        'function isEmpty(value: string | null): value is null { return value === null; }\n',
      ];

      for (const code of codes) {
        const messages = listRestrictedSyntaxMessages(code);
        expect.soft(messages, code).toEqual([]);
      }
    });
  });
});
