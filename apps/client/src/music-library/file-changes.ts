import type { FileChange } from '@run-my-day/core/track-file';
import { and, asc, eq } from 'drizzle-orm';

import type { DeviceTransaction } from '../device-data/device-data.domain';
import { readInPages, ROWS_PER_READ, toPages } from '../device-data/table-pages';
import type { FilePlace } from './music-library.domain';
import { catalogTracks, fileChanges } from './music-library.schema';

export function saveFileChange(
  transaction: DeviceTransaction,
  { folderId, path }: FilePlace
): void {
  const isInFolder = eq(catalogTracks.folderId, folderId);
  const hasPath = eq(catalogTracks.path, path);
  const isFile = and(isInFolder, hasPath);
  const trackBefore = transaction.select().from(catalogTracks).where(isFile).get() ?? null;
  transaction
    .insert(fileChanges)
    .values({ folderId, path, trackBefore })
    .onConflictDoNothing()
    .run();
}

export function finishFileChanges(transaction: DeviceTransaction, folderId: string): void {
  const isInFolder = eq(fileChanges.folderId, folderId);
  transaction.update(fileChanges).set({ isScanFinished: true }).where(isInFolder).run();
}

export function readFileChanges(transaction: DeviceTransaction): FileChange[] {
  const byFile = [asc(fileChanges.folderId), asc(fileChanges.path)];
  return readInPages(offset =>
    transaction
      .select()
      .from(fileChanges)
      .orderBy(...byFile)
      .limit(ROWS_PER_READ)
      .offset(offset)
      .all()
  );
}

export function replaceFileChanges(transaction: DeviceTransaction, changes: FileChange[]): void {
  transaction.delete(fileChanges).run();
  toPages(changes).forEach(page => transaction.insert(fileChanges).values(page).run());
}
