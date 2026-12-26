import { mkdir, readdir, readlink, symlink } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { startHarness } from '../../harness/start-harness';
import { createHarness } from '../_fixtures/harness/harness';
import { makeBuildOrder } from '../_fixtures/harness/project-items';

describe('the harness skills in the personal skills folder', () => {
  describe('when the personal skills folder has no harness skill', () => {
    it('links all seven skills there, and leaves another skill alone', async () => {
      const harness = await createHarness(makeBuildOrder({}));
      await mkdir(join(harness.personalSkillsFolder, 'my-own-skill'), { recursive: true });

      await startHarness(harness);

      const names = await readdir(harness.personalSkillsFolder);
      const target = await readlink(join(harness.personalSkillsFolder, 'harness-free'));
      expect(names.sort()).toEqual([
        'harness-done',
        'harness-free',
        'harness-open-app',
        'harness-reconnect',
        'harness-start',
        'harness-status',
        'harness-stop',
        'my-own-skill',
      ]);
      expect(target).toBe(join(harness.repositoryFolder, '.agents/skills/harness-free'));
    });
  });

  describe('when the harness starts a second time', () => {
    it('leaves its links as they are, and says nothing about them', async () => {
      const harness = await createHarness(makeBuildOrder({}));
      const firstResult = await startHarness(harness);

      const secondResult = await startHarness(harness);

      const target = await readlink(join(harness.personalSkillsFolder, 'harness-start'));
      expect(firstResult).toContain('Added the harness-start skill to');
      expect(secondResult).not.toContain('skill');
      expect(target).toBe(join(harness.repositoryFolder, '.agents/skills/harness-start'));
    });
  });

  describe('when the personal skills folder has another skill of that name', () => {
    it('keeps it, and says so', async () => {
      const harness = await createHarness(makeBuildOrder({}));
      const linkPath = join(harness.personalSkillsFolder, 'harness-reconnect');
      await mkdir(harness.personalSkillsFolder);
      await symlink('/another/skill', linkPath);

      const result = await startHarness(harness);

      expect(await readlink(linkPath)).toBe('/another/skill');
      expect(result).toContain(`${linkPath} is not the harness's skill, and was kept`);
    });
  });
});
