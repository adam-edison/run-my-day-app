import { rm, symlink } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { commitAllFiles, runGit } from '../_fixtures/secret-scan-folders';
import {
  createStagedRepository,
  findRepositoryProblems,
  findStagedProblems,
  runCheckEntry,
  stageAllFiles,
  writeRepositoryFile,
} from '../_fixtures/secret-values/secret-value-check';

describe('blocking of secrets in staged files', () => {
  describe('when a staged file contains a Doppler value', () => {
    it('reports each line and the setting name', async () => {
      const value = 'plainly-fake-value';
      const settings = { dev: { API_TOKEN: value } };
      const source = 'API_TOKEN from the dev Doppler config';
      const remedy =
        'Remove each value from the staged files. ' +
        'Add a value to .safe-commit-values only when the value is not secret.';
      const text = `first\nconst a = '${value}';\nthird\n${value} ${value}\n`;

      const problems = await findStagedProblems({ 'src/a.ts': text }, settings);

      expect(problems).toEqual([
        `src/a.ts:2: contains the value of ${source}`,
        `src/a.ts:4: contains the value of ${source}`,
        remedy,
      ]);
    });

    it('prints no value and exits with status 1', async () => {
      const value = 'plainly-fake-value';
      const settings = { dev: { API_TOKEN: value } };
      const source = 'API_TOKEN from the dev Doppler config';
      const remedy =
        'Remove each value from the staged files. ' +
        'Add a value to .safe-commit-values only when the value is not secret.';
      const folder = await createStagedRepository({ 'a.txt': `${value}\n` });
      const result = await runCheckEntry(folder, settings);

      expect(result).toEqual({
        status: 1,
        output: `a.txt:1: contains the value of ${source}\n${remedy}\n`,
      });
    });
  });

  describe('when a staged file contains stg and prd values', () => {
    it('reports both settings with their config', async () => {
      const remedy =
        'Remove each value from the staged files. ' +
        'Add a value to .safe-commit-values only when the value is not secret.';
      const settings = { stg: { STAGING: 'stage-fake' }, prd: { LIVE: 'live-fake' } };
      const files = { 'a.txt': 'stage-fake\nlive-fake\n' };

      const problems = await findStagedProblems(files, settings);

      expect(problems).toEqual([
        'a.txt:1: contains the value of STAGING from the stg Doppler config',
        'a.txt:2: contains the value of LIVE from the prd Doppler config',
        remedy,
      ]);
    });
  });

  describe('when a file contains a multi-line value', () => {
    it('reports the first line of the value', async () => {
      const remedy =
        'Remove each value from the staged files. ' +
        'Add a value to .safe-commit-values only when the value is not secret.';
      const settings = { dev: { KEY: 'fake-start\nfake-end' } };
      const files = { 'key.txt': 'title\nfake-start\nfake-end\n' };

      const problems = await findStagedProblems(files, settings);

      expect(problems).toEqual([
        'key.txt:2: contains the value of KEY from the dev Doppler config',
        remedy,
      ]);
    });
  });

  describe('when the only matches are numbers, short values, or safe values', () => {
    it('allows the commit', async () => {
      const settings = { dev: { HOST: 'localhost', PORT: '5432', RATIO: '-1.5', ID: 'ab' } };
      const files = {
        '.env.schema': '# @defaultSensitive=false\n# ---\n\n# @optional\nTITLE=\n',
        '.safe-commit-values': '# hosts\n\n  LocalHost  \n',
        'a.txt': 'localhost 5432 -1.5 ab\n',
      };

      const problems = await findStagedProblems(files, settings);

      expect(problems).toEqual([]);
    });
  });

  describe('when the safe list entry for a value is not staged', () => {
    it('still reports the value', async () => {
      const value = 'plainly-fake-value';
      const settings = { dev: { API_TOKEN: value } };
      const source = 'API_TOKEN from the dev Doppler config';
      const remedy =
        'Remove each value from the staged files. ' +
        'Add a value to .safe-commit-values only when the value is not secret.';
      const folder = await createStagedRepository({ 'a.txt': `${value}\n` });
      await writeRepositoryFile(folder, ['.safe-commit-values', `${value}\n`]);

      const problems = await findRepositoryProblems(folder, settings);

      expect(problems).toEqual([`a.txt:1: contains the value of ${source}`, remedy]);
    });
  });

  describe('when a value is on disk but not staged', () => {
    it('allows the commit', async () => {
      const value = 'plainly-fake-value';
      const settings = { dev: { API_TOKEN: value } };
      const folder = await createStagedRepository({ 'a.txt': 'clean\n' });
      await writeRepositoryFile(folder, ['a.txt', `${value}\n`]);

      const problems = await findRepositoryProblems(folder, settings);

      expect(problems).toEqual([]);
    });
  });

  describe('when a staged value is removed only on disk', () => {
    it('reports the staged line', async () => {
      const value = 'plainly-fake-value';
      const settings = { dev: { API_TOKEN: value } };
      const source = 'API_TOKEN from the dev Doppler config';
      const remedy =
        'Remove each value from the staged files. ' +
        'Add a value to .safe-commit-values only when the value is not secret.';
      const folder = await createStagedRepository({ 'a.txt': `${value}\n` });
      await writeRepositoryFile(folder, ['a.txt', 'clean\n']);

      const problems = await findRepositoryProblems(folder, settings);

      expect(problems).toEqual([`a.txt:1: contains the value of ${source}`, remedy]);
    });
  });

  describe('when a symbolic link is replaced by a file', () => {
    it('reports a value in the new file', async () => {
      const value = 'plainly-fake-value';
      const settings = { dev: { API_TOKEN: value } };
      const source = 'API_TOKEN from the dev Doppler config';
      const remedy =
        'Remove each value from the staged files. ' +
        'Add a value to .safe-commit-values only when the value is not secret.';
      const folder = await createStagedRepository({});
      const linkPath = join(folder, 'a.txt');
      await symlink('target', linkPath);
      commitAllFiles(folder);
      await rm(linkPath);
      await writeRepositoryFile(folder, ['a.txt', `${value}\n`]);
      stageAllFiles(folder);

      const problems = await findRepositoryProblems(folder, settings);

      expect(problems).toEqual([`a.txt:1: contains the value of ${source}`, remedy]);
    });
  });

  describe('when a file with a value is renamed', () => {
    it('reports the value in the new path', async () => {
      const value = 'plainly-fake-value';
      const settings = { dev: { API_TOKEN: value } };
      const source = 'API_TOKEN from the dev Doppler config';
      const remedy =
        'Remove each value from the staged files. ' +
        'Add a value to .safe-commit-values only when the value is not secret.';
      const folder = await createStagedRepository({ 'old.txt': `${value}\n` });
      commitAllFiles(folder);
      runGit(folder, ['mv', 'old.txt', 'new.txt']);

      const problems = await findRepositoryProblems(folder, settings);

      expect(problems).toEqual([`new.txt:1: contains the value of ${source}`, remedy]);
    });
  });

  describe('when a staged file is over 1 MB', () => {
    it('reports a value at the end', async () => {
      const value = 'plainly-fake-value';
      const settings = { dev: { API_TOKEN: value } };
      const source = 'API_TOKEN from the dev Doppler config';
      const remedy =
        'Remove each value from the staged files. ' +
        'Add a value to .safe-commit-values only when the value is not secret.';
      const filler = `${'x'.repeat(2_000_000)}\n`;

      const problems = await findStagedProblems({ 'big.txt': `${filler}${value}\n` }, settings);

      expect(problems).toEqual([`big.txt:2: contains the value of ${source}`, remedy]);
    });
  });

  describe('when a submodule is staged', () => {
    it('allows the commit', async () => {
      const value = 'plainly-fake-value';
      const settings = { dev: { API_TOKEN: value } };
      const folder = await createStagedRepository({});
      const commitId = '1'.repeat(40);
      runGit(folder, ['update-index', '--add', '--cacheinfo', `160000,${commitId},library`]);

      const problems = await findRepositoryProblems(folder, settings);

      expect(problems).toEqual([]);
    });
  });
});
