import type {
  FilesRead,
  MusicFolder,
  MusicFolderProblem,
  MusicLibrarySummary,
  PickedMusicFolder,
  ReadFileTags,
  ScannedFile,
  TimeLeft,
} from '../music-library/music-library.domain';

export type FolderScanResult =
  | { type: 'read'; folderId: string; paths: string[] }
  | { type: 'notOpened'; folderId: string; problem: MusicFolderProblem };

export interface FileVersion {
  size: number;
  modifiedAt: number;
}

export interface SavedFile {
  path: string;
  version: FileVersion;
}

export interface FileScanResult {
  scannedFile: ScannedFile;
  version: FileVersion | null;
}

export interface MusicCatalogInterface {
  readSummary(): Promise<MusicLibrarySummary>;
  addFolder(folder: PickedMusicFolder): Promise<void>;
  removeFolder(folderId: string): Promise<void>;
  readSavedFiles(folderId: string): Promise<SavedFile[]>;
  saveFile(result: FileScanResult, scannedAt: string): Promise<void>;
  finishScan(results: FolderScanResult[]): Promise<void>;
  matchPlaylistTracks(): Promise<void>;
  clearTracks(): Promise<void>;
}

type MusicFolderRefusal =
  | { type: 'alreadyAdded'; folderName: string }
  | { type: 'insideListed'; folderName: string }
  | { type: 'containsListed'; folderName: string }
  | { type: 'listedNotAllowed'; folderId: string; folderName: string };

export type MusicFolderPick =
  { type: 'picked'; folder: PickedMusicFolder } | { type: 'canceled' } | MusicFolderRefusal;

export type TagsRead =
  { type: 'read'; tags: ReadFileTags } | { type: 'unreadable' } | { type: 'notRead' };

export interface MusicFileEntry {
  path: string;
  open(): Promise<OpenedListedFile>;
}

export type OpenedListedFile =
  | { type: 'opened'; version: FileVersion; readTags(): Promise<TagsRead> }
  | { type: 'notRead' }
  | { type: 'gone' };

export type OpenedMusicFolder =
  | { type: 'opened'; files: MusicFileEntry[]; checkAccess(): Promise<MusicFolderProblem | 'open'> }
  | { type: 'notOpened'; problem: MusicFolderProblem };

export type MusicFolderSupport =
  'supported' | 'needsBraveSetting' | 'needsChromeOnAndroid' | 'unsupported';

export type FolderAccessAnswer = 'allowed' | 'refused';

interface FolderCounts {
  checkedCount: number;
  foundCount: number;
}

export interface FolderListing {
  signal: AbortSignal;
  reportFolders(counts: FolderCounts): void;
}

export interface MusicFolderAccessInterface {
  readSupport(): MusicFolderSupport;
  pickFolder(listedFolders: MusicFolder[]): Promise<MusicFolderPick>;
  forgetFolder(folderId: string): Promise<void>;
  requestAccess(folderId: string): Promise<FolderAccessAnswer>;
  openFolders(folderIds: string[], listing: FolderListing): Promise<OpenedMusicFolder[]>;
}

export interface MusicLibraryClock {
  now(): Date;
}

export interface MusicLibraryPorts {
  catalog: MusicCatalogInterface;
  folderAccess: MusicFolderAccessInterface;
  clock: MusicLibraryClock;
}

export interface FolderProgress extends FolderCounts {
  type: 'folders';
}

export interface FileProgress extends FilesRead {
  type: 'files';
  timeLeft: TimeLeft;
}

export type ScanProgress = FolderProgress | FileProgress;

export type MusicLibraryNotice =
  | MusicFolderRefusal
  | { type: 'folderLimit' }
  | { type: 'changeFailed' }
  | { type: 'clearFailed' }
  | { type: 'scanFailed' };

type MusicLibraryScreenPhase =
  | 'closed'
  | 'loading'
  | 'loadFailed'
  | 'ready'
  | 'picking'
  | 'askingForAccess'
  | 'saving'
  | 'clearing'
  | 'scanning';

interface MusicLibraryScreenContext {
  summary: MusicLibrarySummary;
  progress: ScanProgress | null;
  notice: MusicLibraryNotice | null;
}

export interface MusicLibraryScreenState extends MusicLibraryScreenContext {
  phase: MusicLibraryScreenPhase;
}

export type MusicLibraryRequestEvent =
  | { type: 'loaded'; summary: MusicLibrarySummary }
  | { type: 'loadFailed' }
  | { type: 'picked'; folder: PickedMusicFolder }
  | { type: 'pickCanceled' }
  | { type: 'pickRefused'; refusal: MusicFolderRefusal }
  | { type: 'accessAnswered'; answer: FolderAccessAnswer }
  | { type: 'changed'; summary: MusicLibrarySummary }
  | { type: 'changeFailed' }
  | { type: 'progressed'; progress: ScanProgress }
  | { type: 'scanFailed'; summary: MusicLibrarySummary | null }
  | { type: 'scanned'; summary: MusicLibrarySummary };

type MusicLibraryScreenEvent =
  | { type: 'opened' }
  | { type: 'closed' }
  | { type: 'retried' }
  | { type: 'addRequested' }
  | { type: 'accessRequested'; folderId: string }
  | { type: 'removeRequested'; folderId: string }
  | { type: 'scanRequested' }
  | { type: 'stopRequested' }
  | { type: 'clearRequested' }
  | { type: 'pageHidden' }
  | { type: 'pageShown' }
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
  | { type: 'add'; folder: PickedMusicFolder }
  | { type: 'remove'; folderId: string }
  | { type: 'clear' };

export interface FolderScan {
  folderId: string;
  opened: OpenedMusicFolder;
}

type OpenMusicFolder = Extract<OpenedMusicFolder, { type: 'opened' }>;

export type FileRead =
  | { type: 'unchanged' }
  | { type: 'read'; tags: ReadFileTags; version: FileVersion }
  | { type: 'unreadable'; version: FileVersion }
  | { type: 'notRead' }
  | { type: 'gone' };

export interface FolderReading {
  folderId: string;
  opened: OpenMusicFolder;
  savedVersions: ReadonlyMap<string, FileVersion>;
  run: ScanRun;
  paths: string[];
  problem: MusicFolderProblem | 'open';
}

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
