import { fromCallback } from 'xstate';

import type {
  CatalogTrack,
  MusicFolder,
  ReadFileTags,
} from '../music-library/music-library.domain';
import { isAudioFile, toCatalogTrack } from '../music-library/music-library.helpers';
import type {
  FolderScan,
  MusicFileEntry,
  MusicFolderChange,
  MusicFolderPick,
  MusicLibraryPorts,
  MusicLibraryRequestEvent,
  ScanReport,
} from './music-library-screen.domain';

export function createLibraryLoadRequest({ catalog }: MusicLibraryPorts) {
  return fromCallback<MusicLibraryRequestEvent>(({ sendBack }) => {
    const answer = catalog.readSummary().then(
      (summary): MusicLibraryRequestEvent => ({ type: 'loaded', summary }),
      (): MusicLibraryRequestEvent => ({ type: 'loadFailed' })
    );
    void answer.then(sendBack);
  });
}

export function createFolderPickRequest({ folderAccess }: MusicLibraryPorts) {
  return fromCallback<MusicLibraryRequestEvent>(({ sendBack }) => {
    const answer = folderAccess.pickFolder().then(toPickEvent, toChangeFailedEvent);
    void answer.then(sendBack);
  });
}

export function createFolderChangeRequest(ports: MusicLibraryPorts) {
  return fromCallback<MusicLibraryRequestEvent, MusicFolderChange>(({ input, sendBack }) => {
    const answer = changeFolders(ports, input).then(
      (summary): MusicLibraryRequestEvent => ({ type: 'changed', summary }),
      toChangeFailedEvent
    );
    void answer.then(sendBack);
  });
}

export function createScanRequest(ports: MusicLibraryPorts) {
  return fromCallback<MusicLibraryRequestEvent, MusicFolder[]>(({ input, sendBack }) => {
    const controller = new AbortController();
    const report = { sendBack, signal: controller.signal };
    const answer = scanFolders(ports, input, report).catch((): MusicLibraryRequestEvent => ({
      type: 'scanFailed',
    }));
    void answer.then(event => {
      if (!controller.signal.aborted) {
        sendBack(event);
      }
    });

    return () => controller.abort();
  });
}

function toPickEvent(pick: MusicFolderPick): MusicLibraryRequestEvent {
  if (pick.type === 'picked') {
    return { type: 'picked', folder: pick.folder };
  }

  return pick.type === 'canceled' ? { type: 'pickCanceled' } : { type: 'alreadyAdded' };
}

function toChangeFailedEvent(): MusicLibraryRequestEvent {
  return { type: 'changeFailed' };
}

async function changeFolders(
  { catalog, folderAccess }: MusicLibraryPorts,
  change: MusicFolderChange
) {
  if (change.type === 'add') {
    await catalog.addFolder(change.folder);
  } else {
    await catalog.removeFolder(change.folderId);
    await folderAccess.forgetFolder(change.folderId);
  }

  return catalog.readSummary();
}

async function scanFolders(
  { catalog, folderAccess }: MusicLibraryPorts,
  folders: MusicFolder[],
  report: ScanReport
): Promise<MusicLibraryRequestEvent> {
  const scans: FolderScan[] = [];

  for (const folder of folders) {
    const opened = await folderAccess.openFolder(folder.id);

    if (opened.type === 'refused') {
      return { type: 'accessRefused', folderName: folder.name };
    }

    scans.push({ folder, opened });
  }

  const tracksByFolder = await readTracks(scans, report);

  for (const [folderId, tracks] of tracksByFolder) {
    await catalog.replaceFolderTracks(folderId, tracks);
  }

  const summary = await catalog.readSummary();
  const missingFolderIds = scans
    .filter(scan => scan.opened.type === 'missing')
    .map(scan => scan.folder.id);
  return { type: 'scanned', summary, missingFolderIds };
}

async function readTracks(scans: FolderScan[], { sendBack, signal }: ScanReport) {
  const filesByFolder = scans.map(({ folder, opened }) => ({
    folderId: folder.id,
    files: opened.type === 'opened' ? opened.files.filter(file => isAudioFile(file.path)) : [],
  }));
  const fileCount = filesByFolder.reduce((count, { files }) => count + files.length, 0);
  const tracksByFolder = new Map<string, CatalogTrack[]>();
  let readCount = 0;
  sendBack({ type: 'progressed', progress: { readCount, fileCount } });

  for (const { folderId, files } of filesByFolder) {
    const tracks: CatalogTrack[] = [];

    for (const file of files) {
      signal.throwIfAborted();
      const tags = await readTagsOrNone(file);
      const track = toCatalogTrack(folderId, file.path, tags);
      tracks.push(track);
      readCount += 1;
      sendBack({ type: 'progressed', progress: { readCount, fileCount } });
    }

    tracksByFolder.set(folderId, tracks);
  }

  return tracksByFolder;
}

async function readTagsOrNone(file: MusicFileEntry): Promise<ReadFileTags> {
  try {
    return await file.readTags();
  } catch {
    return {};
  }
}
