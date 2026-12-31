import type { ScannedFile } from '../music-library/music-library.domain';
import { isAudioFile, toScannedFile } from '../music-library/music-library.helpers';
import type {
  FileRead,
  FileVersion,
  FolderReading,
  FolderScan,
  FolderScanResult,
  MusicFileEntry,
  OpenedMusicFolder,
} from './music-library-screen.domain';
import type { ScanRun } from './scan.domain';

const FILES_AT_ONCE = 8;

export function toFolderScans(
  folderIds: string[],
  openedFolders: OpenedMusicFolder[]
): FolderScan[] {
  return folderIds.map((folderId, index) => {
    const opened = openedFolders[index];
    return { folderId, opened: opened === undefined ? notFoundFolder : keepAudioFiles(opened) };
  });
}

export function countFiles(scans: FolderScan[]): number {
  return scans.reduce(
    (count, { opened }) => count + (opened.type === 'opened' ? opened.files.length : 0),
    0
  );
}

export async function scanFolder(
  { folderId, opened }: FolderScan,
  run: ScanRun
): Promise<FolderScanResult> {
  if (opened.type === 'notOpened') {
    return { type: 'notOpened', folderId, problem: opened.problem };
  }

  await run.catalog.startFolderScan(folderId);
  const savedFiles = await run.catalog.readSavedFiles(folderId);
  const versions = savedFiles.map(({ path, version }) => [path, version] as const);
  const savedVersions = new Map(versions);
  const reading: FolderReading = {
    folderId,
    opened,
    savedVersions,
    run,
    paths: [],
    problem: 'open',
  };
  const files = opened.files.values();
  const readers = Array.from({ length: FILES_AT_ONCE }, () => readFiles(files, reading));
  await Promise.all(readers);

  const { problem, paths } = reading;
  return problem === 'open'
    ? { type: 'read', folderId, paths }
    : { type: 'notOpened', folderId, problem };
}

const notFoundFolder: OpenedMusicFolder = { type: 'notOpened', problem: 'notFound' };

function keepAudioFiles(opened: OpenedMusicFolder): OpenedMusicFolder {
  if (opened.type === 'notOpened') {
    return opened;
  }

  const files = opened.files.filter(file => isAudioFile(file.path));
  return { ...opened, files };
}

async function readFiles(files: Iterable<MusicFileEntry>, reading: FolderReading): Promise<void> {
  const { control, report } = reading.run;

  for (const file of files) {
    const savedVersion = reading.savedVersions.get(file.path);
    const pendingRead = readFile(file, savedVersion);
    const read = await control.untilEnd(pendingRead);
    await saveRead(file.path, read, reading);

    if (reading.problem !== 'open') {
      return;
    }

    report.countFile();
  }
}

async function readFile(
  file: MusicFileEntry,
  savedVersion: FileVersion | undefined
): Promise<FileRead> {
  const opened = await file.open();

  if (opened.type !== 'opened') {
    return opened;
  }

  if (isSameVersion(opened.version, savedVersion)) {
    return { type: 'unchanged' };
  }

  const read = await opened.readTags();
  return read.type === 'notRead' ? read : { ...read, version: opened.version };
}

function isSameVersion(version: FileVersion, savedVersion: FileVersion | undefined): boolean {
  return version.size === savedVersion?.size && version.modifiedAt === savedVersion.modifiedAt;
}

async function saveRead(path: string, read: FileRead, reading: FolderReading): Promise<void> {
  const { catalog, control, scannedAt } = reading.run;

  if (read.type !== 'read' && read.type !== 'unchanged') {
    const access = reading.opened.checkAccess();
    reading.problem = await control.untilEnd(access);
  }

  if (reading.problem !== 'open' || read.type === 'gone') {
    return;
  }

  reading.paths.push(path);

  if (read.type !== 'unchanged') {
    const scannedFile = toFile(reading.folderId, path, read);
    const version = read.type === 'notRead' ? null : read.version;
    await catalog.saveFile({ scannedFile, version }, scannedAt);
  }
}

function toFile(
  folderId: string,
  path: string,
  read: Exclude<FileRead, { type: 'unchanged' | 'gone' }>
): ScannedFile {
  return read.type === 'read'
    ? toScannedFile(folderId, path, read.tags)
    : { type: 'unadded', file: { folderId, path, reason: 'unreadableTags' } };
}
