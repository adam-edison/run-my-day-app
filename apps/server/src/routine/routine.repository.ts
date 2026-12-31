import type {
  RoutineEntryRequest,
  RoutineEntryUpdate,
  RoutineIdRequest,
  RoutineUpdate,
  SavedRoutineEntry,
} from '@run-my-day/core/routine';
import { and, eq, inArray } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  NewRoutine,
  ArchiveChange,
  RoutineRepositoryInput,
  RoutineRepositoryInterface,
  StoredRoutine,
} from './routine.domain';
import { RoutineNotFoundError, toMissingEntryError } from './routine.error';
import { routineEntry } from './routine-entry.schema';
import { routine } from './routine.schema';

const routineColumns = {
  id: routine.id,
  createdAt: routine.createdAt,
  name: routine.name,
  announcesStart: routine.announcesStart,
  announcesEnd: routine.announcesEnd,
  isArchived: routine.isArchived,
};

const entryColumns = {
  id: routineEntry.id,
  routineId: routineEntry.routineId,
  position: routineEntry.position,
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

  async createRoutine({ name, operationId, userId }: NewRoutine): Promise<StoredRoutine> {
    const [row] = await this.transaction
      .insert(routine)
      .values({ id: operationId, name, userId })
      .onConflictDoNothing({ target: routine.id })
      .returning(routineColumns);

    if (row !== undefined) {
      return toSavedRoutine(row, []);
    }

    const routines = await this.findRoutines(userId);
    const firstRoutine = routines.find(saved => saved.id === operationId);
    return firstRoutine ?? this.insertRoutine(name, userId);
  }

  async findRoutines(userId: string): Promise<StoredRoutine[]> {
    const ownedByUser = eq(routine.userId, userId);
    const rows = await this.transaction
      .select(routineColumns)
      .from(routine)
      .where(ownedByUser)
      .orderBy(routine.createdAt, routine.sequence);
    const routineIds = rows.map(row => row.id);
    const entriesByRoutine = await this.findEntriesByRoutine(routineIds, userId);

    return rows.map(row => toSavedRoutine(row, entriesByRoutine.get(row.id) ?? []));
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
    { id, entries, ...fields }: RoutineUpdate,
    userId: string
  ): Promise<StoredRoutine> {
    const matchesRoutine = ownedRoutine(id, userId);
    const [row] = await this.transaction
      .update(routine)
      .set(fields)
      .where(matchesRoutine)
      .returning(routineColumns);

    if (row === undefined) {
      throw new RoutineNotFoundError();
    }

    const belongsToRoutine = ownedEntries([id], userId);
    await this.transaction.delete(routineEntry).where(belongsToRoutine);
    const savedEntries = await this.insertEntries(id, entries, userId);
    return toSavedRoutine(row, savedEntries);
  }

  async setArchived(
    { id }: RoutineIdRequest,
    isArchived: boolean,
    userId: string
  ): Promise<ArchiveChange> {
    const matchesRoutine = ownedRoutine(id, userId);
    const [before] = await this.transaction
      .select({ isArchived: routine.isArchived })
      .from(routine)
      .where(matchesRoutine)
      .for('update');

    if (before === undefined) {
      throw new RoutineNotFoundError();
    }

    await this.transaction.update(routine).set({ isArchived }).where(matchesRoutine);
    return { isChanged: before.isArchived !== isArchived };
  }

  private async insertRoutine(name: string, userId: string): Promise<StoredRoutine> {
    const [row] = await this.transaction
      .insert(routine)
      .values({ name, userId })
      .returning(routineColumns);

    if (row === undefined) {
      throw new Error('PostgreSQL returned no routine after the insert');
    }

    return toSavedRoutine(row, []);
  }

  private async insertEntries(
    routineId: string,
    entries: RoutineEntryUpdate[],
    userId: string
  ): Promise<SavedRoutineEntry[]> {
    if (entries.length === 0) {
      return [];
    }

    const rows = entries.map((entry, position) => ({
      id: entry.id,
      ...toEntryColumns(entry),
      routineId,
      position,
      userId,
    }));
    const keptRows = await this.insertFreeEntries(rows);
    const keptPositions = keptRows.map(row => row.position);
    const takenRows = rows.filter(row => !keptPositions.includes(row.position));
    const rowsWithNewIds = takenRows.map(row => ({ ...row, id: undefined }));
    const newRows = takenRows.length === 0 ? [] : await this.insertFreeEntries(rowsWithNewIds);
    const savedRows = [...keptRows, ...newRows];
    const orderedRows = savedRows.sort((first, second) => first.position - second.position);
    return orderedRows.map(toSavedEntry);
  }

  private insertFreeEntries(rows: (typeof routineEntry.$inferInsert)[]): Promise<EntryRow[]> {
    const insert = this.transaction.insert(routineEntry).values(rows);
    return insert
      .onConflictDoNothing({ target: routineEntry.id })
      .returning(entryColumns)
      .catch(toMissingEntryError);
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
      entriesByRoutine.set(row.routineId, [...entries, toSavedEntry(row)]);
    }

    return entriesByRoutine;
  }
}

function toEntryColumns(entry: RoutineEntryRequest) {
  return 'taskId' in entry
    ? { taskId: entry.taskId, innerRoutineId: null }
    : { taskId: null, innerRoutineId: entry.routineId };
}

function toSavedEntry({ id, taskId, innerRoutineId }: EntryRow): SavedRoutineEntry {
  if (taskId !== null) {
    return { id, taskId };
  }

  if (innerRoutineId !== null) {
    return { id, routineId: innerRoutineId };
  }

  throw new Error('PostgreSQL returned a routine entry with neither a task nor a routine');
}

function toSavedRoutine({ createdAt, ...fields }: RoutineRow, entries: SavedRoutineEntry[]) {
  return { ...fields, createdAt: createdAt.toISOString(), entries };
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
