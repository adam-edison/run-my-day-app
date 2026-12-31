import { fromCallback } from 'xstate';

import type { FilesRead, MusicFolder } from '../music-library/music-library.domain';
import { toTimeLeft } from '../music-library/music-library.helpers';
import { countFiles, scanFolder, toFolderScans } from './folder-scan.helpers';
import type {
  FileProgress,
  FolderScanResult,
  MusicCatalogInterface,
  MusicLibraryClock,
  MusicLibraryPorts,
  MusicLibraryRequestEvent,
} from './music-library-screen.domain';
import type { ScanOrder, ScanProgressControl, ScanReport, ScanTiming } from './scan.domain';
import { createScanControl } from './scan-control.helpers';

export function createScanRequest(ports: MusicLibraryPorts) {
  return fromCallback<ScanOrder, MusicFolder[]>(({ input, sendBack, receive }) => {
    const control = createScanControl();
    const report = createScanReport(ports.clock, sendBack);
    receive(({ type }) =>
      type === 'pause' || type === 'resume' ? report[type]() : control[type]()
    );
    const answer = runScan(ports, input, { control, report });
    void answer.then(event => {
      if (!control.isClosed()) {
        sendBack(event);
      }
    });

    return () => control.close();
  });
}

function createScanReport(
  clock: MusicLibraryClock,
  sendBack: (event: MusicLibraryRequestEvent) => void
): ScanReport {
  const timing: ScanTiming = {
    startedAt: 0,
    files: { readCount: 0, fileCount: 0 },
    beforePause: null,
  };

  return {
    reportFolders(counts) {
      sendBack({ type: 'progressed', progress: { type: 'folders', ...counts } });
    },
    startFiles(fileCount) {
      timing.startedAt = clock.now().getTime();
      timing.files = { readCount: 0, fileCount };
      timing.beforePause &&= { readCount: 0, elapsed: 0 };
      sendBack({ type: 'progressed', progress: toFileProgress(timing.files, 0) });
    },
    countFile() {
      timing.files.readCount += 1;
      const elapsed = readElapsed(timing, clock);
      sendBack({ type: 'progressed', progress: toFileProgress(timing.files, elapsed) });
    },
    pause() {
      timing.beforePause = {
        readCount: timing.files.readCount,
        elapsed: readElapsed(timing, clock),
      };
    },
    resume() {
      timing.startedAt = clock.now().getTime() - readElapsed(timing, clock);
      timing.beforePause = null;
    },
  };
}

function readElapsed(
  { startedAt, files, beforePause }: ScanTiming,
  clock: MusicLibraryClock
): number {
  if (beforePause === null) {
    return clock.now().getTime() - startedAt;
  }

  const { readCount, elapsed } = beforePause;
  return readCount === 0 ? elapsed : (elapsed / readCount) * files.readCount;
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
  const isMatched = control.isClosed() || (await matchPlaylistTracks(ports.catalog));
  const summary = await ports.catalog.readSummary().catch(() => null);
  return isDone && isMatched && summary !== null
    ? { type: 'scanned', summary }
    : { type: 'scanFailed', summary };
}

function matchPlaylistTracks(catalog: MusicCatalogInterface): Promise<boolean> {
  return catalog.matchPlaylistTracks().then(
    () => true,
    () => false
  );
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

  const results: FolderScanResult[] = [];

  for (const scan of scans) {
    const result = await scanFolder(scan, { catalog, control, report, scannedAt });
    results.push(result);
  }

  signal.throwIfAborted();

  await catalog.finishScan(results);
}
