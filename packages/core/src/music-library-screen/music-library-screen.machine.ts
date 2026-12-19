import { assertEvent, assign, setup } from 'xstate';

import { hasRoomForMusicFolder } from '../music-library/music-library.helpers';
import {
  createFolderChangeRequest,
  createFolderPickRequest,
  createLibraryLoadRequest,
  createScanRequest,
} from './music-library-requests.helpers';
import type {
  MusicFolderChange,
  MusicLibraryPorts,
  MusicLibraryScreenMachineTypes,
  MusicLibraryScreenPieceInput,
} from './music-library-screen.domain';

export function createMusicLibraryScreenMachine(ports: MusicLibraryPorts) {
  return setup({
    types: {} as MusicLibraryScreenMachineTypes,
    actors: {
      loadLibrary: createLibraryLoadRequest(ports),
      pickFolder: createFolderPickRequest(ports),
      changeFolders: createFolderChangeRequest(ports),
      scanFolders: createScanRequest(ports),
    },
    guards: {
      folderLimitReached: ({ context }) => !hasRoomForMusicFolder(context.summary.folders),
    },
    actions: {
      clearNotice: assign({ notice: null }),
      recordFolderLimit: assign({ notice: { type: 'folderLimit' } }),
      recordAlreadyAdded: assign({ notice: { type: 'alreadyAdded' } }),
      recordChangeFailed: assign({ notice: { type: 'changeFailed' } }),
      recordScanFailed: assign({ notice: { type: 'scanFailed' }, progress: null }),
      recordSummary: assign(toSummaryContents),
      recordProgress: assign(toProgressContents),
      recordScan: assign(toScanContents),
      recordRefusal: assign(toRefusalContents),
    },
  }).createMachine({
    context: {
      summary: { folders: [], trackCount: 0 },
      missingFolderIds: [],
      progress: null,
      notice: null,
    },
    initial: 'loading',
    states: {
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
          removeRequested: { target: 'saving', actions: 'clearNotice' },
          scanRequested: { target: 'scanning', actions: 'clearNotice' },
        },
      },
      picking: {
        invoke: { src: 'pickFolder' },
        on: {
          picked: 'saving',
          pickCanceled: 'ready',
          alreadyAdded: { target: 'ready', actions: 'recordAlreadyAdded' },
          changeFailed: { target: 'ready', actions: 'recordChangeFailed' },
        },
      },
      saving: {
        invoke: { src: 'changeFolders', input: toFolderChange },
        on: {
          changed: { target: 'ready', actions: 'recordSummary' },
          changeFailed: { target: 'ready', actions: 'recordChangeFailed' },
        },
      },
      scanning: {
        invoke: { src: 'scanFolders', input: ({ context }) => context.summary.folders },
        on: {
          progressed: { actions: 'recordProgress' },
          scanned: { target: 'ready', actions: 'recordScan' },
          accessRefused: { target: 'ready', actions: 'recordRefusal' },
          scanFailed: { target: 'ready', actions: 'recordScanFailed' },
        },
      },
    },
  });
}

function toFolderChange({ event }: MusicLibraryScreenPieceInput): MusicFolderChange {
  if (event.type === 'picked') {
    return { type: 'add', folder: event.folder };
  }

  assertEvent(event, 'removeRequested');
  return { type: 'remove', folderId: event.folderId };
}

function toSummaryContents({ context, event }: MusicLibraryScreenPieceInput) {
  assertEvent(event, ['loaded', 'changed']);
  const ids = event.summary.folders.map(folder => folder.id);
  const folderIds = new Set(ids);
  const missingFolderIds = context.missingFolderIds.filter(id => folderIds.has(id));
  return { summary: event.summary, missingFolderIds };
}

function toProgressContents({ event }: MusicLibraryScreenPieceInput) {
  assertEvent(event, 'progressed');
  return { progress: event.progress };
}

function toScanContents({ event }: MusicLibraryScreenPieceInput) {
  assertEvent(event, 'scanned');
  return { summary: event.summary, missingFolderIds: event.missingFolderIds, progress: null };
}

function toRefusalContents({ event }: MusicLibraryScreenPieceInput) {
  assertEvent(event, 'accessRefused');
  const notice = { type: 'accessRefused' as const, folderName: event.folderName };
  return { notice, progress: null };
}
