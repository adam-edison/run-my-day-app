import type { Block, BlockEntry, BlockIdRequest, BlockUpdate } from '@run-my-day/core/block';
import { and, eq, inArray } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import { routine } from '../routine/routine.schema';
import { taskView } from '../task-view/task-view.schema';
import type { BlockRepositoryInput, BlockRepositoryInterface, NewBlock } from './block.domain';
import { BlockNotFoundError, toNameTakenError } from './block.error';
import { blockEntry } from './block-entry.schema';
import { block } from './block.schema';

const blockColumns = {
  id: block.id,
  createdAt: block.createdAt,
  name: block.name,
  isArchived: block.isArchived,
  bufferMinutes: block.bufferMinutes,
  isRepeating: block.isRepeating,
};

const entryColumns = {
  id: blockEntry.id,
  blockId: blockEntry.blockId,
  routineId: blockEntry.routineId,
  taskViewId: blockEntry.taskViewId,
  limitUnit: blockEntry.limitUnit,
  limitCount: blockEntry.limitCount,
};

type NewEntryRow = typeof blockEntry.$inferInsert;

type BlockRow = Pick<typeof block.$inferSelect, keyof typeof blockColumns>;

type EntryRow = Pick<typeof blockEntry.$inferSelect, keyof typeof entryColumns>;

export class BlockRepository implements BlockRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: BlockRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async createBlock({ operationId, name, userId }: NewBlock): Promise<Block> {
    const [row] = await this.transaction
      .insert(block)
      .values({ id: operationId, name, userId })
      .returning(blockColumns)
      .catch((error: unknown) => {
        throw toNameTakenError(error, name);
      });

    if (row === undefined) {
      throw new Error('PostgreSQL returned no block after inserting it');
    }

    return toBlock(row, []);
  }

  async findBlocks(userId: string): Promise<Block[]> {
    const ownedByUser = eq(block.userId, userId);
    const rows = await this.transaction
      .select(blockColumns)
      .from(block)
      .where(ownedByUser)
      .orderBy(block.createdAt, block.sequence);
    return this.withEntries(rows, userId);
  }

  async getBlock({ id }: BlockIdRequest, userId: string): Promise<Block> {
    const matchesBlock = ownedBlock(id, userId);
    const rows = await this.transaction.select(blockColumns).from(block).where(matchesBlock);
    const [found] = await this.withEntries(rows, userId);

    if (found === undefined) {
      throw new BlockNotFoundError();
    }

    return found;
  }

  async lockBlocks(userId: string): Promise<void> {
    const ownedByUser = eq(block.userId, userId);
    await this.transaction
      .select({ id: block.id })
      .from(block)
      .where(ownedByUser)
      .orderBy(block.id)
      .for('update');
  }

  async updateBlock({ id, entries, ...fields }: BlockUpdate, userId: string): Promise<void> {
    const matchesBlock = ownedBlock(id, userId);
    await this.transaction
      .update(block)
      .set(fields)
      .where(matchesBlock)
      .catch((error: unknown) => {
        throw toNameTakenError(error, fields.name);
      });
    const belongsToBlock = ownedEntries([id], userId);
    await this.transaction.delete(blockEntry).where(belongsToBlock);
    const knownEntries = await this.findKnownEntries(entries, userId);

    if (knownEntries.length > 0) {
      const rows = knownEntries.map((entry, position) => ({
        id: entry.id,
        ...toEntryColumns(entry),
        blockId: id,
        position,
        userId,
      }));
      await this.insertEntryRows(rows);
    }
  }

  async setArchived({ id }: BlockIdRequest, isArchived: boolean, userId: string): Promise<void> {
    const matchesBlock = ownedBlock(id, userId);
    await this.transaction.update(block).set({ isArchived }).where(matchesBlock);
  }

  private async findKnownEntries(entries: BlockEntry[], userId: string): Promise<BlockEntry[]> {
    const routineIds = entries.flatMap(entry => ('routineId' in entry ? [entry.routineId] : []));
    const viewIds = entries.flatMap(entry =>
      'routineId' in entry || entry.taskViewId === null ? [] : [entry.taskViewId]
    );
    const isNamedRoutine = inArray(routine.id, routineIds);
    const isOwnRoutine = eq(routine.userId, userId);
    const isNamedView = inArray(taskView.id, viewIds);
    const isOwnView = eq(taskView.userId, userId);
    const matchesRoutine = and(isNamedRoutine, isOwnRoutine);
    const matchesView = and(isNamedView, isOwnView);
    const routines = await this.transaction
      .select({ id: routine.id })
      .from(routine)
      .where(matchesRoutine)
      .for('key share');
    const views = await this.transaction
      .select({ id: taskView.id })
      .from(taskView)
      .where(matchesView)
      .for('key share');
    const namedIds = [...routines, ...views].map(row => row.id);
    const knownIds = new Set<string | null>([...namedIds, null]);
    return entries.filter(entry =>
      knownIds.has('routineId' in entry ? entry.routineId : entry.taskViewId)
    );
  }

  private async insertEntryRows(rows: NewEntryRow[]): Promise<void> {
    const keptRows = await this.transaction
      .insert(blockEntry)
      .values(rows)
      .onConflictDoNothing({ target: blockEntry.id })
      .returning({ position: blockEntry.position });
    const keptPositions = keptRows.map(row => row.position);
    const takenRows = rows.filter(row => !keptPositions.includes(row.position));

    if (takenRows.length > 0) {
      const rowsWithNewIds = takenRows.map(row => ({ ...row, id: undefined }));
      await this.transaction.insert(blockEntry).values(rowsWithNewIds);
    }
  }

  private async withEntries(rows: BlockRow[], userId: string): Promise<Block[]> {
    if (rows.length === 0) {
      return [];
    }

    const blockIds = rows.map(row => row.id);
    const belongsToBlocks = ownedEntries(blockIds, userId);
    const entryRows = await this.transaction
      .select(entryColumns)
      .from(blockEntry)
      .where(belongsToBlocks)
      .orderBy(blockEntry.position);
    return rows.map(row => {
      const ownRows = entryRows.filter(entry => entry.blockId === row.id);
      const entries = ownRows.map(toBlockEntry);
      return toBlock(row, entries);
    });
  }
}

function toEntryColumns(entry: BlockEntry) {
  if ('routineId' in entry) {
    return { kind: 'routine' as const, routineId: entry.routineId };
  }

  const { taskViewId, limit } = entry;
  const limitColumns = { limitUnit: limit?.unit, limitCount: limit?.count };
  return { kind: 'view' as const, taskViewId, ...limitColumns };
}

function toBlockEntry({ id, routineId, taskViewId, limitUnit, limitCount }: EntryRow): BlockEntry {
  if (routineId !== null) {
    return { id, routineId };
  }

  const hasLimit = limitUnit !== null && limitCount !== null;
  return { id, taskViewId, limit: hasLimit ? { unit: limitUnit, count: limitCount } : null };
}

function toBlock({ createdAt, ...row }: BlockRow, entries: BlockEntry[]): Block {
  return { ...row, createdAt: createdAt.toISOString(), entries };
}

function ownedBlock(id: string, userId: string) {
  const matchesId = eq(block.id, id);
  const ownedByUser = eq(block.userId, userId);
  return and(matchesId, ownedByUser);
}

function ownedEntries(blockIds: string[], userId: string) {
  const belongsToBlocks = inArray(blockEntry.blockId, blockIds);
  const ownedByUser = eq(blockEntry.userId, userId);
  return and(belongsToBlocks, ownedByUser);
}
