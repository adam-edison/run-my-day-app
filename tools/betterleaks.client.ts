import { spawnSync } from 'node:child_process';

import { BETTERLEAKS_PATH } from './betterleaks-installation';

export class BetterleaksClient {
  scan(commandArgs: string[]) {
    const { status, stdout, stderr } = spawnSync(BETTERLEAKS_PATH, commandArgs, {
      encoding: 'utf8',
    });
    return { exitCode: status, stdout, stderr };
  }
}
