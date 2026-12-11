import type { RestoreConfig } from '../app-config.domain';
import type { ChildProcessClientInterface } from '../child-process/child-process.domain';
import { type DatabaseConnection, toPostgresEnv } from '../database/database.domain';
import type { PostgresDumpClientInterface } from './backup.domain';

interface PostgresDumpClientInput {
  config: RestoreConfig;
  childProcessClient: ChildProcessClientInterface;
}

export class PostgresDumpClient implements PostgresDumpClientInterface {
  private readonly owner: DatabaseConnection;
  private readonly childProcessClient: ChildProcessClientInterface;

  constructor({ config, childProcessClient }: PostgresDumpClientInput) {
    this.owner = config.database.owner;
    this.childProcessClient = childProcessClient;
  }

  writeDump(dumpPath: string): void {
    const commandArgs = ['--format=custom', `--file=${dumpPath}`, '--no-password'];
    this.childProcessClient.run({
      command: 'pg_dump',
      commandArgs,
      env: toPostgresEnv(this.owner),
    });
  }

  checkDump(dumpPath: string): void {
    const commandArgs = ['--file=/dev/null', dumpPath];
    this.childProcessClient.run({ command: 'pg_restore', commandArgs });
  }
}
