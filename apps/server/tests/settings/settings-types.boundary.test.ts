import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  readGeneratedSettingsTypes,
  repositoryRoot,
  typesRelativePath,
} from '../_fixtures/settings-types';

describe('settings types', () => {
  describe('when Varlock generates types from the settings schema', () => {
    it('matches the committed settings types', () => {
      const generatedTypes = readGeneratedSettingsTypes();
      const committedTypesPath = join(repositoryRoot, typesRelativePath);

      const committedTypes = readFileSync(committedTypesPath, 'utf8');

      expect(committedTypes, `Run npx varlock codegen to update ${typesRelativePath}`).toBe(
        generatedTypes
      );
    });
  });
});
