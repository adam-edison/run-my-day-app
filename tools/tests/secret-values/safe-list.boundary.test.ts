import { describe, expect, it } from 'vitest';

import {
  findProblemsWithoutDevSettings,
  findProblemsWithUnstagedSafeList,
  findSafeListProblems,
  findVarlockProblems,
} from '../_fixtures/secret-values/safe-list-check';
import {
  buildAnsweringBehavior,
  HANGING_BEHAVIOR,
} from '../_fixtures/secret-values/secret-value-check';

describe('blocking of a secret pasted into the safe list', () => {
  describe('when the safe list contains sensitive values', () => {
    it('reports each line and setting name', async () => {
      const remedy =
        'Remove each value from the staged files. ' +
        'Add a value to .safe-commit-values only when the value is not secret.';
      const safeList = 'localhost\nApp-Password\nowner-password\n';

      const problems = await findSafeListProblems(safeList);

      expect(problems).toEqual([
        '.safe-commit-values:2: contains the value of API_PASSWORD from the dev Doppler config',
        '.safe-commit-values:3: contains the value of API_PASSWORD from the stg Doppler config',
        remedy,
      ]);
    });
  });

  describe('when the safe list has only non-sensitive values', () => {
    it('allows the commit', async () => {
      const problems = await findSafeListProblems('localhost\n');

      expect(problems).toEqual([]);
    });
  });

  describe('when the safe list is not staged', () => {
    it('does not run varlock', async () => {
      const problems = await findProblemsWithUnstagedSafeList();

      expect(problems).toEqual([]);
    });
  });

  describe('when a required setting is missing', () => {
    it('blocks the commit', async () => {
      const subject = 'Cannot read which settings are sensitive from the Varlock schema';
      const checkSettings = 'Check the settings with: npm run settings:check';

      const problems = await findProblemsWithoutDevSettings();

      expect(problems).toEqual([`${subject}: the command failed. ${checkSettings}`]);
    });
  });

  describe('when the varlock command fails', () => {
    it('blocks the commit and hides the output', async () => {
      const subject = 'Cannot read which settings are sensitive from the Varlock schema';
      const checkSettings = 'Check the settings with: npm run settings:check';
      const behavior = buildAnsweringBehavior('echo plainly-fake-password; exit 1');

      const problems = await findVarlockProblems(behavior);

      expect(problems).toEqual([`${subject}: the command failed. ${checkSettings}`]);
    });
  });

  describe('when the varlock command never answers', () => {
    it('blocks the commit after the time limit', async () => {
      const subject = 'Cannot read which settings are sensitive from the Varlock schema';
      const checkSettings = 'Check the settings with: npm run settings:check';

      const problems = await findVarlockProblems(HANGING_BEHAVIOR);

      expect(problems).toEqual([
        `${subject}: the command did not answer within 0.2 seconds. ${checkSettings}`,
      ]);
    });
  });

  describe('when the varlock output is not JSON', () => {
    it('blocks the commit', async () => {
      const subject = 'Cannot read which settings are sensitive from the Varlock schema';
      const checkSettings = 'Check the settings with: npm run settings:check';
      const behavior = buildAnsweringBehavior('echo plainly-fake-password');

      const problems = await findVarlockProblems(behavior);

      expect(problems).toEqual([
        `${subject}: the output does not say which settings are sensitive. ${checkSettings}`,
      ]);
    });
  });

  describe('when a setting has no sensitive flag', () => {
    it('blocks the commit', async () => {
      const subject = 'Cannot read which settings are sensitive from the Varlock schema';
      const checkSettings = 'Check the settings with: npm run settings:check';
      const behavior = buildAnsweringBehavior(`echo '{"config":{"API_PASSWORD":{}}}'`);

      const problems = await findVarlockProblems(behavior);

      expect(problems).toEqual([
        `${subject}: the output does not say which settings are sensitive. ${checkSettings}`,
      ]);
    });
  });
});
