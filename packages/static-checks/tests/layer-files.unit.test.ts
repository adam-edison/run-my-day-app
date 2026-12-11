import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { localPlugin } from '../src/eslint-rules/local-plugin';
import { layerFileConfigs } from '../src/layer-files';
import { createFileMessageLister } from './_fixtures/lint-results';

const listLayerFileMessages = createFileMessageLister([
  {
    files: ['**/*.ts'],
    languageOptions: { parser: tseslint.parser },
    plugins: { local: localPlugin },
  },
  ...layerFileConfigs,
]);

describe('layerFileConfigs', () => {
  describe('when a server file has no layer suffix', () => {
    it('reports the missing suffix', () => {
      const messages = listLayerFileMessages(
        'export {};\n',
        'apps/server/src/backup/hourly-backup.ts'
      );
      expect(messages).toEqual([expect.stringMatching(/^End the file name in one of these/)]);
    });
  });

  describe('when a server file has a layer suffix', () => {
    it('reports nothing', () => {
      const messages = listLayerFileMessages('export {};\n', 'apps/server/src/app.config.ts');
      expect(messages).toEqual([]);
    });
  });

  describe('when a program in apps/server/bin has no .script.ts suffix', () => {
    it('reports the missing suffix', () => {
      const messages = listLayerFileMessages('export {};\n', 'apps/server/bin/migrate.ts');
      expect(messages).toEqual(['End the file name in one of these layer suffixes: .script.ts.']);
    });
  });

  describe('when a domain file has an error class', () => {
    it('asks to move the class to .error.ts', () => {
      const code = 'export class BackupOverdueError extends Error {}\n';

      const messages = listLayerFileMessages(code, 'apps/server/src/backup/backup.domain.ts');
      expect(messages).toEqual(['Move the error class to the error file of the feature.']);
    });
  });

  describe('when an error file has error classes', () => {
    it('reports nothing', () => {
      const code =
        'export class BackupError extends Error {}\nexport ' +
        'class BackupOverdueError extends BackupError {}\n';

      const messages = listLayerFileMessages(code, 'apps/server/src/backup/backup.error.ts');
      expect(messages).toEqual([]);
    });
  });
});
