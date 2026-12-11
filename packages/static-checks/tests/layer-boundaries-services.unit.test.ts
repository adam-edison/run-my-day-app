import { describe, expect, it } from 'vitest';

import { listLayerBoundaryMessages } from './_fixtures/layer-boundary-messages';

describe('layerBoundaryConfigs for service imports', () => {
  describe('when a service imports a repository', () => {
    it('reports the repository import', () => {
      const code = "import { UserRepository } from './user.repository';\n";
      const filePath = 'apps/server/src/user/user.service.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([
        'A service imports only domain files, error files, and the core package. ' +
          'Reach an adapter through its port.',
      ]);
    });
  });

  describe('when a service imports express', () => {
    it('reports the express import', () => {
      const code = "import express from 'express';\n";
      const filePath = 'apps/server/src/user/user.service.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([
        'A service imports only domain files, error files, and the core package. ' +
          'Reach an adapter through its port.',
      ]);
    });
  });

  describe('when a service imports a domain file', () => {
    it('reports nothing', () => {
      const code = "import type { SignedInUser } from '../authentication/authentication.domain';\n";
      const filePath = 'apps/server/src/user/user.service.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });
});
