import { assertEvent, assign, sendTo, setup } from 'xstate';

import {
  hasNextTrack,
  isQueueOver,
  toCurrentTrack,
  toLibraryQueue,
  toPreviousIndex,
  withoutCurrentTrack,
} from '../music-queue/music-queue.helpers';
import {
  isPlayDue,
  isPlayDueAtEnd,
  nothingHeard,
  toPlayedTrack,
  withHeardUntil,
} from './heard-part.helpers';
import {
  createMusicPlayerRequests,
  toFileMissingMessage,
  writeMusic,
} from './music-player-requests.helpers';
import type {
  MusicPlayerContext,
  MusicPlayerMachineTypes,
  MusicPlayerPorts,
} from './music-player.domain';

const SAVE_EVERY_SECONDS = 5;

export const noMusic: MusicPlayerContext = {
  queue: { source: { type: 'library' }, tracks: [], index: 0 },
  ...nothingHeard,
  hasPlayed: false,
  isRestored: false,
  heldByRun: null,
  savedTracks: null,
  request: null,
  message: null,
};

export function createMusicPlayerSetup(ports: MusicPlayerPorts) {
  const { catalog, store, trackPlays } = ports;
  return setup({
    types: {} as MusicPlayerMachineTypes,
    actors: createMusicPlayerRequests(ports),
    guards: {
      hasSavedTrack: ({ event }) => {
        assertEvent(event, 'musicRead');
        return event.music.some(music => !isQueueOver(music));
      },
      hasNoPlaces: ({ event }) => {
        assertEvent(event, 'playlistRequested');
        return event.playlist.places.length === 0;
      },
      hasNext: ({ context }) => hasNextTrack(context.queue),
      isKept: ({ context }) => context.hasPlayed || context.isRestored,
      hasNothingPlayed: ({ context }) => !context.hasPlayed && !hasNextTrack(context.queue),
      isHeldByRun: ({ context, event }) => {
        assertEvent(event, ['runResumed', 'runEnded']);
        return context.heldByRun === event.runId;
      },
      isPlayDue: ({ context, event }) => {
        assertEvent(event, 'soundMoved');
        const heard = withHeardUntil(context, event.seconds);
        return isPlayDue(heard);
      },
      isSaveDue: ({ context, event }) => {
        assertEvent(event, 'soundMoved');
        const savedPart = Math.floor(context.seconds / SAVE_EVERY_SECONDS);
        return Math.floor(event.seconds / SAVE_EVERY_SECONDS) !== savedPart;
      },
    },
    actions: {
      restoreMusic: assign(({ event }) => {
        assertEvent(event, 'musicRead');
        const [music] = event.music;

        if (music === undefined) {
          return {};
        }

        const { source, tracks, index, ...place } = music;
        const queue = { source, tracks, index };
        return { queue, ...place, savedTracks: tracks, isRestored: true };
      }),
      recordLibraryTracks: assign(({ event }) => {
        assertEvent(event, 'tracksRequested');
        return { ...noMusic, queue: toLibraryQueue(event.tracks, event.index) };
      }),
      recordPlaylistTracks: assign(({ event }) => {
        assertEvent(event, 'queueReady');
        return { ...noMusic, queue: event.queue, message: event.message };
      }),
      recordRequest: assign(({ event }) => {
        assertEvent(event, 'playlistRequested');
        return { request: event.playlist, message: null };
      }),
      goToNext: assign(({ context: { queue } }) => ({
        queue: { ...queue, index: queue.index + 1 },
        ...nothingHeard,
      })),
      goToPrevious: assign(({ context: { queue, seconds } }) => ({
        queue: { ...queue, index: toPreviousIndex(queue, seconds) },
        ...nothingHeard,
      })),
      dropTrack: assign(({ context }) => ({
        queue: withoutCurrentTrack(context.queue),
        ...nothingHeard,
      })),
      clearQueue: assign(({ context }) => ({ ...noMusic, message: context.message })),
      recordMove: assign(({ event }) => {
        assertEvent(event, ['soundJumped', 'seekRequested']);
        return { seconds: event.seconds };
      }),
      recordHeardPart: assign(({ context, event }) => {
        assertEvent(event, 'soundMoved');
        return withHeardUntil(context, event.seconds);
      }),
      recordPlay: ({ context }) => {
        const track = toPlayedTrack(context);
        writeMusic(() => trackPlays.recordPlay(track));
      },
      recordPlayAtEnd: ({ context }) => {
        if (isPlayDueAtEnd(context)) {
          const track = toPlayedTrack(context);
          writeMusic(() => trackPlays.recordPlay(track));
        }
      },
      closeCount: assign({ isPlayRecorded: true }),
      recordPlaying: assign({ hasPlayed: true }),
      holdForRun: assign(({ event }) => {
        assertEvent(event, 'runPaused');
        return { heldByRun: event.runId };
      }),
      releaseFromRun: assign({ heldByRun: null }),
      pauseSound: sendTo('sound', { type: 'pause' }),
      resumeSound: sendTo('sound', { type: 'resume' }),
      seekSound: sendTo('sound', ({ event }) => {
        assertEvent(event, 'seekRequested');
        return { type: 'seek', seconds: event.seconds };
      }),
      saveTracks: ({ context: { queue, savedTracks } }) => {
        if (queue.tracks !== savedTracks) {
          const { source, tracks } = queue;
          writeMusic(() => store.saveTracks({ source, tracks }));
        }
      },
      recordSavedTracks: assign(({ context }) => ({ savedTracks: context.queue.tracks })),
      savePlace: ({ context: { queue, seconds, heardSeconds, isPlayRecorded, heldByRun } }) => {
        const heardPart = { seconds, heardSeconds, isPlayRecorded };
        writeMusic(() => store.savePlace({ index: queue.index, ...heardPart, heldByRun }));
      },
      removeMusic: () => writeMusic(() => store.removeMusic()),
      showEmptyPlaylist: assign({ message: 'emptyPlaylist' }),
      showMatchMessage: assign(({ event }) => {
        assertEvent(event, 'matchFailed');
        return { message: event.message };
      }),
      showNothingPlays: assign({ message: 'nothingPlays' }),
      showFileMissing: assign(({ context }) => {
        const { track } = toCurrentTrack(context.queue);
        return { message: toFileMissingMessage(track) };
      }),
      forgetFile: ({ context }) => {
        const { file } = toCurrentTrack(context.queue);
        writeMusic(() => catalog.forgetFile(file));
      },
      restoreFile: ({ context }) => {
        const { file } = toCurrentTrack(context.queue);
        writeMusic(() => catalog.restoreFile(file));
      },
      showNoAccess: assign({ message: 'noAccess' }),
      closeMessage: assign({ message: null }),
      reset: assign(noMusic),
    },
  });
}
