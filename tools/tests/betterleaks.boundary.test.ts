import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';

import { beforeAll, describe, expect, it } from 'vitest';

import { installBetterleaks } from '../betterleaks-installation';
import { BetterleaksClient } from '../betterleaks.client';
import {
  createFakeGitHubToken,
  createFolderWithFile,
  createRepositoryWithDeletedText,
} from './_fixtures/secret-scan-folders';

const INSTALL_TIMEOUT_MILLISECONDS = 120_000;
const CONFIG_PATH = resolve(import.meta.dirname, '../../.betterleaks.toml');
const SCAN_OPTIONS = ['--redact', '--config', CONFIG_PATH];

beforeAll(installBetterleaks, INSTALL_TIMEOUT_MILLISECONDS);

describe('Betterleaks secret scan', () => {
  describe('when a file contains a GitHub token', () => {
    it('reports a leak', async () => {
      const token = createFakeGitHubToken();
      const folder = await createFolderWithFile(`export const token = '${token}';\n`);
      const client = new BetterleaksClient();
      const { exitCode } = client.scan(['dir', folder, ...SCAN_OPTIONS]);

      expect(exitCode).toBe(1);
    });
  });

  describe('when a file contains an unknown password', () => {
    it('reports a leak', async () => {
      const passwordBytes = randomBytes(18);
      const password = passwordBytes.toString('hex');
      const folder = await createFolderWithFile(
        `export const login = { password: '${password}' };\n`
      );
      const client = new BetterleaksClient();
      const { exitCode } = client.scan(['dir', folder, ...SCAN_OPTIONS]);

      expect(exitCode).toBe(1);
    });
  });

  describe('when a file contains a known test password', () => {
    it('reports no leak', async () => {
      const folder = await createFolderWithFile(
        "export const login = { password: 'app-password' };\n"
      );
      const client = new BetterleaksClient();
      const { exitCode } = client.scan(['dir', folder, ...SCAN_OPTIONS]);

      expect(exitCode).toBe(0);
    });
  });

  describe('when a later commit deletes a password', () => {
    it('reports a leak in the Git history', async () => {
      const passwordBytes = randomBytes(18);
      const password = passwordBytes.toString('hex');
      const folder = await createRepositoryWithDeletedText(
        `export const login = { password: '${password}' };\n`
      );
      const client = new BetterleaksClient();
      const { exitCode } = client.scan(['git', folder, ...SCAN_OPTIONS]);

      expect(exitCode).toBe(1);
    });
  });

  describe('when the Git history contains no secret', () => {
    it('reports no leak', async () => {
      const folder = await createRepositoryWithDeletedText("export const title = 'Morning';\n");
      const client = new BetterleaksClient();
      const { exitCode } = client.scan(['git', folder, ...SCAN_OPTIONS]);

      expect(exitCode).toBe(0);
    });
  });

  describe('when a file contains no secret', () => {
    it('reports no leak', async () => {
      const folder = await createFolderWithFile("export const title = 'Morning';\n");
      const client = new BetterleaksClient();
      const { exitCode } = client.scan(['dir', folder, ...SCAN_OPTIONS]);

      expect(exitCode).toBe(0);
    });
  });
});
