import type {
  FilesRead,
  MusicFolder,
  MusicFolderProblem,
  MusicLibrarySummary,
  PickedMusicFolder,
  ReadFileTags,
  ScannedTrack,
  TimeLeft,
  UnaddedFile,
} from '../music-library/music-library.domain';

export type FolderScanResult =
  | { type: 'read'; folderId: string; tracks: ScannedTrack[]; unaddedFiles: UnaddedFile[] }
  | { type: 'notOpened'; folderId: string; problem: MusicFolderProblem };

export interface MusicCatalogInterface {
  readSummary(): Promise<MusicLibrarySummary>;
  addFolder(folder: PickedMusicFolder): Promise<void>;
  removeFolder(folderId: string): Promise<void>;
  saveScan(results: FolderScanResult[], scannedAt: string): Promise<void>;
}

type MusicFolderRefusal =
  | { type: 'alreadyAdded'; folderName: string }
  | { type: 'insideListed'; folderName: string }
  | { type: 'containsListed'; folderName: string }
  | { type: 'listedNotAllowed'; folderId: string; folderName: string };

export type MusicFolderPick =
  { type: 'picked'; folder: PickedMusicFolder } | { type: 'canceled' } | MusicFolderRefusal;

export type TagsRead = { type: 'read'; tags: ReadFileTags } | { type: 'unreadable' | 'gone' };

export interface MusicFileEntry {
  path: string;
  readTags(): Promise<TagsRead>;
}

export type OpenedMusicFolder =
  | { type: 'opened'; files: MusicFileEntry[]; checkAccess(): Promise<MusicFolderProblem | 'open'> }
  | { type: 'notOpened'; problem: MusicFolderProblem };

export type MusicFolderSupport =
  'supported' | 'needsBraveSetting' | 'needsChromeOnAndroid' | 'unsupported';

export type FolderAccessAnswer = 'allowed' | 'refused';

export interface MusicFolderAccessInterface {
  readSupport(): MusicFolderSupport;
  pickFolder(listedFolders: MusicFolder[]): Promise<MusicFolderPick>;
  forgetFolder(folderId: string): Promise<void>;
  requestAccess(folderId: string): Promise<FolderAccessAnswer>;
  openFolders(folderIds: string[]): Promise<OpenedMusicFolder[]>;
}

export interface MusicLibraryClock {
  now(): Date;
}

export interface MusicLibraryPorts {
  catalog: MusicCatalogInterface;
  folderAccess: MusicFolderAccessInterface;
  clock: MusicLibraryClock;
}

export interface ScanProgress extends FilesRead {
  timeLeft: TimeLeft;
}

export type MusicLibraryNotice =
  MusicFolderRefusal | { type: 'folderLimit' } | { type: 'changeFailed' } | { type: 'scanFailed' };

type MusicLibraryScreenPhase =
  | 'closed'
  | 'loading'
  | 'loadFailed'
  | 'ready'
  | 'picking'
  | 'askingForAccess'
  | 'saving'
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
  | { type: 'scanFailed' }
  | { type: 'scanned'; summary: MusicLibrarySummary };

type MusicLibraryScreenEvent =
  | { type: 'opened' }
  | { type: 'closed' }
  | { type: 'retried' }
  | { type: 'addRequested' }
  | { type: 'accessRequested'; folderId: string }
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
  { type: 'add'; folder: PickedMusicFolder } | { type: 'remove'; folderId: string };

export interface FolderScan {
  folderId: string;
  opened: OpenedMusicFolder;
}

export interface ScanReport {
  signal: AbortSignal;
  startFiles(fileCount: number): void;
  countFile(): void;
}
