import { eq, sql } from 'drizzle-orm';

import type {
  Database,
  DatabaseTransaction,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';
import { task } from '../../src/task/task.schema';
import type { BackendProcess, BlockedSessionCount, HeldTaskLock } from './task-lock.domain';

export class TaskLockRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async holdTaskLock(taskId: string): Promise<HeldTaskLock> {
    let release!: () => void;
    let markLocked!: (holderId: number) => void;
    const released = new Promise<void>(resolve => {
      release = resolve;
    });
    const locked = new Promise<number>(resolve => {
      markLocked = resolve;
    });
    const transaction = this.database.transaction(async databaseTransaction => {
      markLocked(await this.lockRow(databaseTransaction, taskId));
      await released;
    });
    const holderId = await Promise.race([locked, transaction.then(() => 0)]);

    return {
      countWaiters: () => this.countBlockedSessions(holderId),
      release: async () => {
        release();
        await transaction;
      },
    };
  }

  private async lockRow(databaseTransaction: DatabaseTransaction, taskId: string) {
    const rows = await databaseTransaction
      .select({ id: task.id })
      .from(task)
      .where(eq(task.id, taskId))
      .for('update');

    if (rows.length === 0) {
      throw new Error('No task has the ID ' + taskId + '.');
    }

    const result = await databaseTransaction.execute<BackendProcess>(
      sql`SELECT pg_backend_pid() AS pid`
    );
    return result.rows[0]?.pid ?? 0;
  }

  private async countBlockedSessions(holderId: number): Promise<number> {
    const result = await this.database.execute<BlockedSessionCount>(sql`
      WITH RECURSIVE blocked (pid) AS (
        SELECT pid FROM pg_stat_activity WHERE ${holderId} = ANY (pg_blocking_pids(pid))
        UNION
        SELECT activity.pid
        FROM pg_stat_activity AS activity
        JOIN blocked ON blocked.pid = ANY (pg_blocking_pids(activity.pid))
      )
      SELECT count(*)::int AS count FROM blocked
    `);
    return result.rows[0]?.count ?? 0;
  }
}
