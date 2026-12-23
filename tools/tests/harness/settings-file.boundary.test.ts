import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { readSettingsFile } from '../../harness/settings-file';
import { writeSettingsFile } from '../_fixtures/harness/harness';
import { createEmptyFolder } from '../_fixtures/secret-scan-folders';

describe('reading the harness settings file', () => {
  describe('when every value is filled in', () => {
    it('reads the developer account and the build order project', async () => {
      const path = await writeSettingsFile(
        JSON.stringify({
          developerAccount: 'someone',
          buildOrderProject: { owner: 'someone', number: 9, statusFieldId: 70 },
        })
      );

      const settings = readSettingsFile(path);

      expect(settings).toEqual({
        developerAccount: 'someone',
        buildOrderProject: { owner: 'someone', number: 9, statusFieldId: 70 },
      });
    });
  });

  describe('when the developer account is missing', () => {
    it('names the missing value', async () => {
      const path = await writeSettingsFile(
        JSON.stringify({ buildOrderProject: { owner: 'someone', number: 9, statusFieldId: 70 } })
      );

      expect(() => readSettingsFile(path)).toThrow(
        `The harness settings file ${path} needs "developerAccount" as a text value.`
      );
    });
  });

  describe('when the project number is not a whole number', () => {
    it('names the wrong value', async () => {
      const path = await writeSettingsFile(
        JSON.stringify({
          developerAccount: 'someone',
          buildOrderProject: { owner: 'someone', number: '9', statusFieldId: 70 },
        })
      );

      expect(() => readSettingsFile(path)).toThrow(
        `The harness settings file ${path} needs "buildOrderProject.number" as a whole number above 0.`
      );
    });
  });

  describe('when the status field is missing', () => {
    it('names the missing value', async () => {
      const path = await writeSettingsFile(
        JSON.stringify({
          developerAccount: 'someone',
          buildOrderProject: { owner: 'someone', number: 9 },
        })
      );

      expect(() => readSettingsFile(path)).toThrow(
        `The harness settings file ${path} needs "buildOrderProject.statusFieldId" as a whole number above 0.`
      );
    });
  });

  describe('when the build order project is missing', () => {
    it('names the missing value', async () => {
      const path = await writeSettingsFile(JSON.stringify({ developerAccount: 'someone' }));

      expect(() => readSettingsFile(path)).toThrow(
        `The harness settings file ${path} needs "buildOrderProject" as an object.`
      );
    });
  });

  describe('when the file is not JSON', () => {
    it('says that it must hold JSON', async () => {
      const path = await writeSettingsFile('developerAccount = someone');

      expect(() => readSettingsFile(path)).toThrow(
        `Cannot read the harness settings file ${path}. It must hold JSON.`
      );
    });
  });

  describe('when the file is missing', () => {
    it('says that it cannot be read', async () => {
      const folder = await createEmptyFolder();
      const path = join(folder, 'harness.settings.json');

      expect(() => readSettingsFile(path)).toThrow(
        `Cannot read the harness settings file ${path}. It must hold JSON.`
      );
    });
  });

  describe('when the repository holds its settings file', () => {
    it('can be read', () => {
      const path = join(import.meta.dirname, '../../harness/harness.settings.json');

      const settings = readSettingsFile(path);

      expect(settings.buildOrderProject.number).toBeGreaterThan(0);
    });
  });
});
