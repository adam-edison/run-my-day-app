import type { FilesRead } from '../music-library/music-library.domain';
import type { FolderCounts, MusicCatalogInterface } from './music-library-screen.domain';

export type ScanOrder =
  { type: 'stop' } | { type: 'giveUp' } | { type: 'pause' } | { type: 'resume' };

export interface ScanControl {
  signal: AbortSignal;
  isStopped(): boolean;
  isClosed(): boolean;
  stop(): void;
  giveUp(): void;
  close(): void;
  untilEnd<Result>(work: Promise<Result>): Promise<Result>;
}

export interface ScanReport {
  reportFolders(counts: FolderCounts): void;
  startFiles(fileCount: number): void;
  countFile(): void;
  pause(): void;
  resume(): void;
}

export interface ScanTiming {
  startedAt: number;
  files: FilesRead;
  beforePause: { readCount: number; elapsed: number } | null;
}

export interface ScanProgressControl {
  control: ScanControl;
  report: ScanReport;
}

export interface ScanRun extends ScanProgressControl {
  catalog: MusicCatalogInterface;
  scannedAt: string;
}
