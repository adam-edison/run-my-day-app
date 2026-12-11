import { describe, expect, it } from 'vitest';

import { listLayerBoundaryMessages } from './_fixtures/layer-boundary-messages';

describe('layerBoundaryConfigs', () => {
  describe('when a file other than app.config.ts and app-config.domain.ts imports varlock/env', () => {
    it('reports each varlock/env import', () => {
      const code = "import { ENV } from 'varlock/env';\n";
      const filePaths = [
        'apps/server/src/backup/backup.service.ts',
        'apps/server/src/main.script.ts',
        'apps/server/bin/maintain-database.script.ts',
      ];

      for (const filePath of filePaths) {
        const messages = listLayerBoundaryMessages(code, filePath);
        expect
          .soft(messages, filePath)
          .toEqual(['Only app.config.ts reads the settings from Varlock.']);
      }
    });
  });

  describe('when app.config.ts imports varlock/env', () => {
    it('reports nothing', () => {
      const code = "import { ENV } from 'varlock/env';\n";
      const filePath = 'apps/server/src/app.config.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when app-config.domain.ts imports the TypedEnvSchema type from varlock/env', () => {
    it('reports nothing', () => {
      const code = "import type { TypedEnvSchema } from 'varlock/env';\n";
      const filePath = 'apps/server/src/app-config.domain.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when app-config.domain.ts imports ENV from varlock/env', () => {
    it('reports the varlock/env import', () => {
      const code = "import { ENV } from 'varlock/env';\n";
      const filePath = 'apps/server/src/app-config.domain.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['Only app.config.ts reads the settings from Varlock.']);
    });
  });

  describe('when app-config.domain.ts imports ENV next to the TypedEnvSchema type', () => {
    it('reports the varlock/env import', () => {
      const code = "import { ENV, type TypedEnvSchema } from 'varlock/env';\n";
      const filePath = 'apps/server/src/app-config.domain.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['Only app.config.ts reads the settings from Varlock.']);
    });
  });

  describe('when app-config.domain.ts imports the type of ENV from varlock/env', () => {
    it('reports the varlock/env import', () => {
      const code = "import type { ENV } from 'varlock/env';\n";
      const filePath = 'apps/server/src/app-config.domain.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['Only app.config.ts reads the settings from Varlock.']);
    });
  });

  describe('when a domain file other than app-config.domain.ts imports the TypedEnvSchema type from varlock/env', () => {
    it('reports the varlock/env import', () => {
      const code = "import type { TypedEnvSchema } from 'varlock/env';\n";
      const filePath = 'apps/server/src/logging/logging.domain.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual(['Only app.config.ts reads the settings from Varlock.']);
    });
  });

  describe('when a program imports varlock/auto-load', () => {
    it('reports nothing', () => {
      const code = "import 'varlock/auto-load';\n";
      const filePath = 'apps/server/bin/maintain-database.script.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when app.config.ts imports zod', () => {
    it('reports the zod import', () => {
      const code = "import { z } from 'zod';\n";
      const filePath = 'apps/server/src/app.config.ts';

      const messages = listLayerBoundaryMessages(code, filePath);
      expect(messages).toEqual([
        'Varlock checks the settings. Build the config from ENV without a second schema.',
      ]);
    });
  });
});
