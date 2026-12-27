import {
  chmodSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { delimiter, join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createInstallFolder, readNewKey, runCreateSettings } from './_fixtures/install-folder';

let folder: string;
let settingsPath: string;

beforeEach(() => {
  folder = createInstallFolder();
  settingsPath = join(folder, '.env');
});

afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

describe('the script that creates the settings file', () => {
  describe('when there is no settings file', () => {
    it('copies the example file and fills in only a 32-byte calendar key', () => {
      const exampleText = readFileSync(join(folder, '.env.example'), 'utf8');

      const { exitCode, output } = runCreateSettings(folder);

      const settingsText = readFileSync(settingsPath, 'utf8');
      const key = readNewKey(settingsText);
      expect(exitCode).toBe(0);
      expect(output).toContain('Created .env with a new calendar key.');
      expect(output).not.toContain(key);
      expect(Buffer.from(key, 'base64')).toHaveLength(32);
      expect(settingsText.replace(key, '')).toBe(exampleText);
    });

    it('lets only the owner read and write the file', () => {
      runCreateSettings(folder);

      expect(statSync(settingsPath).mode & 0o777).toBe(0o600);
    });

    it('creates a different key for each install', () => {
      runCreateSettings(folder);
      const firstKey = readNewKey(readFileSync(settingsPath, 'utf8'));
      rmSync(settingsPath);

      runCreateSettings(folder);

      expect(readNewKey(readFileSync(settingsPath, 'utf8'))).not.toBe(firstKey);
    });
  });

  describe('when the settings file already has a value for the key', () => {
    it.each([
      'CALENDAR_TOKEN_ENCRYPTION_KEY=BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc=',
      'CALENDAR_TOKEN_ENCRYPTION_KEY="BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc="',
      'export CALENDAR_TOKEN_ENCRYPTION_KEY=BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc=',
      'CALENDAR_TOKEN_ENCRYPTION_KEY=not-a-valid-key',
    ])('keeps the file with %s', keyLine => {
      const settingsText = `PORT=3000\n${keyLine}\nLOG_LEVEL=info\n`;
      writeFileSync(settingsPath, settingsText);

      const { exitCode, output } = runCreateSettings(folder);

      expect(exitCode).toBe(0);
      expect(output).toBe('Kept the calendar key that .env already has.\n');
      expect(readFileSync(settingsPath, 'utf8')).toBe(settingsText);
    });

    it('takes away the access of other users', () => {
      writeFileSync(settingsPath, 'CALENDAR_TOKEN_ENCRYPTION_KEY=existing-key\n');
      chmodSync(settingsPath, 0o644);

      runCreateSettings(folder);

      expect(statSync(settingsPath).mode & 0o777).toBe(0o600);
    });
  });

  describe('when the settings file has no value for the key', () => {
    it.each([
      'CALENDAR_TOKEN_ENCRYPTION_KEY=',
      'CALENDAR_TOKEN_ENCRYPTION_KEY=""',
      'CALENDAR_TOKEN_ENCRYPTION_KEY= # the calendar key',
    ])('changes only the line %s', keyLine => {
      writeFileSync(settingsPath, `PORT=4000\n${keyLine}\nLOG_LEVEL=info\n`);

      const { exitCode, output } = runCreateSettings(folder);

      const settingsText = readFileSync(settingsPath, 'utf8');
      const key = readNewKey(settingsText);
      expect(exitCode).toBe(0);
      expect(output).toContain('Added a new calendar key to .env.');
      expect(output).not.toContain(key);
      expect(settingsText).toBe(
        `PORT=4000\nCALENDAR_TOKEN_ENCRYPTION_KEY=${key}\nLOG_LEVEL=info\n`
      );
    });

    it('adds the key on its own line when the file ends without a line break', () => {
      writeFileSync(settingsPath, 'PORT=4000\nLOG_LEVEL=info');

      runCreateSettings(folder);

      const settingsText = readFileSync(settingsPath, 'utf8');
      const key = readNewKey(settingsText);
      expect(settingsText).toBe(
        `PORT=4000\nLOG_LEVEL=info\nCALENDAR_TOKEN_ENCRYPTION_KEY=${key}\n`
      );
    });

    it('adds the key to a file that has text outside UTF-8', () => {
      const settingsBytes = Buffer.from('# café\nCALENDAR_TOKEN_ENCRYPTION_KEY=\n', 'latin1');
      writeFileSync(settingsPath, settingsBytes);

      const { exitCode } = runCreateSettings(folder);

      const settingsText = readFileSync(settingsPath, 'latin1');
      const key = readNewKey(settingsText);
      expect(exitCode).toBe(0);
      expect(settingsText).toBe(`# café\nCALENDAR_TOKEN_ENCRYPTION_KEY=${key}\n`);
    });

    it('adds the key to the linked file when the settings file is a link', () => {
      const linkedPath = join(folder, 'linked-settings');
      writeFileSync(linkedPath, 'CALENDAR_TOKEN_ENCRYPTION_KEY=\n');
      symlinkSync(linkedPath, settingsPath);

      runCreateSettings(folder);

      const key = readNewKey(readFileSync(linkedPath, 'utf8'));
      expect(lstatSync(settingsPath).isSymbolicLink()).toBe(true);
      expect(readFileSync(settingsPath, 'utf8')).toBe(`CALENDAR_TOKEN_ENCRYPTION_KEY=${key}\n`);
    });

    it('takes away the access of other users', () => {
      writeFileSync(settingsPath, 'CALENDAR_TOKEN_ENCRYPTION_KEY=\n');
      chmodSync(settingsPath, 0o644);

      runCreateSettings(folder);

      expect(statSync(settingsPath).mode & 0o777).toBe(0o600);
    });
  });

  describe('when openssl fails', () => {
    it('stops with a message and changes no file', () => {
      const settingsText = 'PORT=4000\nCALENDAR_TOKEN_ENCRYPTION_KEY=\n';
      writeFileSync(settingsPath, settingsText);
      const programFolder = join(folder, 'programs');
      mkdirSync(programFolder);
      writeFileSync(join(programFolder, 'openssl'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
      const path = `${programFolder}${delimiter}${process.env.PATH}`;
      const fileNames = readdirSync(folder);

      const { exitCode, output } = runCreateSettings(folder, { ...process.env, PATH: path });

      expect(exitCode).toBe(1);
      expect(output).toContain('The calendar key could not be created');
      expect(readFileSync(settingsPath, 'utf8')).toBe(settingsText);
      expect(readdirSync(folder)).toEqual(fileNames);
    });
  });
});
