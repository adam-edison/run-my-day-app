import type { RestoreConfig } from '../app-config.domain';
import type { ChildProcessClientInterface } from '../child-process/child-process.domain';
import { toPostgresEnv } from '../database/database.domain';
import type { PostgresDumpClientInterface } from './backup.domain';

const DELETE_CURRENT_DATA = `
  drop schema if exists drizzle cascade;
  drop schema public cascade;
  create schema public authorization pg_database_owner;
  grant usage on schema public to public;
`;

interface PostgresDumpClientInput {
  config: RestoreConfig;
  childProcessClient: ChildProcessClientInterface;
}

export class PostgresDumpClient implements PostgresDumpClientInterface {
  private readonly databaseEnv: Record<string, string>;
  private readonly childProcessClient: ChildProcessClientInterface;

  constructor({ config, childProcessClient }: PostgresDumpClientInput) {
    this.databaseEnv = toPostgresEnv(config.database.owner);
    this.childProcessClient = childProcessClient;
  }

  writeDump(dumpPath: string): void {
    const commandArgs = ['--format=custom', `--file=${dumpPath}`, '--no-password'];
    this.childProcessClient.run({ command: 'pg_dump', commandArgs, env: this.databaseEnv });
  }

  checkDump(dumpPath: string): void {
    const commandArgs = ['--file=/dev/null', dumpPath];
    this.childProcessClient.run({ command: 'pg_restore', commandArgs });
  }

  writeRestoreScript(dumpPath: string, scriptPath: string): void {
    const commandArgs = [`--file=${scriptPath}`, dumpPath];
    this.childProcessClient.run({ command: 'pg_restore', commandArgs });
  }

  replaceDatabase(scriptPath: string): void {
    const connectionArgs = ['--no-psqlrc', '--no-password', '--quiet'];
    const transactionArgs = ['--single-transaction', '--set=ON_ERROR_STOP=1'];
    const inputArgs = ['--command', DELETE_CURRENT_DATA, '--file', scriptPath];
    const commandArgs = [...connectionArgs, ...transactionArgs, ...inputArgs];
    this.childProcessClient.run({ command: 'psql', commandArgs, env: this.databaseEnv });
  }
}
