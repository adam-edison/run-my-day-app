import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';

export type Database = NodePgDatabase & { $client: Pool };

export type DatabaseTransaction = Parameters<Parameters<Database['transaction']>[0]>[0];

export interface UserTransaction<Result> {
  userId: string;
  run: (transaction: DatabaseTransaction) => Promise<Result>;
}

export interface DatabaseClientInterface {
  checkAppRole(): Promise<void>;
  runAsUser<Result>(userTransaction: UserTransaction<Result>): Promise<Result>;
  close(): Promise<void>;
}
