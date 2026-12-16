import { eq, sql } from 'drizzle-orm';

import type { Database, DatabaseTransaction } from '../../../src/database/database.domain';
import { task } from '../../../src/task/task.schema';
import { createOwnerDatabaseClient } from '../database/test-database';
import type { BackendProcess, BlockedSessionCount, HeldTaskLock } from './task-lock.domain';

export async function holdTaskLock(taskId: string): Promise<HeldTaskLock> {
  const { database } = createOwnerDatabaseClient();
  let release!: () => void;
  let markLocked!: (holderId: number) => void;
  const released = new Promise<void>(resolve => {
    release = resolve;
  });
  const locked = new Promise<number>(resolve => {
    markLocked = resolve;
  });
  const transaction = database.transaction(async databaseTransaction => {
    markLocked(await lockTaskRow(databaseTransaction, taskId));
    await released;
  });
  const holderId = await Promise.race([locked, transaction.then(() => 0)]);

  return {
    countWaiters: () => countBlockedSessions(database, holderId),
    release: async () => {
      release();
      await transaction;
    },
  };
}

async function lockTaskRow(databaseTransaction: DatabaseTransaction, taskId: string) {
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

async function countBlockedSessions(database: Database, holderId: number): Promise<number> {
  const result = await database.execute<BlockedSessionCount>(sql`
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
