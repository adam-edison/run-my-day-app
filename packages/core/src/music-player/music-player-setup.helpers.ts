import { assertEvent, assign, sendTo, setup } from 'xstate';

import {
  hasNextTrack,
  isQueueOver,
  toLibraryQueue,
  toPreviousIndex,
  withoutCurrentTrack,
} from '../music-queue/music-queue.helpers';
import { createMusicPlayerRequests, writeMusic } from './music-player-requests.helpers';
import type {
  MusicPlayerContext,
  MusicPlayerMachineTypes,
  MusicPlayerPorts,
} from './music-player.domain';

const SAVE_EVERY_SECONDS = 5;

export const noMusic: MusicPlayerContext = {
  queue: { source: { type: 'library' }, tracks: [], index: 0 },
  seconds: 0,
  hasPlayed: false,
  isRestored: false,
  heldByRun: null,
  savedTracks: null,
  request: null,
  message: null,
};

export function createMusicPlayerSetup(ports: MusicPlayerPorts) {
  const { store } = ports;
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

        const { source, tracks, index, seconds, heldByRun } = music;
        const queue = { source, tracks, index };
        return { queue, seconds, heldByRun, savedTracks: tracks, isRestored: true };
      }),
      recordLibraryTracks: assign(({ event }) => {
        assertEvent(event, 'tracksRequested');
        return { ...noMusic, queue: toLibraryQueue(event.tracks, event.index) };
      }),
      recordPlaylistTracks: assign(({ event }) => {
        assertEvent(event, 'queueReady');
        return { ...noMusic, queue: event.queue };
      }),
      recordRequest: assign(({ event }) => {
        assertEvent(event, 'playlistRequested');
        return { request: event.playlist, message: null };
      }),
      goToNext: assign(({ context: { queue } }) => ({
        queue: { ...queue, index: queue.index + 1 },
        seconds: 0,
      })),
      goToPrevious: assign(({ context: { queue, seconds } }) => ({
        queue: { ...queue, index: toPreviousIndex(queue, seconds) },
        seconds: 0,
      })),
      goToChosen: assign(({ context: { queue }, event }) => {
        assertEvent(event, 'trackChosen');
        return { queue: { ...queue, index: event.index }, seconds: 0 };
      }),
      dropTrack: assign(({ context }) => ({
        queue: withoutCurrentTrack(context.queue),
        seconds: 0,
      })),
      clearQueue: assign(({ context }) => ({ ...noMusic, message: context.message })),
      recordMove: assign(({ event }) => {
        assertEvent(event, ['soundMoved', 'seekRequested']);
        return { seconds: event.seconds };
      }),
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
      savePlace: ({ context: { queue, seconds, heldByRun } }) => {
        writeMusic(() => store.savePlace({ index: queue.index, seconds, heldByRun }));
      },
      removeMusic: () => writeMusic(() => store.removeMusic()),
      showEmptyPlaylist: assign({ message: 'emptyPlaylist' }),
      showMatchMessage: assign(({ event }) => {
        assertEvent(event, 'matchFailed');
        return { message: event.message };
      }),
      showNothingPlays: assign({ message: 'nothingPlays' }),
      showNoAccess: assign({ message: 'noAccess' }),
      closeMessage: assign({ message: null }),
      reset: assign(noMusic),
    },
  });
}
