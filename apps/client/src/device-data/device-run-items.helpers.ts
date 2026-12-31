import type { SavedRun } from '@run-my-day/core/routine-run';
import { and, eq, gte, sql } from 'drizzle-orm';

import type { DeviceTransaction } from './device-data.domain';
import { deviceRun, deviceRunItem } from './device-data.schema';
import type { ItemPlace, RunItemRow } from './device-run.domain';

const LONGEST_READ = 200_000;

const MOST_ROWS_IN_READ = 500;

const MOST_ROWS_IN_WRITE = 500;

export function readRun(transaction: DeviceTransaction, id: string): SavedRun {
  const isRun = eq(deviceRun.id, id);
  const row = transaction.select().from(deviceRun).where(isRun).get();

  if (row === undefined) {
    throw new Error('The device database has no run with this id');
  }

  const lists = new Map<string, unknown[]>();
  readItemRows(transaction, id).forEach(({ list, item }) => {
    lists.set(list, lists.get(list) ?? []);
    lists.get(list)?.push(item);
  });
  return { ...row.run, ...Object.fromEntries(lists) };
}

export function writeRun(transaction: DeviceTransaction, run: SavedRun, saved?: SavedRun): void {
  const details = withEmptyLists(run);
  const update = { target: deviceRun.id, set: { run: details } };
  transaction
    .insert(deviceRun)
    .values({ id: run.runId, run: details })
    .onConflictDoUpdate(update)
    .run();

  if (saved === undefined) {
    deleteItems(transaction, run.runId);
  }

  const savedLists = saved === undefined ? new Map<string, unknown[]>() : toLists(saved);
  const lists = toLists(run);
  deleteLeftItems(transaction, run.runId, { lists, savedLists });
  const rows = [...lists].flatMap(([list, items]) => {
    const savedItems = savedLists.get(list) ?? [];
    const placed = items.map((item, position) => ({ runId: run.runId, list, position, item }));
    return placed.filter(({ item, position }) => item !== savedItems[position]);
  });
  insertItems(transaction, rows);
}

export function deleteRun(transaction: DeviceTransaction, id: string): void {
  const isRun = eq(deviceRun.id, id);
  transaction.delete(deviceRun).where(isRun).run();
  deleteItems(transaction, id);
}

export function replaceRuns(transaction: DeviceTransaction, runs: SavedRun[]): void {
  transaction.delete(deviceRun).run();
  transaction.delete(deviceRunItem).run();
  runs.forEach(run => writeRun(transaction, run));
}

function readItemRows(transaction: DeviceTransaction, runId: string): RunItemRow[] {
  const rows: RunItemRow[] = [];
  let read = readNextRows(transaction, runId, { list: '', position: 0 });

  while (read.length > 0) {
    rows.push(...read);
    read = readNextRows(transaction, runId, read.at(-1)!);
  }

  return rows;
}

function readNextRows(
  transaction: DeviceTransaction,
  runId: string,
  after: ItemPlace
): RunItemRow[] {
  const { list, position, item } = deviceRunItem;
  const isOfRun = eq(deviceRunItem.runId, runId);
  const isAfter = sql`(${list}, ${position}) > (${after.list}, ${after.position})`;
  const isNext = and(isOfRun, isAfter);
  const length = sql<number>`length(${item})`;
  const places = transaction
    .select({ length })
    .from(deviceRunItem)
    .where(isNext)
    .orderBy(list, position)
    .limit(MOST_ROWS_IN_READ)
    .all();
  const lengths = places.map(place => place.length);
  const rowCount = countRowsInRead(lengths);
  return transaction
    .select()
    .from(deviceRunItem)
    .where(isNext)
    .orderBy(list, position)
    .limit(rowCount)
    .all();
}

function countRowsInRead(lengths: number[]): number {
  let total = 0;
  const firstLeftOut = lengths.findIndex((length, index) => {
    total += length;
    return index > 0 && total > LONGEST_READ;
  });
  return firstLeftOut === -1 ? lengths.length : firstLeftOut;
}

function deleteItems(transaction: DeviceTransaction, runId: string): void {
  const isOfRun = eq(deviceRunItem.runId, runId);
  transaction.delete(deviceRunItem).where(isOfRun).run();
}

function deleteLeftItems(
  transaction: DeviceTransaction,
  runId: string,
  { lists, savedLists }: Record<'lists' | 'savedLists', Map<string, unknown[]>>
): void {
  savedLists.forEach((savedItems, list) => {
    const length = lists.get(list)?.length ?? 0;

    if (savedItems.length > length) {
      const isOfRun = eq(deviceRunItem.runId, runId);
      const isInList = eq(deviceRunItem.list, list);
      const isLeft = gte(deviceRunItem.position, length);
      const isLeftInList = and(isOfRun, isInList, isLeft);
      transaction.delete(deviceRunItem).where(isLeftInList).run();
    }
  });
}

function insertItems(transaction: DeviceTransaction, rows: RunItemRow[]): void {
  const { runId, list, position } = deviceRunItem;
  const update = { target: [runId, list, position], set: { item: sql`excluded.item` } };

  for (let start = 0; start < rows.length; start += MOST_ROWS_IN_WRITE) {
    const values = rows.slice(start, start + MOST_ROWS_IN_WRITE);
    transaction.insert(deviceRunItem).values(values).onConflictDoUpdate(update).run();
  }
}

function toLists(run: SavedRun): Map<string, unknown[]> {
  const fields: [string, unknown][] = Object.entries(run);
  const lists = fields.flatMap(([name, value]): [string, unknown[]][] =>
    Array.isArray(value) ? [[name, value]] : []
  );
  return new Map(lists);
}

function withEmptyLists(run: SavedRun): SavedRun {
  const names = [...toLists(run).keys()];
  const emptyFields = names.map(name => [name, []]);
  const emptyLists = Object.fromEntries(emptyFields);
  return { ...run, ...emptyLists };
}
