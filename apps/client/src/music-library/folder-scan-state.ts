import type { CatalogTrack } from '@run-my-day/core/music-library';
import { and, asc, eq, isNotNull, isNull } from 'drizzle-orm';

import type { DeviceTransaction } from '../device-data/device-data.domain';
import { readInPages, ROWS_PER_READ, toPages } from '../device-data/table-pages';
import { readPlayableTracks } from './catalog-tracks';
import type { FolderScanState } from './music-library.domain';
import { musicFolders, tracksBeforeScan } from './music-library.schema';

export function startFolderScan(transaction: DeviceTransaction, folderId: string): void {
  const isFolder = eq(musicFolders.id, folderId);
  const hasNoOpenScan = isNull(musicFolders.openScan);
  const isUnopened = and(isFolder, hasNoOpenScan);
  const unopened = transaction.select().from(musicFolders).where(isUnopened).get();

  if (unopened !== undefined) {
    const tracks = readPlayableTracks(transaction).filter(track => track.folderId === folderId);
    saveTracksBeforeScan(transaction, tracks);
  }

  transaction.update(musicFolders).set({ openScan: 'started' }).where(isFolder).run();
}

export function finishFolderScan(transaction: DeviceTransaction, folderId: string): void {
  const isFolder = eq(musicFolders.id, folderId);
  const hasOpenScan = isNotNull(musicFolders.openScan);
  const isOpen = and(isFolder, hasOpenScan);
  transaction.update(musicFolders).set({ openScan: 'finished' }).where(isOpen).run();
}

export function readFolderScanState(transaction: DeviceTransaction): FolderScanState {
  const folders = transaction.select().from(musicFolders).all();
  const openFolders = folders.filter(folder => folder.openScan !== null);
  const startedFolders = openFolders.filter(folder => folder.openScan === 'started');
  return {
    openFolderIds: openFolders.map(folder => folder.id),
    startedFolderIds: startedFolders.map(folder => folder.id),
  };
}

export function closeFinishedScans(
  transaction: DeviceTransaction,
  openTracks: CatalogTrack[]
): void {
  const isFinished = eq(musicFolders.openScan, 'finished');
  transaction.update(musicFolders).set({ openScan: null }).where(isFinished).run();
  transaction.delete(tracksBeforeScan).run();
  saveTracksBeforeScan(transaction, openTracks);
}

export function readTracksBeforeScan(transaction: DeviceTransaction): CatalogTrack[] {
  const byFile = [asc(tracksBeforeScan.folderId), asc(tracksBeforeScan.path)];
  const rows = readInPages(offset =>
    transaction
      .select()
      .from(tracksBeforeScan)
      .orderBy(...byFile)
      .limit(ROWS_PER_READ)
      .offset(offset)
      .all()
  );
  return rows.map(row => row.track);
}

function saveTracksBeforeScan(transaction: DeviceTransaction, tracks: CatalogTrack[]): void {
  const rows = tracks.map(track => ({ folderId: track.folderId, path: track.path, track }));
  toPages(rows).forEach(page => transaction.insert(tracksBeforeScan).values(page).run());
}
