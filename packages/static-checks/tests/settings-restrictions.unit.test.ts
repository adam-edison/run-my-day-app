import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { settingsRestrictionConfigs } from '../src/settings-restrictions';
import { createFileMessageLister } from './_fixtures/lint-results';

const settingsMessage = 'Read the setting from the config that app.config.ts builds from Varlock.';

const childProcessMessage = 'ChildProcessClient reads only PATH from process.env.';

const childProcessClientPath = 'apps/server/src/child-process/child-process.client.ts';

const listSettingsMessages = createFileMessageLister([
  { files: ['**/*.ts'], languageOptions: { parser: tseslint.parser } },
  ...settingsRestrictionConfigs,
]);

describe('settingsRestrictionConfigs', () => {
  describe('when a server file reads process.env', () => {
    it('reports each process.env read', () => {
      const code = 'const port = process.env.PORT;\n';
      const filePaths = [
        'apps/server/src/health/health.service.ts',
        'apps/server/src/main.script.ts',
        'apps/server/bin/maintain-database.script.ts',
      ];

      for (const filePath of filePaths) {
        const messages = listSettingsMessages(code, filePath);
        expect
          .soft(messages, filePath)
          .toEqual([`'process.env' is restricted from being used. ${settingsMessage}`]);
      }
    });
  });

  describe('when a server file imports the process module', () => {
    it('reports each process import', () => {
      const restricted = 'import is restricted from being used.';
      const importMessages = {
        "import { env } from 'node:process';\n": `'node:process' ${restricted} ${settingsMessage}`,
        "import nodeProcess from 'node:process';\n": `'node:process' ${restricted} ${settingsMessage}`,
        "import * as nodeProcess from 'node:process';\n": `'node:process' ${restricted} ${settingsMessage}`,
        "import nodeProcess from 'process';\n": `'process' ${restricted} ${settingsMessage}`,
      };
      const filePath = 'apps/server/src/health/health.service.ts';

      for (const [code, expectedMessage] of Object.entries(importMessages)) {
        const messages = listSettingsMessages(code, filePath);
        expect.soft(messages, code).toEqual([expectedMessage]);
      }
    });
  });

  describe('when a server file reads process through globalThis', () => {
    it('reports the globalThis.process read', () => {
      const code = 'const port = globalThis.process.env.PORT;\n';
      const filePath = 'apps/server/src/health/health.service.ts';
      const messages = listSettingsMessages(code, filePath);
      expect(messages).toEqual([
        `'globalThis.process' is restricted from being used. ${settingsMessage}`,
      ]);
    });
  });

  describe('when ChildProcessClient reads PATH from process.env', () => {
    it('reports nothing', () => {
      const code = 'const childEnv = { PATH: process.env.PATH };\n';
      const messages = listSettingsMessages(code, childProcessClientPath);
      expect(messages).toEqual([]);
    });
  });

  describe('when ChildProcessClient reads another process.env value', () => {
    it('reports each read', () => {
      const codes = [
        'const childEnv = { ...process.env };\n',
        'const secret = process.env.BETTER_AUTH_SECRET;\n',
        'const { env } = process;\n',
        "const secret = process['env'].BETTER_AUTH_SECRET;\n",
        "const PATH = 'BETTER_AUTH_SECRET';\nconst secret = process.env[PATH];\n",
        'const secret = globalThis.process.env.BETTER_AUTH_SECRET;\n',
        'const nodeProcess = process;\n',
      ];

      for (const code of codes) {
        const messages = listSettingsMessages(code, childProcessClientPath);
        expect.soft(messages, code).toEqual([childProcessMessage]);
      }
    });
  });

  describe('when a server test reads process.env', () => {
    it('reports nothing', () => {
      const code = 'const path = process.env.PATH;\n';
      const filePath = 'apps/server/tests/_fixtures/server-child.ts';
      const messages = listSettingsMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });
});
