import type {
  CatalogTrack,
  MusicFolder,
  MusicLibrarySummary,
  ReadFileTags,
} from '../music-library/music-library.domain';

export interface MusicCatalogInterface {
  readSummary(): Promise<MusicLibrarySummary>;
  addFolder(folder: MusicFolder): Promise<void>;
  removeFolder(folderId: string): Promise<void>;
  replaceFolderTracks(folderId: string, tracks: CatalogTrack[]): Promise<void>;
}

export type MusicFolderPick =
  { type: 'picked'; folder: MusicFolder } | { type: 'canceled' } | { type: 'alreadyAdded' };

export interface MusicFileEntry {
  path: string;
  readTags(): Promise<ReadFileTags>;
}

export type OpenedMusicFolder =
  { type: 'opened'; files: MusicFileEntry[] } | { type: 'refused' } | { type: 'missing' };

export interface MusicFolderAccessInterface {
  pickFolder(): Promise<MusicFolderPick>;
  forgetFolder(folderId: string): Promise<void>;
  openFolder(folderId: string): Promise<OpenedMusicFolder>;
}

export interface MusicLibraryPorts {
  catalog: MusicCatalogInterface;
  folderAccess: MusicFolderAccessInterface;
}

export interface ScanProgress {
  readCount: number;
  fileCount: number;
}

export type MusicLibraryNotice =
  | { type: 'folderLimit' }
  | { type: 'alreadyAdded' }
  | { type: 'accessRefused'; folderName: string }
  | { type: 'changeFailed' }
  | { type: 'scanFailed' };

type MusicLibraryScreenPhase =
  'loading' | 'loadFailed' | 'ready' | 'picking' | 'saving' | 'scanning';

interface MusicLibraryScreenContext {
  summary: MusicLibrarySummary;
  missingFolderIds: string[];
  progress: ScanProgress | null;
  notice: MusicLibraryNotice | null;
}

export interface MusicLibraryScreenState extends MusicLibraryScreenContext {
  phase: MusicLibraryScreenPhase;
}

export type MusicLibraryRequestEvent =
  | { type: 'loaded'; summary: MusicLibrarySummary }
  | { type: 'loadFailed' }
  | { type: 'picked'; folder: MusicFolder }
  | { type: 'pickCanceled' }
  | { type: 'alreadyAdded' }
  | { type: 'changed'; summary: MusicLibrarySummary }
  | { type: 'changeFailed' }
  | { type: 'progressed'; progress: ScanProgress }
  | { type: 'scanFailed' }
  | { type: 'scanned'; summary: MusicLibrarySummary; missingFolderIds: string[] }
  | { type: 'accessRefused'; folderName: string };

type MusicLibraryScreenEvent =
  | { type: 'retried' }
  | { type: 'addRequested' }
  | { type: 'removeRequested'; folderId: string }
  | { type: 'scanRequested' }
  | MusicLibraryRequestEvent;

export interface MusicLibraryScreenMachineTypes {
  context: MusicLibraryScreenContext;
  events: MusicLibraryScreenEvent;
}

export interface MusicLibraryScreenPieceInput {
  context: MusicLibraryScreenContext;
  event: MusicLibraryScreenEvent;
}

export type MusicFolderChange =
  { type: 'add'; folder: MusicFolder } | { type: 'remove'; folderId: string };

export interface FolderScan {
  folder: MusicFolder;
  opened: OpenedMusicFolder;
}

export interface ScanReport {
  sendBack: (event: MusicLibraryRequestEvent) => void;
  signal: AbortSignal;
}
