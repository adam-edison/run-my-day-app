import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { localPlugin } from '../../src/eslint-rules/local-plugin';

const linter = new Linter();

function listBooleanNameMessages(code: string): string[] {
  const config: Linter.Config = {
    languageOptions: { parser: tseslint.parser },
    plugins: { local: localPlugin },
    rules: { 'local/require-boolean-function-name': 'error' },
  };
  const messages = linter.verify(code, config);
  return messages.map(message => message.message);
}

describe('local/require-boolean-function-name', () => {
  describe('when a function returns true or false', () => {
    it('reports each true or false return', () => {
      const message =
        'A function that returns true or false must have a name that starts with is or has.';
      const codes = [
        'function readOnline() { return status === "online"; }\n',
        'function readClosed() { return !open; }\n',
        'function readReady() { return true; }\n',
        'function findTrack() { return tracks.includes(track); }\n',
        'function checkPath() { return isEnvPath(path); }\n',
        'function readOnline() { return onlineManager.isOnline(); }\n',
        'function readBoth() { return count > 0 && size > 0; }\n',
        'const checkRows = () => rows.length > 0;\n',
        'class Folder { readOpen() { return !this.closed; } }\n',
        'function readState(): boolean { return state; }\n',
        'function isolateRepo() { return true; }\n',
      ];

      for (const code of codes) {
        const messages = listBooleanNameMessages(code);
        expect.soft(messages, code).toEqual([message]);
      }
    });

    it('reports a function once', () => {
      const code = 'function readReady() { if (a) { return true; } return false; }\n';
      const messages = listBooleanNameMessages(code);
      expect(messages).toHaveLength(1);
    });
  });

  describe('when the name starts with is or has', () => {
    it('reports nothing', () => {
      const codes = [
        'function isOnline() { return status === "online"; }\n',
        'const hasRows = () => rows.length > 0;\n',
        'class Folder { isOpen(): boolean { return !this.closed; } }\n',
      ];

      for (const code of codes) {
        const messages = listBooleanNameMessages(code);
        expect.soft(messages, code).toEqual([]);
      }
    });
  });

  describe('when a function returns another value', () => {
    it('reports nothing', () => {
      const codes = [
        'function readName() { return user.name; }\n',
        'function readValue() { return first || second; }\n',
        'function readValue() { return first ?? second; }\n',
        'function readFlag() { return flag; }\n',
        'function listFlags(): boolean[] { return []; }\n',
      ];

      for (const code of codes) {
        const messages = listBooleanNameMessages(code);
        expect.soft(messages, code).toEqual([]);
      }
    });
  });

  describe('with a callback that returns true or false', () => {
    it('reports nothing', () => {
      const codes = [
        'items.filter(item => item.size > 0);\n',
        'function listLarge() { return items.filter(item => { return item.size > 0; }); }\n',
      ];

      for (const code of codes) {
        const messages = listBooleanNameMessages(code);
        expect.soft(messages, code).toEqual([]);
      }
    });
  });
});
