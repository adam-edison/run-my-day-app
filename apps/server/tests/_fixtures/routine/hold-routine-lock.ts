import { eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../../../src/database/database.domain';
import { routineEntry } from '../../../src/routine/routine-entry.schema';
import { routine } from '../../../src/routine/routine.schema';
import { createOwnerDatabaseClient } from '../database/test-database';
import type { HeldRoutineLock } from './routine-lock.domain';

export async function holdRoutineLock(routineId: string): Promise<HeldRoutineLock> {
  const { database } = createOwnerDatabaseClient();
  let addTask!: (taskId: string) => void;
  let markLocked!: () => void;
  const taskToAdd = new Promise<string>(resolve => {
    addTask = resolve;
  });
  const locked = new Promise<void>(resolve => {
    markLocked = resolve;
  });
  const transaction = database.transaction(async databaseTransaction => {
    await lockRoutineRow(databaseTransaction, routineId);
    markLocked();
    const taskId = await taskToAdd;
    const [row] = await databaseTransaction
      .select({ userId: routine.userId })
      .from(routine)
      .where(eq(routine.id, routineId));
    const entry = { routineId, taskId, userId: row?.userId ?? '', position: 0 };
    await databaseTransaction.insert(routineEntry).values(entry);
  });
  await Promise.race([locked, transaction]);

  return {
    addTaskAndRelease: async (taskId: string) => {
      addTask(taskId);
      await transaction;
    },
  };
}

async function lockRoutineRow(
  databaseTransaction: DatabaseTransaction,
  routineId: string
): Promise<void> {
  await databaseTransaction
    .select({ id: routine.id })
    .from(routine)
    .where(eq(routine.id, routineId))
    .for('update');
}
