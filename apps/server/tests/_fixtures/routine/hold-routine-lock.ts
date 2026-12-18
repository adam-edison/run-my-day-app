import { eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../../../src/database/database.domain';
import { routineEntry } from '../../../src/routine/routine-entry.schema';
import { routine } from '../../../src/routine/routine.schema';
import { createOwnerDatabaseClient } from '../database/test-database';
import { countBlockedSessions, readBackendProcess } from '../task/hold-task-lock';
import type { HeldRoutineLock } from './routine-lock.domain';

export async function holdRoutineLock(routineId: string): Promise<HeldRoutineLock> {
  const { database } = createOwnerDatabaseClient();
  let addTask!: (taskId: string) => void;
  let markLocked!: (holderId: number) => void;
  const taskToAdd = new Promise<string>(resolve => {
    addTask = resolve;
  });
  const locked = new Promise<number>(resolve => {
    markLocked = resolve;
  });
  const transaction = database.transaction(async databaseTransaction => {
    markLocked(await lockRoutineRow(databaseTransaction, routineId));
    const taskId = await taskToAdd;
    const [row] = await databaseTransaction
      .select({ userId: routine.userId })
      .from(routine)
      .where(eq(routine.id, routineId));
    const entry = { routineId, taskId, userId: row?.userId ?? '', position: 0 };
    await databaseTransaction.insert(routineEntry).values(entry);
  });
  const holderId = await Promise.race([locked, transaction.then(() => 0)]);

  return {
    countWaiters: () => countBlockedSessions(database, holderId),
    addTaskAndRelease: async (taskId: string) => {
      addTask(taskId);
      await transaction;
    },
  };
}

async function lockRoutineRow(databaseTransaction: DatabaseTransaction, routineId: string) {
  await databaseTransaction
    .select({ id: routine.id })
    .from(routine)
    .where(eq(routine.id, routineId))
    .for('update');
  return readBackendProcess(databaseTransaction);
}
