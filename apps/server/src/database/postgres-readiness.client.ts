import type { DatabaseMaintenanceConfig } from '../app-config.domain';
import type { ChildProcessClientInterface } from '../child-process/child-process.domain';
import { type DatabaseReadinessClientInterface, toPostgresEnv } from './database.domain';

const CONNECTION_TIMEOUT_SECONDS = 3;
const PROGRAM_TIMEOUT_MILLISECONDS = 10_000;

interface PostgresReadinessClientInput {
  config: DatabaseMaintenanceConfig;
  childProcessClient: ChildProcessClientInterface;
}

export class PostgresReadinessClient implements DatabaseReadinessClientInterface {
  private readonly databaseEnv: Record<string, string>;
  private readonly childProcessClient: ChildProcessClientInterface;

  constructor({ config, childProcessClient }: PostgresReadinessClientInput) {
    this.databaseEnv = toPostgresEnv(config.database.owner);
    this.childProcessClient = childProcessClient;
  }

  checkAcceptingConnections(): void {
    const commandArgs = [`--timeout=${CONNECTION_TIMEOUT_SECONDS}`];
    this.childProcessClient.run({
      command: 'pg_isready',
      commandArgs,
      env: this.databaseEnv,
      timeoutMilliseconds: PROGRAM_TIMEOUT_MILLISECONDS,
    });
  }
}
