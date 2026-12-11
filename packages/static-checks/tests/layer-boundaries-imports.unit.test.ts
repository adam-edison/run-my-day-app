import { describe, expect, it } from 'vitest';

import { listLayerBoundaryMessages } from './_fixtures/layer-boundary-messages';

describe('layerBoundaryConfigs', () => {
  describe('when a middleware file imports a repository', () => {
    it('reports the repository import', () => {
      const code = "import { UserRepository } from '../user/user.repository';\n";
      const filePath = 'apps/server/src/authentication/signed-in-user.middleware.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['Import the repository port from the domain file.']);
    });
  });

  describe('when a middleware file imports a controller', () => {
    it('reports the controller import', () => {
      const code = "import { HealthController } from '../health/health.controller';\n";
      const filePath = 'apps/server/src/authentication/signed-in-user.middleware.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['Only the container imports a controller.']);
    });
  });

  describe('when a middleware file imports zod', () => {
    it('reports the zod import', () => {
      const code = "import { ZodError } from 'zod';\n";
      const filePath = 'apps/server/src/api/bad-request.middleware.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['Parse the request in the request file of the feature.']);
    });
  });

  describe('when a request file imports zod', () => {
    it('reports nothing', () => {
      const code = "import { z } from 'zod';\n";
      const filePath = 'apps/server/src/setting/setting.request.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when a domain file imports a service', () => {
    it('reports the service import', () => {
      const code = "import { HealthService } from './health.service';\n";
      const filePath = 'apps/server/src/health/health.domain.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['A domain file imports only other domain files.']);
    });
  });

  describe('when a domain file imports a domain file', () => {
    it('reports nothing', () => {
      const code = "import { SignedInUser } from '../authentication/authentication.domain';\n";
      const filePath = 'apps/server/src/user/user.domain.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when a domain file imports a Node module', () => {
    it('reports nothing', () => {
      const code = "import type { IncomingMessage } from 'node:http';\n";
      const filePath = 'apps/server/src/authentication/authentication.domain.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when a file outside the core imports XState', () => {
    it('reports each XState import', () => {
      const filePaths = [
        'apps/client/src/home/home.ts',
        'apps/client/src/home/hooks/use-home.hook.ts',
        'apps/server/src/routine/routine.service.ts',
        'apps/server/src/routine/routine.domain.ts',
      ];

      for (const filePath of filePaths) {
        const messages = listLayerBoundaryMessages("import { setup } from 'xstate';\n", filePath);

        expect.soft(messages, filePath).toEqual(['Only the core package imports XState.']);
      }
    });
  });

  describe('when a core file imports XState', () => {
    it('reports nothing', () => {
      const code = "import { setup } from 'xstate';\n";
      const filePath = 'packages/core/src/routine/routine.machine.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when a client hook imports @xstate/react', () => {
    it('reports nothing', () => {
      const code = "import { useMachine } from '@xstate/react';\n";
      const filePath = 'apps/client/src/home/hooks/use-home.hook.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when a file outside client hooks imports @xstate/react', () => {
    it('reports each @xstate/react import', () => {
      const code = "import { useMachine } from '@xstate/react';\n";
      const filePaths = [
        'apps/client/src/home/components/Home.component.tsx',
        'apps/client/src/home/hooks/home.ts',
        'apps/client/src/home/use-home.hook.ts',
        'packages/core/src/home/home.machine.ts',
      ];

      for (const filePath of filePaths) {
        const messages = listLayerBoundaryMessages(code, filePath);

        expect.soft(messages, filePath).toEqual(['Only client hooks import @xstate/react.']);
      }
    });
  });
});
