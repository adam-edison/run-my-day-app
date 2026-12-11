import { describe, expect, it } from 'vitest';

import { listLayerBoundaryMessages } from './_fixtures/layer-boundary-messages';

describe('layerBoundaryConfigs', () => {
  describe('when a controller imports a repository', () => {
    it('reports the repository import', () => {
      const code = "import { UserRepository } from '../user/user.repository';\n";
      const filePath = 'apps/server/src/health/health.controller.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['Import the repository port from the domain file.']);
    });
  });

  describe('when a controller imports zod', () => {
    it('reports the zod import', () => {
      const code = "import { z } from 'zod';\n";
      const filePath = 'apps/server/src/setting/setting.controller.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['Parse the request in the request file of the feature.']);
    });
  });

  describe('when a controller imports a service', () => {
    it('reports nothing', () => {
      const code = "import { UserService } from '../user/user.service';\n";
      const filePath = 'apps/server/src/health/health.controller.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when a repository imports a repository', () => {
    it('reports the repository import', () => {
      const code = "import { UserRepository } from '../user/user.repository';\n";
      const filePath = 'apps/server/src/health/health.repository.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['Import the repository port from the domain file.']);
    });
  });

  describe('when a repository imports a controller', () => {
    it('reports the controller import', () => {
      const code = "import { HealthController } from './health.controller';\n";
      const filePath = 'apps/server/src/health/health.repository.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['Only the container imports a controller.']);
    });
  });

  describe('when a repository imports a service', () => {
    it('reports the service import', () => {
      const code = "import { HealthService } from './health.service';\n";
      const filePath = 'apps/server/src/health/health.repository.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['A repository does not call a service.']);
    });
  });

  describe('when a repository imports the database client', () => {
    it('reports nothing', () => {
      const code = "import { DatabaseClient } from '../database/database.client';\n";
      const filePath = 'apps/server/src/health/health.repository.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when a service imports a controller', () => {
    it('reports the controller import', () => {
      const code = "import { HealthController } from './health.controller';\n";
      const filePath = 'apps/server/src/health/health.service.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['Only the container imports a controller.']);
    });
  });

  describe('when the container imports a repository', () => {
    it('reports nothing', () => {
      const code = "import { UserRepository } from './user/user.repository';\n";
      const filePath = 'apps/server/src/app.container.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });
});
