import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { localPlugin } from '../../src/eslint-rules/local-plugin';

const linter = new Linter();

function listAbbreviatedUnitMessages(code: string): string[] {
  const config: Linter.Config = {
    languageOptions: { parser: tseslint.parser },
    plugins: { local: localPlugin },
    rules: { 'local/no-abbreviated-units': 'error' },
  };
  const messages = linter.verify(code, config);
  return messages.map(message => message.message);
}

describe('local/no-abbreviated-units', () => {
  describe('when a declared name ends in an abbreviated unit', () => {
    it('reports each declared name', () => {
      const message =
        'Spell out the unit in the name, such as timeoutMilliseconds instead of timeoutMs.';
      const codes = [
        'const checkIntervalMs = 60_000;\n',
        'const SERVER_START_TIMEOUT_MS = 180_000;\n',
        'let maxFileSizeMb = 5;\n',
        'function waitSec() {}\n',
        'function wait(delayMins: number) {}\n',
        'function wait(delayHrs = 1) {}\n',
        'class CacheKb {}\n',
        'type DurationSec = number;\n',
        'interface TimeoutMin {}\n',
        'interface Track { durationMs: number; }\n',
        'class Track { durationSecs = 0; }\n',
        'enum Limit { UPLOAD_GB = 1 }\n',
      ];

      for (const code of codes) {
        const messages = listAbbreviatedUnitMessages(code);
        expect.soft(messages, code).toEqual([message]);
      }
    });
  });

  describe('when a name spells out the unit', () => {
    it('reports nothing', () => {
      const codes = [
        'const checkIntervalMilliseconds = 60_000;\n',
        'const SERVER_START_TIMEOUT_MILLISECONDS = 180_000;\n',
        'const items = [];\n',
        'const forms = [];\n',
        'function wait(delayMinutes: number) {}\n',
      ];

      for (const code of codes) {
        const messages = listAbbreviatedUnitMessages(code);
        expect.soft(messages, code).toEqual([]);
      }
    });
  });

  describe('when a name comes from a library', () => {
    it('reports nothing', () => {
      const codes = [
        "const cache = { strategy: 'network-first', networkTimeoutMs: 0 };\n",
        'const isOld = stat.mtimeMs < oldestTime;\n',
        'const { mtimeMs } = stat;\n',
        "import { timeoutMs } from 'library';\n",
      ];

      for (const code of codes) {
        const messages = listAbbreviatedUnitMessages(code);
        expect.soft(messages, code).toEqual([]);
      }
    });
  });
});
