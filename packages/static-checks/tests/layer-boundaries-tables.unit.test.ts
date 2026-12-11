import { describe, expect, it } from 'vitest';

import { listLayerBoundaryMessages } from './_fixtures/layer-boundary-messages';

describe('layerBoundaryConfigs', () => {
  describe('when a service or client imports a table', () => {
    it('reports each table import', () => {
      const code = "import { backupStatus } from '../backup/backup-status.schema';\n";
      const filePaths = [
        'apps/server/src/user/user.service.ts',
        'apps/server/src/database/database.client.ts',
      ];

      for (const filePath of filePaths) {
        const messages = listLayerBoundaryMessages(code, filePath);

        expect.soft(messages, filePath).toEqual(['Only a repository imports a table.']);
      }
    });
  });

  describe('when a repository imports a table', () => {
    it('reports nothing', () => {
      const code = "import { backupStatus } from '../backup/backup-status.schema';\n";
      const filePath = 'apps/server/src/user/user.repository.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when the Better Auth client imports its tables', () => {
    it('reports nothing', () => {
      const code = "import * as schema from '../database/authentication.schema';\n";
      const filePath = 'apps/server/src/authentication/better-auth.client.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when the Better Auth client imports a table Better Auth does not use', () => {
    it('reports the table import', () => {
      const code = "import { backupStatus } from '../backup/backup-status.schema';\n";
      const filePath = 'apps/server/src/authentication/better-auth.client.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['Only a repository imports a table.']);
    });
  });

  describe('when a program in apps/server/bin imports a service', () => {
    it('reports the service import', () => {
      const code = "import { UserService } from '../src/user/user.service';\n";
      const filePath = 'apps/server/bin/maintain-database.script.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['A program imports only a container.']);
    });
  });

  describe('when a program in apps/server/bin imports a container', () => {
    it('reports nothing', () => {
      const code = "import { createContainer } from '../src/database-maintenance.container';\n";
      const filePath = 'apps/server/bin/maintain-database.script.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });
});
