import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { repositoryTestConfigs } from '../src/repository-test-restrictions';

const linter = new Linter({ cwd: '/repo' });

function listRepositoryTestMessages(code: string, filePath: string): string[] {
  const configs: Linter.Config[] = [
    { files: ['**/*.ts'], languageOptions: { parser: tseslint.parser } },
    ...repositoryTestConfigs,
  ];
  const messages = linter.verify(code, configs, `/repo/${filePath}`);
  return messages.map(message => message.message);
}

describe('repositoryTestConfigs', () => {
  describe('when a repository test imports drizzle-orm', () => {
    it('reports the drizzle-orm import', () => {
      const code = "import { sql } from 'drizzle-orm';\n";
      const filePath = 'apps/server/tests/health/health.repository.boundary.test.ts';
      const messages = listRepositoryTestMessages(code, filePath);
      const restricted = 'import is restricted from being used by a pattern.';
      expect(messages).toEqual([
        `'drizzle-orm' ${restricted} A repository test calls repository methods only.`,
      ]);
    });
  });

  describe('when a repository test imports a schema file', () => {
    it('reports the schema import', () => {
      const code = "import { userSettings } from '../../src/database/app-schema';\n";
      const filePath = 'apps/server/tests/setting/setting.repository.boundary.test.ts';
      const messages = listRepositoryTestMessages(code, filePath);
      const restricted = 'import is restricted from being used by a pattern.';
      expect(messages).toEqual([
        `'../../src/database/app-schema' ${restricted} A repository test calls repository methods only.`,
      ]);
    });
  });

  describe('when a repository test imports the database client', () => {
    it('reports nothing', () => {
      const code = "import type { DatabaseClient } from '../../src/database/database.client';\n";
      const filePath = 'apps/server/tests/user/user.repository.boundary.test.ts';
      const messages = listRepositoryTestMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when a repository test imports a database fixture', () => {
    it('reports nothing', () => {
      const code = "import { createTestDatabase } from '../_fixtures/database/test-database';\n";
      const filePath = 'apps/server/tests/user/user.repository.boundary.test.ts';
      const messages = listRepositoryTestMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when a repository test reads the database property', () => {
    it('reports the property read', () => {
      const code = 'await databaseClient.database.execute(query);\n';
      const filePath = 'apps/server/tests/user/user.repository.boundary.test.ts';
      const messages = listRepositoryTestMessages(code, filePath);
      const restricted = "'database' is restricted from being used.";
      expect(messages).toEqual([`${restricted} A repository test calls repository methods only.`]);
    });
  });

  describe('when a repository test destructures the database property', () => {
    it('reports the destructured property', () => {
      const code = 'const { database } = databaseClient;\n';
      const filePath = 'apps/server/tests/user/user.repository.boundary.test.ts';
      const messages = listRepositoryTestMessages(code, filePath);
      const restricted = "'database' is restricted from being used.";
      expect(messages).toEqual([`${restricted} A repository test calls repository methods only.`]);
    });
  });

  describe('when a database client test imports drizzle-orm', () => {
    it('reports nothing', () => {
      const code = "import { sql } from 'drizzle-orm';\n";
      const filePath = 'apps/server/tests/database/database.client.boundary.test.ts';
      const messages = listRepositoryTestMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });
});
