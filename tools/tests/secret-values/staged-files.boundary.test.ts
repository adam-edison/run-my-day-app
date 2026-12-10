import { existsSync } from 'node:fs';
import { rm, symlink } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { commitAllFiles, runGit } from '../_fixtures/secret-scan-folders';
import {
  createStagedRepository,
  findRepositoryProblems,
  findStagedProblems,
  runCheckEntry,
  runPrintedCommand,
  stageAllFiles,
  writeRepositoryFile,
} from '../_fixtures/secret-values/secret-value-check';

const VALUE = 'plainly-fake-value';
const SETTINGS = { dev: { API_TOKEN: VALUE } };
const SOURCE = 'API_TOKEN from the dev Doppler config';
const REMEDY =
  'Remove each value from the staged files. ' +
  'Add a value to .safe-commit-values only when the value is not secret.';

describe('blocking of secrets in staged files', () => {
  describe('when a staged file contains a Doppler value', () => {
    it('reports each line and the setting name', async () => {
      const text = `first\nconst a = '${VALUE}';\nthird\n${VALUE} ${VALUE}\n`;
      const problems = await findStagedProblems({ 'src/a.ts': text }, SETTINGS);
      expect(problems).toEqual([
        `src/a.ts:2: contains the value of ${SOURCE}`,
        `src/a.ts:4: contains the value of ${SOURCE}`,
        REMEDY,
      ]);
    });

    it('prints no value and exits with status 1', async () => {
      const folder = await createStagedRepository({ 'a.txt': `${VALUE}\n` });
      const result = await runCheckEntry(folder, SETTINGS);
      expect(result).toEqual({
        status: 1,
        output: `a.txt:1: contains the value of ${SOURCE}\n${REMEDY}\n`,
      });
    });
  });

  describe('when a staged file contains stg and prd values', () => {
    it('reports both settings with their config', async () => {
      const settings = { stg: { STAGING: 'stage-fake' }, prd: { LIVE: 'live-fake' } };
      const files = { 'a.txt': 'stage-fake\nlive-fake\n' };
      const problems = await findStagedProblems(files, settings);
      expect(problems).toEqual([
        'a.txt:1: contains the value of STAGING from the stg Doppler config',
        'a.txt:2: contains the value of LIVE from the prd Doppler config',
        REMEDY,
      ]);
    });
  });

  describe('when a file contains a multi-line value', () => {
    it('reports the first line of the value', async () => {
      const settings = { dev: { KEY: 'fake-start\nfake-end' } };
      const files = { 'key.txt': 'title\nfake-start\nfake-end\n' };
      const problems = await findStagedProblems(files, settings);
      expect(problems).toEqual([
        'key.txt:2: contains the value of KEY from the dev Doppler config',
        REMEDY,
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
      const folder = await createStagedRepository({ 'a.txt': `${VALUE}\n` });
      await writeRepositoryFile(folder, ['.safe-commit-values', `${VALUE}\n`]);
      const problems = await findRepositoryProblems(folder, SETTINGS);
      expect(problems).toEqual([`a.txt:1: contains the value of ${SOURCE}`, REMEDY]);
    });
  });

  describe('when a value is on disk but not staged', () => {
    it('allows the commit', async () => {
      const folder = await createStagedRepository({ 'a.txt': 'clean\n' });
      await writeRepositoryFile(folder, ['a.txt', `${VALUE}\n`]);
      const problems = await findRepositoryProblems(folder, SETTINGS);
      expect(problems).toEqual([]);
    });
  });

  describe('when a staged value is removed only on disk', () => {
    it('reports the staged line', async () => {
      const folder = await createStagedRepository({ 'a.txt': `${VALUE}\n` });
      await writeRepositoryFile(folder, ['a.txt', 'clean\n']);
      const problems = await findRepositoryProblems(folder, SETTINGS);
      expect(problems).toEqual([`a.txt:1: contains the value of ${SOURCE}`, REMEDY]);
    });
  });

  describe('when a symbolic link is replaced by a file', () => {
    it('reports a value in the new file', async () => {
      const folder = await createStagedRepository({});
      const linkPath = join(folder, 'a.txt');
      await symlink('target', linkPath);
      commitAllFiles(folder);
      await rm(linkPath);
      await writeRepositoryFile(folder, ['a.txt', `${VALUE}\n`]);
      stageAllFiles(folder);
      const problems = await findRepositoryProblems(folder, SETTINGS);
      expect(problems).toEqual([`a.txt:1: contains the value of ${SOURCE}`, REMEDY]);
    });
  });

  describe('when a file with a value is renamed', () => {
    it('reports the value in the new path', async () => {
      const folder = await createStagedRepository({ 'old.txt': `${VALUE}\n` });
      commitAllFiles(folder);
      runGit(folder, ['mv', 'old.txt', 'new.txt']);
      const problems = await findRepositoryProblems(folder, SETTINGS);
      expect(problems).toEqual([`new.txt:1: contains the value of ${SOURCE}`, REMEDY]);
    });
  });

  describe('when a staged file is over 1 MB', () => {
    it('reports a value at the end', async () => {
      const filler = `${'x'.repeat(2_000_000)}\n`;
      const problems = await findStagedProblems({ 'big.txt': `${filler}${VALUE}\n` }, SETTINGS);
      expect(problems).toEqual([`big.txt:2: contains the value of ${SOURCE}`, REMEDY]);
    });
  });

  describe('when a submodule is staged', () => {
    it('allows the commit', async () => {
      const folder = await createStagedRepository({});
      const commitId = '1'.repeat(40);
      runGit(folder, ['update-index', '--add', '--cacheinfo', `160000,${commitId},library`]);
      const problems = await findRepositoryProblems(folder, SETTINGS);
      expect(problems).toEqual([]);
    });
  });

  describe('when dotenv files other than the two committed ones are staged', () => {
    it('reports each dotenv file', async () => {
      const files = { '.env': 'A=1\n', 'apps/.env.local': 'A=1\n', 'apps/.env.example': 'A=\n' };
      const problems = await findStagedProblems(files, SETTINGS);
      expect(problems).toEqual([
        '.env: a dotenv file must not be committed. ' +
          "Run: git --literal-pathspecs restore --staged -- '.env'",
        'apps/.env.example: a dotenv file must not be committed. ' +
          "Run: git --literal-pathspecs restore --staged -- 'apps/.env.example'",
        'apps/.env.local: a dotenv file must not be committed. ' +
          "Run: git --literal-pathspecs restore --staged -- 'apps/.env.local'",
      ]);
    });
  });

  describe('when the two committed dotenv files contain a value', () => {
    it('reports the value lines in both files', async () => {
      const files = { '.env.example': `A=${VALUE}\n`, '.env.schema': `B=${VALUE}\n` };
      const problems = await findStagedProblems(files, SETTINGS);
      expect(problems).toEqual([
        `.env.example:1: contains the value of ${SOURCE}`,
        `.env.schema:1: contains the value of ${SOURCE}`,
        REMEDY,
      ]);
    });
  });

  describe('when a dotenv path contains shell characters', () => {
    it('prints a command that only unstages it', async () => {
      const folder = await createStagedRepository({ 'notes.txt': 'a\n' });
      commitAllFiles(folder);
      await writeRepositoryFile(folder, ["it's $(touch injected); x/.env", 'A=1\n']);
      stageAllFiles(folder);
      const problems = await findRepositoryProblems(folder, SETTINGS);
      const problemText = problems.join('\n');
      const stagedPaths = runPrintedCommand(folder, problemText);
      const injectedPath = join(folder, 'injected');
      const isInjected = existsSync(injectedPath);
      expect({ stagedPaths, isInjected }).toEqual({ stagedPaths: '', isInjected: false });
    });
  });

  describe('when a dotenv name matches other files as a Git pattern', () => {
    it('prints a command that keeps them staged', async () => {
      const folder = await createStagedRepository({ 'notes.txt': 'a\n' });
      commitAllFiles(folder);
      await writeRepositoryFile(folder, ['.env.*', 'A=1\n']);
      await writeRepositoryFile(folder, ['.env.example', 'A=\n']);
      stageAllFiles(folder);
      const problems = await findRepositoryProblems(folder, SETTINGS);
      const problemText = problems.join('\n');
      const stagedPaths = runPrintedCommand(folder, problemText);
      expect(stagedPaths).toBe('.env.example\n');
    });
  });

  describe('when a dotenv file is deleted', () => {
    it('allows the commit', async () => {
      const folder = await createStagedRepository({ '.env': `A=${VALUE}\n` });
      commitAllFiles(folder);
      runGit(folder, ['rm', '--quiet', '.env']);
      const problems = await findRepositoryProblems(folder, SETTINGS);
      expect(problems).toEqual([]);
    });
  });
});
