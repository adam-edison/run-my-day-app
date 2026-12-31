import type { ScannedFile } from '@run-my-day/core/music-library';
import type { FileVersion } from '@run-my-day/core/music-library-screen';
import { and, asc, eq } from 'drizzle-orm';

import type { DeviceTransaction } from '../device-data/device-data.domain';
import type { FilePlace, FileTable } from './music-library.domain';
import { readInPages, ROWS_PER_READ } from '../device-data/table-pages';
import {
  catalogTracks,
  tracksBeforeScan,
  scannedFiles,
  unaddedFiles,
} from './music-library.schema';

const fileTables = [catalogTracks, unaddedFiles, scannedFiles] as const;

const clearedTables = [...fileTables, tracksBeforeScan] as const;

export function saveScannedFile(
  transaction: DeviceTransaction,
  scannedFile: ScannedFile,
  scannedAt: string
): void {
  if (scannedFile.type === 'track') {
    const { folderId, path, ...tags } = scannedFile.track;
    removeRow(transaction, unaddedFiles, { folderId, path });
    transaction
      .insert(catalogTracks)
      .values({ folderId, path, ...tags, addedAt: scannedAt })
      .onConflictDoUpdate({
        target: [catalogTracks.folderId, catalogTracks.path],
        set: { ...tags, isMissing: false },
      })
      .run();
    return;
  }

  const { reason, ...place } = scannedFile.file;
  removeRow(transaction, catalogTracks, place);
  transaction
    .insert(unaddedFiles)
    .values({ ...place, reason })
    .onConflictDoUpdate({ target: [unaddedFiles.folderId, unaddedFiles.path], set: { reason } })
    .run();
}

export function saveFileVersion(
  transaction: DeviceTransaction,
  place: FilePlace,
  version: FileVersion | null
): void {
  if (version === null) {
    removeRow(transaction, scannedFiles, place);
    return;
  }

  transaction
    .insert(scannedFiles)
    .values({ ...place, ...version })
    .onConflictDoUpdate({ target: [scannedFiles.folderId, scannedFiles.path], set: version })
    .run();
}

export function removeOtherFiles(
  transaction: DeviceTransaction,
  folderId: string,
  keptPaths: ReadonlySet<string>
): void {
  for (const table of fileTables) {
    const isInFolder = eq(table.folderId, folderId);
    const byPath = asc(table.path);
    const rows = readInPages(offset =>
      transaction
        .select({ path: table.path })
        .from(table)
        .where(isInFolder)
        .orderBy(byPath)
        .limit(ROWS_PER_READ)
        .offset(offset)
        .all()
    );
    const otherRows = rows.filter(({ path }) => !keptPaths.has(path));
    otherRows.forEach(({ path }) => removeRow(transaction, table, { folderId, path }));
  }
}

export function markFileMissing(
  transaction: DeviceTransaction,
  { folderId, path }: FilePlace
): void {
  const isInFolder = eq(catalogTracks.folderId, folderId);
  const hasPath = eq(catalogTracks.path, path);
  const isFile = and(isInFolder, hasPath);
  transaction.update(catalogTracks).set({ isMissing: true }).where(isFile).run();
  removeRow(transaction, scannedFiles, { folderId, path });
}

export function restoreMissingFile(
  transaction: DeviceTransaction,
  { folderId, path }: FilePlace
): number {
  const isInFolder = eq(catalogTracks.folderId, folderId);
  const hasPath = eq(catalogTracks.path, path);
  const isMissing = eq(catalogTracks.isMissing, true);
  const isMissingFile = and(isInFolder, hasPath, isMissing);
  const restored = transaction
    .update(catalogTracks)
    .set({ isMissing: false })
    .where(isMissingFile)
    .returning({ path: catalogTracks.path })
    .all();
  return restored.length;
}

export function removeFolderFiles(transaction: DeviceTransaction, folderId: string): void {
  for (const table of clearedTables) {
    const isInFolder = eq(table.folderId, folderId);
    transaction.delete(table).where(isInFolder).run();
  }
}

export function removeAllFiles(transaction: DeviceTransaction): void {
  clearedTables.forEach(table => transaction.delete(table).run());
}

function removeRow(
  transaction: DeviceTransaction,
  table: FileTable,
  { folderId, path }: FilePlace
): void {
  const isInFolder = eq(table.folderId, folderId);
  const hasPath = eq(table.path, path);
  const isFile = and(isInFolder, hasPath);
  transaction.delete(table).where(isFile).run();
}
