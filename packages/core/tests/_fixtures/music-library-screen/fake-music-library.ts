import type {
  CatalogTrack,
  MusicFolder,
  MusicFolderProblem,
  MusicLibrarySummary,
  PickedMusicFolder,
  UnaddedFile,
} from '../../../src/music-library/music-library.domain';
import type {
  FileScanResult,
  FolderAccessAnswer,
  FolderListing,
  FolderScanResult,
  MusicCatalogInterface,
  MusicFolderAccessInterface,
  MusicFolderPick,
  MusicFolderSupport,
  OpenedListedFile,
  OpenedMusicFolder,
  SavedFile,
  TagsRead,
} from '../../../src/music-library-screen/music-library-screen.domain';

export class MemoryMusicCatalog implements MusicCatalogInterface {
  matchedPaths: string[][] = [];
  folders: MusicFolder[];
  tracks: CatalogTrack[] = [];
  unaddedFiles: UnaddedFile[] = [];
  private savedFiles: (SavedFile & { folderId: string })[] = [];

  constructor(folderNames: string[] = []) {
    this.folders = folderNames.map(name => ({ id: name, name, problem: null }));
  }

  listPaths(): string[] {
    return this.tracks.map(track => track.path).sort();
  }

  async readSummary(): Promise<MusicLibrarySummary> {
    const { folders, tracks, unaddedFiles } = this;
    return { folders, trackCount: tracks.length, unaddedFiles };
  }

  async addFolder(folder: PickedMusicFolder): Promise<void> {
    this.folders = [...this.folders, { ...folder, problem: null }];
  }

  async removeFolder(folderId: string): Promise<void> {
    this.folders = this.folders.filter(folder => folder.id !== folderId);
    this.removeFiles(folderId, () => true);
  }

  async startFolderScan(): Promise<void> {
    return;
  }

  async readSavedFiles(folderId: string): Promise<SavedFile[]> {
    return this.savedFiles.filter(file => file.folderId === folderId);
  }

  async saveFile({ scannedFile, version }: FileScanResult, scannedAt: string): Promise<void> {
    const { folderId, path } = scannedFile.type === 'track' ? scannedFile.track : scannedFile.file;
    const older = this.tracks.find(track => track.folderId === folderId && track.path === path);
    this.removeFiles(folderId, savedPath => savedPath === path);

    if (scannedFile.type === 'track') {
      const addedAt = older?.addedAt ?? scannedAt;
      this.tracks.push({ ...scannedFile.track, addedAt, isMissing: false });
    } else {
      this.unaddedFiles.push(scannedFile.file);
    }

    if (version !== null) {
      this.savedFiles.push({ folderId, path, version });
    }
  }

  async finishScan(results: FolderScanResult[]): Promise<void> {
    results.forEach(result => this.saveFolder(result));
  }

  async matchPlaylistTracks(): Promise<void> {
    this.matchedPaths.push(this.listPaths());
  }

  async clearTracks(): Promise<void> {
    this.tracks = [];
    this.unaddedFiles = [];
    this.savedFiles = [];
  }

  private saveFolder(result: FolderScanResult): void {
    const problem = result.type === 'read' ? null : result.problem;
    this.folders = this.folders.map(folder =>
      folder.id === result.folderId ? { ...folder, problem } : folder
    );

    if (result.type === 'read') {
      this.removeFiles(result.folderId, path => !result.paths.includes(path));
    }
  }

  private removeFiles(folderId: string, isRemoved: (path: string) => boolean): void {
    this.tracks = this.tracks.filter(file => !isFileOf(file, folderId, isRemoved));
    this.unaddedFiles = this.unaddedFiles.filter(file => !isFileOf(file, folderId, isRemoved));
    this.savedFiles = this.savedFiles.filter(file => !isFileOf(file, folderId, isRemoved));
  }
}

export class FakeMusicFolderAccess implements MusicFolderAccessInterface {
  pickCount = 0;
  nextPick: MusicFolderPick = { type: 'canceled' };
  forgottenIds: string[] = [];
  accessAnswer: FolderAccessAnswer = 'allowed';
  askedIds: string[] = [];
  modifiedAt = 1;
  readPaths: string[] = [];
  listing: FolderListing | null = null;
  heldListing: Promise<void> | null = null;
  private readonly folders = new Map<string, OpenedMusicFolder>();

  setFolder(
    folderId: string,
    files: Record<string, TagsRead | Promise<TagsRead>>,
    access: MusicFolderProblem | 'open' = 'open'
  ): void {
    const entries = Object.entries(files).map(([path, read]) => ({
      path,
      open: async () => this.openFile(path, read, access),
    }));
    const opened = { files: entries, checkAccess: async () => access };
    this.folders.set(folderId, { type: 'opened', ...opened });
  }

  refuseFolder(folderId: string): void {
    this.folders.set(folderId, { type: 'notOpened', problem: 'noAccess' });
  }

  readSupport(): MusicFolderSupport {
    return 'supported';
  }

  async pickFolder(): Promise<MusicFolderPick> {
    this.pickCount += 1;
    return this.nextPick;
  }

  async forgetFolder(folderId: string): Promise<void> {
    this.forgottenIds.push(folderId);
  }

  async requestAccess(folderId: string): Promise<FolderAccessAnswer> {
    this.askedIds.push(folderId);
    return this.accessAnswer;
  }

  async openFolders(folderIds: string[], listing: FolderListing): Promise<OpenedMusicFolder[]> {
    this.listing = listing;
    await this.heldListing;
    return folderIds.map(
      folderId => this.folders.get(folderId) ?? { type: 'notOpened', problem: 'notFound' }
    );
  }

  private openFile(
    path: string,
    read: TagsRead | Promise<TagsRead>,
    access: MusicFolderProblem | 'open'
  ): OpenedListedFile {
    if (access !== 'open') {
      return { type: access === 'notFound' ? 'gone' : 'notRead' };
    }

    const readTags = async () => {
      this.readPaths.push(path);
      return read;
    };
    return { type: 'opened', version: { size: 100, modifiedAt: this.modifiedAt }, readTags };
  }
}

export function holdTagsRead() {
  const finishers: ((read: TagsRead) => void)[] = [];
  const heldRead = new Promise<TagsRead>(resolve => {
    finishers.push(resolve);
  });
  return {
    heldRead,
    finishRead(read: TagsRead): void {
      finishers.forEach(finish => finish(read));
    },
  };
}

function isFileOf(
  file: { folderId: string; path: string },
  folderId: string,
  hasPath: (path: string) => boolean
): boolean {
  return file.folderId === folderId && hasPath(file.path);
}
