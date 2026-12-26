import { fromCallback } from 'xstate';

import type {
  FilesRead,
  MusicFolder,
  PickedMusicFolder,
} from '../music-library/music-library.domain';
import { toTimeLeft } from '../music-library/music-library.helpers';
import { countFiles, readFolder, toFolderScans } from './folder-scan.helpers';
import type {
  FolderAccessAnswer,
  FolderScanResult,
  MusicFolderChange,
  MusicFolderPick,
  MusicLibraryClock,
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
  return fromCallback<MusicLibraryRequestEvent, MusicFolder[]>(({ input, sendBack }) => {
    const answer = folderAccess.pickFolder(input).then(toPickEvent, toChangeFailedEvent);
    void answer.then(sendBack);
  });
}

export function createAccessRequest({ folderAccess }: MusicLibraryPorts) {
  return fromCallback<MusicLibraryRequestEvent, string>(({ input, sendBack }) => {
    const answer = folderAccess
      .requestAccess(input)
      .catch((): FolderAccessAnswer => 'refused')
      .then((access): MusicLibraryRequestEvent => ({ type: 'accessAnswered', answer: access }));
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
    const report = createScanReport(ports.clock, controller.signal, sendBack);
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

  return pick.type === 'canceled'
    ? { type: 'pickCanceled' }
    : { type: 'pickRefused', refusal: pick };
}

function toChangeFailedEvent(): MusicLibraryRequestEvent {
  return { type: 'changeFailed' };
}

async function changeFolders(
  { catalog, folderAccess }: MusicLibraryPorts,
  change: MusicFolderChange
) {
  if (change.type === 'add') {
    await addPickedFolder({ catalog, folderAccess }, change.folder);
  } else {
    await catalog.removeFolder(change.folderId);
    await folderAccess.forgetFolder(change.folderId).catch(() => undefined);
  }

  return catalog.readSummary();
}

async function addPickedFolder(
  { catalog, folderAccess }: Pick<MusicLibraryPorts, 'catalog' | 'folderAccess'>,
  folder: PickedMusicFolder
): Promise<void> {
  try {
    await catalog.addFolder(folder);
  } catch (error) {
    await folderAccess.forgetFolder(folder.id);
    throw error;
  }
}

function createScanReport(
  clock: MusicLibraryClock,
  signal: AbortSignal,
  sendBack: (event: MusicLibraryRequestEvent) => void
): ScanReport {
  let startedAt = 0;
  let files = { readCount: 0, fileCount: 0 };

  return {
    signal,
    startFiles(fileCount) {
      startedAt = clock.now().getTime();
      files = { readCount: 0, fileCount };
      const event = toProgressEvent(files, 0);
      sendBack(event);
    },
    countFile() {
      signal.throwIfAborted();
      files = { ...files, readCount: files.readCount + 1 };
      const elapsedMilliseconds = clock.now().getTime() - startedAt;
      const event = toProgressEvent(files, elapsedMilliseconds);
      sendBack(event);
    },
  };
}

function toProgressEvent(files: FilesRead, elapsedMilliseconds: number): MusicLibraryRequestEvent {
  const timeLeft = toTimeLeft(files, elapsedMilliseconds);
  return { type: 'progressed', progress: { ...files, timeLeft } };
}

async function scanFolders(
  { catalog, folderAccess, clock }: MusicLibraryPorts,
  folders: MusicFolder[],
  report: ScanReport
): Promise<MusicLibraryRequestEvent> {
  const folderIds = folders.map(folder => folder.id);
  const openedFolders = await folderAccess.openFolders(folderIds);
  report.signal.throwIfAborted();
  const scans = toFolderScans(folderIds, openedFolders);
  const fileCount = countFiles(scans);
  report.startFiles(fileCount);
  const results: FolderScanResult[] = [];

  for (const scan of scans) {
    const result = await readFolder(scan, report);
    results.push(result);
  }

  report.signal.throwIfAborted();
  const scannedAt = clock.now().toISOString();
  await catalog.saveScan(results, scannedAt);
  const summary = await catalog.readSummary();
  return { type: 'scanned', summary };
}
