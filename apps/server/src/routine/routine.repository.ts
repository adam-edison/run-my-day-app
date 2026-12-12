import type { RoutineEntryRequest, UpdateRoutineRequest } from '@run-my-day/core/routine';
import { and, eq, inArray } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  NewRoutine,
  RoutineRepositoryInput,
  RoutineRepositoryInterface,
  SavedRoutine,
  SavedRoutineEntry,
} from './routine.domain';
import { RoutineNotFoundError } from './routine.error';
import { routineEntry } from './routine-entry.schema';
import { routine } from './routine.schema';

const routineColumns = {
  id: routine.id,
  createdAt: routine.createdAt,
  name: routine.name,
};

const entryColumns = {
  id: routineEntry.id,
  routineId: routineEntry.routineId,
  position: routineEntry.position,
  loopCount: routineEntry.loopCount,
  taskId: routineEntry.taskId,
  innerRoutineId: routineEntry.innerRoutineId,
};

type RoutineRow = Pick<typeof routine.$inferSelect, keyof typeof routineColumns>;

type EntryRow = Pick<typeof routineEntry.$inferSelect, keyof typeof entryColumns>;

export class RoutineRepository implements RoutineRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: RoutineRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async createRoutine({ name, userId }: NewRoutine): Promise<SavedRoutine> {
    const [row] = await this.transaction
      .insert(routine)
      .values({ name, userId })
      .returning(routineColumns);

    if (row === undefined) {
      throw new Error('PostgreSQL returned no routine after inserting it');
    }

    return this.toRoutine(row, []);
  }

  async findRoutines(userId: string): Promise<SavedRoutine[]> {
    const ownedByUser = eq(routine.userId, userId);
    const rows = await this.transaction
      .select(routineColumns)
      .from(routine)
      .where(ownedByUser)
      .orderBy(routine.createdAt, routine.id);
    const routineIds = rows.map(row => row.id);
    const entriesByRoutine = await this.findEntriesByRoutine(routineIds, userId);

    return rows.map(row => this.toRoutine(row, entriesByRoutine.get(row.id) ?? []));
  }

  async lockRoutines(userId: string): Promise<void> {
    const ownedByUser = eq(routine.userId, userId);
    await this.transaction
      .select({ id: routine.id })
      .from(routine)
      .where(ownedByUser)
      .orderBy(routine.id)
      .for('update');
  }

  async updateRoutine(
    { id, name, entries }: UpdateRoutineRequest,
    userId: string
  ): Promise<SavedRoutine> {
    const matchesRoutine = ownedRoutine(id, userId);
    const [row] = await this.transaction
      .update(routine)
      .set({ name })
      .where(matchesRoutine)
      .returning(routineColumns);

    if (row === undefined) {
      throw new RoutineNotFoundError();
    }

    const belongsToRoutine = ownedEntries([id], userId);
    await this.transaction.delete(routineEntry).where(belongsToRoutine);
    const savedEntries = await this.insertEntries(id, entries, userId);
    return this.toRoutine(row, savedEntries);
  }

  private async insertEntries(
    routineId: string,
    entries: RoutineEntryRequest[],
    userId: string
  ): Promise<SavedRoutineEntry[]> {
    if (entries.length === 0) {
      return [];
    }

    const rows = entries.map((entry, position) => ({
      ...toEntryColumns(entry),
      routineId,
      position,
      userId,
    }));
    const savedRows = await this.transaction
      .insert(routineEntry)
      .values(rows)
      .returning(entryColumns);
    const orderedRows = savedRows.sort((first, second) => first.position - second.position);
    return orderedRows.map(this.toEntry);
  }

  private async findEntriesByRoutine(
    routineIds: string[],
    userId: string
  ): Promise<Map<string, SavedRoutineEntry[]>> {
    const entriesByRoutine = new Map<string, SavedRoutineEntry[]>();

    if (routineIds.length === 0) {
      return entriesByRoutine;
    }

    const belongsToRoutines = ownedEntries(routineIds, userId);
    const rows = await this.transaction
      .select(entryColumns)
      .from(routineEntry)
      .where(belongsToRoutines)
      .orderBy(routineEntry.position);

    for (const row of rows) {
      const entries = entriesByRoutine.get(row.routineId) ?? [];
      entriesByRoutine.set(row.routineId, [...entries, this.toEntry(row)]);
    }

    return entriesByRoutine;
  }

  private toEntry({ id, loopCount, taskId, innerRoutineId }: EntryRow): SavedRoutineEntry {
    if (taskId !== null) {
      return { id, loopCount, taskId };
    }

    if (innerRoutineId !== null) {
      return { id, loopCount, routineId: innerRoutineId };
    }

    throw new Error('PostgreSQL returned a routine entry with neither a task nor a routine');
  }

  private toRoutine({ id, createdAt, name }: RoutineRow, entries: SavedRoutineEntry[]) {
    return { id, createdAt: createdAt.toISOString(), name, entries };
  }
}

function toEntryColumns(entry: RoutineEntryRequest) {
  const { id, loopCount } = entry;

  if ('taskId' in entry) {
    return { id, loopCount, taskId: entry.taskId };
  }

  return { id, loopCount, innerRoutineId: entry.routineId };
}

function ownedRoutine(id: string, userId: string) {
  const matchesId = eq(routine.id, id);
  const ownedByUser = eq(routine.userId, userId);
  return and(matchesId, ownedByUser);
}

function ownedEntries(routineIds: string[], userId: string) {
  const belongsToRoutines = inArray(routineEntry.routineId, routineIds);
  const ownedByUser = eq(routineEntry.userId, userId);
  return and(belongsToRoutines, ownedByUser);
}
