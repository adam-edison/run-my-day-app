import { assertEvent, assign, setup } from 'xstate';

import { hasRoomForMusicFolder } from '../music-library/music-library.helpers';
import {
  createAccessRequest,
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
      recordScanFailed: assign({ notice: { type: 'scanFailed' }, progress: null }),
      recordSummary: assign(toSummaryContents),
      recordProgress: assign(toProgressContents),
      recordScan: assign(toScanContents),
      recordPickRefusal: assign(toPickRefusalContents),
    },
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
          scanRequested: { target: 'scanning', actions: 'clearNotice' },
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
      scanning: {
        invoke: { src: 'scanFolders', input: ({ context }) => context.summary.folders },
        on: {
          progressed: { actions: 'recordProgress' },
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
