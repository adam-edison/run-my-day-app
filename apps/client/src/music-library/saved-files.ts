import type { ScannedFile } from '@run-my-day/core/music-library';
import type { FileVersion } from '@run-my-day/core/music-library-screen';
import { and, asc, eq } from 'drizzle-orm';

import type { DeviceTransaction } from '../device-data/device-data.domain';
import type { FilePlace, FileTable } from './music-library.domain';
import { catalogTracks, scannedFiles, unaddedFiles } from './music-library.schema';
import { readInPages, ROWS_PER_READ } from './table-pages';

const fileTables = [catalogTracks, unaddedFiles, scannedFiles] as const;

export function saveScannedFile(
  transaction: DeviceTransaction,
  scannedFile: ScannedFile,
  scannedAt: string
): void {
  if (scannedFile.type === 'track') {
    const { folderId, path, ...tags } = scannedFile.track;
    removeFile(transaction, unaddedFiles, { folderId, path });
    transaction
      .insert(catalogTracks)
      .values({ folderId, path, ...tags, addedAt: scannedAt })
      .onConflictDoUpdate({ target: [catalogTracks.folderId, catalogTracks.path], set: tags })
      .run();
    return;
  }

  const { reason, ...place } = scannedFile.file;
  removeFile(transaction, catalogTracks, place);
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
    removeFile(transaction, scannedFiles, place);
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
    otherRows.forEach(({ path }) => removeFile(transaction, table, { folderId, path }));
  }
}

export function removeFolderFiles(transaction: DeviceTransaction, folderId: string): void {
  for (const table of fileTables) {
    const isInFolder = eq(table.folderId, folderId);
    transaction.delete(table).where(isInFolder).run();
  }
}

export function removeAllFiles(transaction: DeviceTransaction): void {
  fileTables.forEach(table => transaction.delete(table).run());
}

function removeFile(
  transaction: DeviceTransaction,
  table: FileTable,
  { folderId, path }: FilePlace
): void {
  const isInFolder = eq(table.folderId, folderId);
  const hasPath = eq(table.path, path);
  const isFile = and(isInFolder, hasPath);
  transaction.delete(table).where(isFile).run();
}
