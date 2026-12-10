import { writeFile } from 'node:fs/promises';

import type { ReadyFileClientInterface } from './database-maintenance.domain';

const READY_FILE_PATH = '/run/run-my-day/ready';

export class ReadyFileClient implements ReadyFileClientInterface {
  async writeReadyFile(): Promise<void> {
    await writeFile(READY_FILE_PATH, '');
  }
}
