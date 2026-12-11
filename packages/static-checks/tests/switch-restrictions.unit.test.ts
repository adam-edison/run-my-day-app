import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { localPlugin } from '../src/eslint-rules/local-plugin';
import { switchConfigs } from '../src/switch-restrictions';
import { createFileMessageLister } from './_fixtures/lint-results';

const listSwitchMessages = createFileMessageLister([
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parser: tseslint.parser },
    plugins: { local: localPlugin },
  },
  ...switchConfigs,
]);

describe('switchConfigs', () => {
  describe('when a file uses a switch statement', () => {
    it('reports the switch statement', () => {
      const code = "switch (code) {\n  case 'A':\n    run();\n}\n";

      const messages = listSwitchMessages(code, 'apps/client/src/task/task-api.client.ts');

      expect(messages).toEqual([
        'Use a Record lookup table for a mapping, ' +
          'or if statements when a branch needs the narrowed value.',
      ]);
    });
  });

  describe('when a file uses a lookup table', () => {
    it('reports nothing', () => {
      const code = "const reason = REASON_BY_CODE[code] ?? 'other';\n";

      const messages = listSwitchMessages(code, 'apps/client/src/task/task-api.client.ts');

      expect(messages).toEqual([]);
    });
  });
});
