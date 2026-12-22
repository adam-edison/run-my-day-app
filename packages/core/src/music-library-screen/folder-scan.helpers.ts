import type { ScannedFile, UnaddedFile } from '../music-library/music-library.domain';
import { isAudioFile, toScannedFile } from '../music-library/music-library.helpers';
import type {
  FolderScan,
  FolderScanResult,
  OpenedMusicFolder,
  ScanReport,
  TagsRead,
} from './music-library-screen.domain';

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

export async function readFolder(
  { folderId, opened }: FolderScan,
  report: ScanReport
): Promise<FolderScanResult> {
  if (opened.type === 'notOpened') {
    return { type: 'notOpened', folderId, problem: opened.problem };
  }

  const scannedFiles: ScannedFile[] = [];
  let hasFailedRead = false;

  for (const file of opened.files) {
    const read = await file.readTags();
    hasFailedRead ||= read.type !== 'read';
    scannedFiles.push(...toScannedFiles(folderId, file.path, read));
    report.countFile();
  }

  const problem = hasFailedRead ? await opened.checkAccess() : 'open';

  if (problem !== 'open') {
    return { type: 'notOpened', folderId, problem };
  }

  const tracks = scannedFiles.flatMap(file => (file.type === 'track' ? [file.track] : []));
  const unaddedFiles = scannedFiles.flatMap(file => (file.type === 'unadded' ? [file.file] : []));
  return { type: 'read', folderId, tracks, unaddedFiles };
}

const notFoundFolder: OpenedMusicFolder = { type: 'notOpened', problem: 'notFound' };

function keepAudioFiles(opened: OpenedMusicFolder): OpenedMusicFolder {
  if (opened.type === 'notOpened') {
    return opened;
  }

  const files = opened.files.filter(file => isAudioFile(file.path));
  return { ...opened, files };
}

function toScannedFiles(folderId: string, path: string, read: TagsRead): ScannedFile[] {
  if (read.type === 'read') {
    const scannedFile = toScannedFile(folderId, path, read.tags);
    return [scannedFile];
  }

  const file: UnaddedFile = { folderId, path, reason: 'unreadableTags' };
  return read.type === 'gone' ? [] : [{ type: 'unadded', file }];
}
