import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

import { APP_FOLDER } from '../_fixtures/phone-test';

const SAVED_APPS_FOLDER = resolve(import.meta.dirname, '../../node_modules/.cache/ios-app');

export interface SavedApp {
  key: string;
  folder: string;
  appPath: string;
}

export function findSavedApp(): SavedApp {
  const fingerprint = readOutput('npx', ['fingerprint', 'fingerprint:generate', '--platform=ios']);
  const { hash } = JSON.parse(fingerprint) as { hash: string };
  const xcodeVersion = readOutput('xcodebuild', ['-version']);
  const key = createHash('sha256').update(hash).update(xcodeVersion).digest('hex');
  const folder = resolve(SAVED_APPS_FOLDER, key);
  const appPath = resolve(folder, 'RunMyDay.app');
  return { key, folder, appPath };
}

function readOutput(command: string, commandArgs: string[]): string {
  return execFileSync(command, commandArgs, { cwd: APP_FOLDER, encoding: 'utf8' });
}
