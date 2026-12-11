import type { RestoreConfig } from '../app-config.domain';
import type { ChildProcessClientInterface } from '../child-process/child-process.domain';
import { type DatabaseConnection, toPostgresEnv } from '../database/database.domain';
import type { PostgresRestoreClientInterface } from './backup.domain';

const DELETE_CURRENT_DATA = `
  drop schema if exists drizzle cascade;
  drop schema public cascade;
  create schema public authorization pg_database_owner;
  grant usage on schema public to public;
`;

interface PostgresRestoreClientInput {
  config: RestoreConfig;
  childProcessClient: ChildProcessClientInterface;
}

export class PostgresRestoreClient implements PostgresRestoreClientInterface {
  private readonly owner: DatabaseConnection;
  private readonly childProcessClient: ChildProcessClientInterface;

  constructor({ config, childProcessClient }: PostgresRestoreClientInput) {
    this.owner = config.database.owner;
    this.childProcessClient = childProcessClient;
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

    this.childProcessClient.run({ command: 'psql', commandArgs, env: toPostgresEnv(this.owner) });
  }
}
