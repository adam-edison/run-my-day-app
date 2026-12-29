import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { quoteWords } from './shell-text.domain';

const PROGRAM_PATH = join(import.meta.dirname, 'run-app-copy-entrance.script.ts');

export const START_HAND_TEST_PATH = '/api/start-hand-test';

interface AppCopyEntrance {
  port: number;
  appPort: number;
  appVersion: string;
}

export interface EntranceInput extends AppCopyEntrance {
  startPath: string;
}

export function writeEntranceCommand({ port, appPort, appVersion }: AppCopyEntrance): string {
  const program = readFileSync(PROGRAM_PATH, 'utf8');
  const input: EntranceInput = { port, appPort, appVersion, startPath: START_HAND_TEST_PATH };
  return quoteWords([
    'node',
    '--input-type=module-typescript',
    '--eval',
    program,
    JSON.stringify(input),
  ]);
}
