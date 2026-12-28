import { fromCallback } from 'xstate';

import type { FilesRead, MusicFolder } from '../music-library/music-library.domain';
import { toTimeLeft } from '../music-library/music-library.helpers';
import { countFiles, scanFolder, toFolderScans } from './folder-scan.helpers';
import type {
  FileProgress,
  MusicLibraryClock,
  MusicLibraryPorts,
  MusicLibraryRequestEvent,
  ScanOrder,
  ScanProgressControl,
  ScanReport,
} from './music-library-screen.domain';
import { createScanControl } from './scan-control.helpers';

export function createScanRequest(ports: MusicLibraryPorts) {
  return fromCallback<ScanOrder, MusicFolder[]>(({ input, sendBack, receive }) => {
    const control = createScanControl();
    const report = createScanReport(ports.clock, sendBack);
    let isClosed = false;
    receive(({ type }) => (type === 'skipPause' ? report.skipPause() : control[type]()));
    const answer = runScan(ports, input, { control, report });
    void answer.then(event => {
      if (!isClosed) {
        sendBack(event);
      }
    });

    return () => {
      isClosed = true;
      control.giveUp();
    };
  });
}

function createScanReport(
  clock: MusicLibraryClock,
  sendBack: (event: MusicLibraryRequestEvent) => void
): ScanReport {
  let startedAt = 0;
  let lastReadAt = 0;
  let files = { readCount: 0, fileCount: 0 };

  return {
    reportFolders(counts) {
      sendBack({ type: 'progressed', progress: { type: 'folders', ...counts } });
    },
    startFiles(fileCount) {
      startedAt = clock.now().getTime();
      lastReadAt = startedAt;
      files = { readCount: 0, fileCount };
      sendBack({ type: 'progressed', progress: toFileProgress(files, 0) });
    },
    countFile() {
      lastReadAt = clock.now().getTime();
      files = { ...files, readCount: files.readCount + 1 };
      sendBack({ type: 'progressed', progress: toFileProgress(files, lastReadAt - startedAt) });
    },
    skipPause() {
      const now = clock.now().getTime();
      startedAt += now - lastReadAt;
      lastReadAt = now;
    },
  };
}

function toFileProgress(files: FilesRead, elapsedMilliseconds: number): FileProgress {
  return { type: 'files', ...files, timeLeft: toTimeLeft(files, elapsedMilliseconds) };
}

async function runScan(
  ports: MusicLibraryPorts,
  folders: MusicFolder[],
  progress: ScanProgressControl
): Promise<MusicLibraryRequestEvent> {
  const { control } = progress;
  const isDone = await scanFolders(ports, folders, progress).then(
    () => true,
    () => control.isStopped()
  );
  control.giveUp();
  const summary = await ports.catalog.readSummary().catch(() => null);
  return isDone && summary !== null
    ? { type: 'scanned', summary }
    : { type: 'scanFailed', summary };
}

async function scanFolders(
  { catalog, folderAccess, clock }: MusicLibraryPorts,
  folders: MusicFolder[],
  { control, report }: ScanProgressControl
): Promise<void> {
  const folderIds = folders.map(folder => folder.id);
  const { signal } = control;
  const listing = { signal, reportFolders: report.reportFolders };
  const openings = folderAccess.openFolders(folderIds, listing);
  const openedFolders = await control.untilEnd(openings);
  const scans = toFolderScans(folderIds, openedFolders);
  const scannedAt = clock.now().toISOString();
  const fileCount = countFiles(scans);
  report.startFiles(fileCount);

  for (const scan of scans) {
    const result = await scanFolder(scan, { catalog, control, report, scannedAt });
    signal.throwIfAborted();
    await catalog.saveFolder(result);
  }
}
