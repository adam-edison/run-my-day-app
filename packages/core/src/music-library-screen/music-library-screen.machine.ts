import { assertEvent, assign, sendTo, setup } from 'xstate';

import { hasRoomForMusicFolder } from '../music-library/music-library.helpers';
import {
  createAccessRequest,
  createFolderChangeRequest,
  createFolderPickRequest,
  createLibraryLoadRequest,
} from './music-library-requests.helpers';
import type {
  MusicFolderChange,
  MusicLibraryNotice,
  MusicLibraryPorts,
  MusicLibraryScreenMachineTypes,
  MusicLibraryScreenPieceInput,
  ScanProgress,
} from './music-library-screen.domain';
import { createScanRequest } from './scan-request.helpers';

const STALLED_SCAN_MILLISECONDS = 60_000;

const emptyLibrary: MusicLibraryScreenMachineTypes['context'] = {
  summary: { folders: [], trackCount: 0, unaddedFiles: [] },
  progress: null,
  notice: null,
};

export function createMusicLibraryScreenMachine(ports: MusicLibraryPorts) {
  return setup({
    types: {} as MusicLibraryScreenMachineTypes,
    actors: {
      loadLibrary: createLibraryLoadRequest(ports),
      pickFolder: createFolderPickRequest(ports),
      askForAccess: createAccessRequest(ports),
      changeFolders: createFolderChangeRequest(ports),
      scanFolders: createScanRequest(ports),
    },
    guards: {
      isAccessAllowed: ({ event }) => event.type === 'accessAnswered' && event.answer === 'allowed',
      folderLimitReached: ({ context }) => !hasRoomForMusicFolder(context.summary.folders),
    },
    actions: {
      emptyLibrary: assign(emptyLibrary),
      clearNotice: assign({ notice: null }),
      recordFolderLimit: assign({ notice: { type: 'folderLimit' } }),
      recordChangeFailed: assign({ notice: { type: 'changeFailed' } }),
      recordClearFailed: assign({ notice: { type: 'clearFailed' } }),
      recordScanStart: assign(toScanStartContents),
      recordScanFailed: assign(toScanFailedContents),
      recordSummary: assign(toSummaryContents),
      recordProgress: assign(toProgressContents),
      recordScan: assign(toScanContents),
      recordPickRefusal: assign(toPickRefusalContents),
      stopScan: sendTo('scan', { type: 'stop' }),
      giveUpScan: sendTo('scan', { type: 'giveUp' }),
      pauseScan: sendTo('scan', { type: 'pause' }),
      resumeScan: sendTo('scan', { type: 'resume' }),
    },
    delays: { stalledScanTime: STALLED_SCAN_MILLISECONDS },
  }).createMachine({
    context: emptyLibrary,
    initial: 'closed',
    on: { closed: { target: '.closed', actions: 'emptyLibrary' } },
    states: {
      closed: { on: { opened: 'loading' } },
      loading: {
        invoke: { src: 'loadLibrary' },
        on: {
          loaded: { target: 'ready', actions: 'recordSummary' },
          loadFailed: 'loadFailed',
        },
      },
      loadFailed: { on: { retried: 'loading' } },
      ready: {
        on: {
          addRequested: [
            { guard: 'folderLimitReached', actions: 'recordFolderLimit' },
            { target: 'picking', actions: 'clearNotice' },
          ],
          accessRequested: 'askingForAccess',
          removeRequested: { target: 'saving', actions: 'clearNotice' },
          clearRequested: { target: 'clearing', actions: 'clearNotice' },
          scanRequested: { target: 'scanning', actions: 'clearNotice' },
          missingFilesChanged: 'loading',
        },
      },
      picking: {
        invoke: { src: 'pickFolder', input: ({ context }) => context.summary.folders },
        on: {
          picked: 'saving',
          pickCanceled: 'ready',
          pickRefused: { target: 'ready', actions: 'recordPickRefusal' },
          changeFailed: { target: 'ready', actions: 'recordChangeFailed' },
        },
      },
      askingForAccess: {
        invoke: { src: 'askForAccess', input: toAskedFolderId },
        on: {
          accessAnswered: [
            { guard: 'isAccessAllowed', target: 'ready', actions: 'clearNotice' },
            { target: 'ready' },
          ],
        },
      },
      saving: {
        invoke: { src: 'changeFolders', input: toFolderChange },
        on: {
          changed: { target: 'ready', actions: 'recordSummary' },
          changeFailed: { target: 'ready', actions: 'recordChangeFailed' },
        },
      },
      clearing: {
        invoke: { src: 'changeFolders', input: { type: 'clear' } },
        on: {
          changed: { target: 'ready', actions: 'recordSummary' },
          changeFailed: { target: 'ready', actions: 'recordClearFailed' },
        },
      },
      scanning: {
        entry: 'recordScanStart',
        invoke: {
          id: 'scan',
          src: 'scanFolders',
          input: ({ context }) => context.summary.folders,
        },
        initial: 'opening',
        states: {
          opening: {
            on: {
              progressed: { target: 'reading', actions: 'recordProgress' },
              pageHidden: 'hidden',
            },
          },
          reading: {
            after: {
              stalledScanTime: { target: 'ending', actions: 'giveUpScan' },
            },
            on: {
              progressed: { target: 'reading', reenter: true, actions: 'recordProgress' },
              pageHidden: 'hidden',
            },
          },
          hidden: {
            entry: 'pauseScan',
            on: {
              progressed: { actions: 'recordProgress' },
              pageShown: { target: 'reading', actions: 'resumeScan' },
            },
          },
          ending: {},
        },
        on: {
          stopRequested: { target: '.ending', actions: 'stopScan' },
          scanned: { target: 'ready', actions: 'recordScan' },
          scanFailed: { target: 'ready', actions: 'recordScanFailed' },
        },
      },
    },
  });
}

function toAskedFolderId({ event }: MusicLibraryScreenPieceInput): string {
  assertEvent(event, 'accessRequested');
  return event.folderId;
}

function toFolderChange({ event }: MusicLibraryScreenPieceInput): MusicFolderChange {
  if (event.type === 'picked') {
    return { type: 'add', folder: event.folder };
  }

  assertEvent(event, 'removeRequested');
  return { type: 'remove', folderId: event.folderId };
}

function toSummaryContents({ event }: MusicLibraryScreenPieceInput) {
  assertEvent(event, ['loaded', 'changed']);
  return { summary: event.summary };
}

function toScanStartContents({ context }: Pick<MusicLibraryScreenPieceInput, 'context'>) {
  const foundCount = context.summary.folders.length;
  const progress: ScanProgress = { type: 'folders', checkedCount: 0, foundCount };
  return { progress };
}

function toScanFailedContents({ context, event }: MusicLibraryScreenPieceInput) {
  assertEvent(event, 'scanFailed');
  const notice: MusicLibraryNotice = { type: 'scanFailed' };
  return { notice, progress: null, summary: event.summary ?? context.summary };
}

function toProgressContents({ event }: MusicLibraryScreenPieceInput) {
  assertEvent(event, 'progressed');
  return { progress: event.progress };
}

function toScanContents({ event }: MusicLibraryScreenPieceInput) {
  assertEvent(event, 'scanned');
  return { summary: event.summary, progress: null };
}

function toPickRefusalContents({ event }: MusicLibraryScreenPieceInput) {
  assertEvent(event, 'pickRefused');
  return { notice: event.refusal };
}
