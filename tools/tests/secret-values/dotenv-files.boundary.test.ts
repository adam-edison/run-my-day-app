import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { commitAllFiles, runGit } from '../_fixtures/secret-scan-folders';
import {
  createStagedRepository,
  findRepositoryProblems,
  findStagedProblems,
  runPrintedCommand,
  stageAllFiles,
  writeRepositoryFile,
} from '../_fixtures/secret-values/secret-value-check';

describe('dotenv files in staged changes', () => {
  describe('when dotenv files other than the two committed ones are staged', () => {
    it('reports each dotenv file', async () => {
      const value = 'plainly-fake-value';
      const settings = { dev: { API_TOKEN: value } };
      const files = { '.env': 'A=1\n', 'apps/.env.local': 'A=1\n', 'apps/.env.example': 'A=\n' };

      const problems = await findStagedProblems(files, settings);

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
      const value = 'plainly-fake-value';
      const settings = { dev: { API_TOKEN: value } };
      const source = 'API_TOKEN from the dev Doppler config';
      const remedy =
        'Remove each value from the staged files. ' +
        'Add a value to .safe-commit-values only when the value is not secret.';
      const files = { '.env.example': `A=${value}\n`, '.env.schema': `B=${value}\n` };

      const problems = await findStagedProblems(files, settings);

      expect(problems).toEqual([
        `.env.example:1: contains the value of ${source}`,
        `.env.schema:1: contains the value of ${source}`,
        remedy,
      ]);
    });
  });

  describe('when a dotenv path contains shell characters', () => {
    it('prints a command that only unstages it', async () => {
      const value = 'plainly-fake-value';
      const settings = { dev: { API_TOKEN: value } };
      const folder = await createStagedRepository({ 'notes.txt': 'a\n' });
      commitAllFiles(folder);
      await writeRepositoryFile(folder, ["it's $(touch injected); x/.env", 'A=1\n']);
      stageAllFiles(folder);
      const problems = await findRepositoryProblems(folder, settings);
      const problemText = problems.join('\n');
      const stagedPaths = runPrintedCommand(folder, problemText);
      const injectedPath = join(folder, 'injected');
      const isInjected = existsSync(injectedPath);

      expect({ stagedPaths, isInjected }).toEqual({ stagedPaths: '', isInjected: false });
    });
  });

  describe('when a dotenv name matches other files as a Git pattern', () => {
    it('prints a command that keeps them staged', async () => {
      const value = 'plainly-fake-value';
      const settings = { dev: { API_TOKEN: value } };
      const folder = await createStagedRepository({ 'notes.txt': 'a\n' });
      commitAllFiles(folder);
      await writeRepositoryFile(folder, ['.env.*', 'A=1\n']);
      await writeRepositoryFile(folder, ['.env.example', 'A=\n']);
      stageAllFiles(folder);
      const problems = await findRepositoryProblems(folder, settings);
      const problemText = problems.join('\n');

      const stagedPaths = runPrintedCommand(folder, problemText);

      expect(stagedPaths).toBe('.env.example\n');
    });
  });

  describe('when a dotenv file is deleted', () => {
    it('allows the commit', async () => {
      const value = 'plainly-fake-value';
      const settings = { dev: { API_TOKEN: value } };
      const folder = await createStagedRepository({ '.env': `A=${value}\n` });
      commitAllFiles(folder);
      runGit(folder, ['rm', '--quiet', '.env']);

      const problems = await findRepositoryProblems(folder, settings);

      expect(problems).toEqual([]);
    });
  });
});
