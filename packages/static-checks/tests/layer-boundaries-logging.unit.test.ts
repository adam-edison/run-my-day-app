import { describe, expect, it } from 'vitest';

import { listLayerBoundaryMessages } from './_fixtures/layer-boundary-messages';

const PINO_IMPORTS = ["import { pino } from 'pino';\n", "import pretty from 'pino-pretty';\n"];

describe('layerBoundaryConfigs', () => {
  describe('when a file other than logger.client.ts imports Pino', () => {
    it('reports each Pino import', () => {
      const filePaths = [
        'apps/server/src/request-logging/request-logging.middleware.ts',
        'apps/server/src/logging/logging.domain.ts',
        'apps/server/tests/_fakes/logging/log-destination.fake.ts',
      ];

      for (const filePath of filePaths) {
        for (const code of PINO_IMPORTS) {
          const messages = listLayerBoundaryMessages(code, filePath);
          expect
            .soft(messages, `${filePath}: ${code}`)
            .toEqual(['Only logger.client.ts imports Pino. Log through LoggerClient.']);
        }
      }
    });
  });

  describe('when logger.client.ts imports Pino', () => {
    it('reports nothing', () => {
      const filePath = 'apps/server/src/logging/logger.client.ts';
      const messages = PINO_IMPORTS.flatMap(code => listLayerBoundaryMessages(code, filePath));

      expect(messages).toEqual([]);
    });
  });
});
