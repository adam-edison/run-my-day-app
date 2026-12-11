import { describe, expect, it } from 'vitest';

import { listLayerBoundaryMessages } from './_fixtures/layer-boundary-messages';

describe('layerBoundaryConfigs', () => {
  describe('when application code imports a test repository', () => {
    it('reports the test repository import', () => {
      const code = [
        "import { TaskRowRepository } from '../../tests/_repositories/task-row.repository';",
        '',
      ].join('\n');
      const filePaths = [
        'apps/server/src/user/user.service.ts',
        'apps/server/src/user/user.repository.ts',
        'apps/server/src/database/database.client.ts',
        'apps/server/src/health/health.controller.ts',
      ];
      const message = 'Application code never imports a test repository.';

      for (const filePath of filePaths) {
        const messages = listLayerBoundaryMessages(code, filePath);

        expect.soft(messages, filePath).toEqual([message]);
      }
    });
  });

  describe('when a core file imports a test repository', () => {
    it('reports the test repository import', () => {
      const code =
        'import { TaskRowRepository } from ' +
        "'../../../../apps/server/tests/_repositories/task-row.repository';\n";
      const filePath = 'packages/core/src/routine/routine.machine.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['Application code never imports a test repository.']);
    });
  });

  describe('when a test fixture imports a test repository', () => {
    it('reports nothing', () => {
      const code = "import { TaskRowRepository } from '../_repositories/task-row.repository';\n";
      const filePath = 'apps/server/tests/_fixtures/task-table.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when a test repository imports a test repository', () => {
    it('reports nothing', () => {
      const code = "import { TaskRowRepository } from './task-row.repository';\n";
      const filePath = 'apps/server/tests/_repositories/table-lock.repository.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });
});
