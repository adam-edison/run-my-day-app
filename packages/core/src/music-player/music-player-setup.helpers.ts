import { assertEvent, assign, enqueueActions, sendTo, setup } from 'xstate';

import {
  hasNextTrack,
  isQueueOver,
  toCurrentTrack,
  toLibraryQueue,
  toPreviousIndex,
  toRepeatedQueue,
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
import type { MusicPlayerMachineTypes, MusicPlayerPorts } from './music-player.domain';
import { emptyMusic, noMusic, withOwnMusic, withOwnMusicOff } from './run-music-change.helpers';
import {
  createMusicSaves,
  readRunMusicChange,
  runMusicGuards,
  toRestoredMusic,
} from './run-music-setup.helpers';

const SAVE_EVERY_SECONDS = 5;

export function createMusicPlayerSetup(ports: MusicPlayerPorts) {
  const { catalog, store, trackPlays, random } = ports;
  return setup({
    types: {} as MusicPlayerMachineTypes,
    actors: createMusicPlayerRequests(ports),
    guards: {
      ...runMusicGuards,
      hasSavedTrack: ({ event }) => {
        assertEvent(event, 'musicRead');
        return event.music.some(music => music.layerKey === null && !isQueueOver(music));
      },
      hasNoPlaces: ({ event }) => {
        assertEvent(event, 'playlistRequested');
        return event.playlist.places.length === 0;
      },
      hasNext: ({ context: { layerKey, queue } }) =>
        hasNextTrack(queue) || (layerKey !== null && queue.tracks.length > 0),
      hasOther: ({ context: { layerKey, queue } }) =>
        hasNextTrack(queue) || (layerKey !== null && queue.tracks.length > 1),
      isKept: ({ context: { layerKey, hasPlayed, isRestored } }) =>
        layerKey !== null || hasPlayed || isRestored,
      hasNothingPlayed: ({ context }) => !context.hasPlayed && !hasNextTrack(context.queue),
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
      ...createMusicSaves(store),
      restoreMusic: assign(toRestoredMusic),
      keepRunMusic: assign(({ event }) => {
        assertEvent(event, 'runMusicChanged');
        return { nextRun: event.run };
      }),
      raiseKeptRunMusic: enqueueActions(({ context, enqueue }) => {
        if (context.nextRun !== null) {
          enqueue.raise({ type: 'runMusicChanged', run: context.nextRun });
        }
      }),
      followRunMusic: assign(input => readRunMusicChange(input).context),
      recordLibraryTracks: assign(({ context, event }) => {
        assertEvent(event, 'tracksRequested');
        return { ...withOwnMusic(context), queue: toLibraryQueue(event.tracks, event.index) };
      }),
      recordPlaylistTracks: assign(({ context, event }) => {
        assertEvent(event, 'queueReady');
        const { queue, message } = event;
        const music = context.request?.type === 'layer' ? emptyMusic : withOwnMusic(context);
        return { ...music, queue, message, request: null };
      }),
      recordRequest: assign(({ event }) => {
        assertEvent(event, 'playlistRequested');
        return { request: { type: 'own' as const, playlist: event.playlist }, message: null };
      }),
      goToNext: assign(({ context: { queue } }) => ({
        queue: hasNextTrack(queue)
          ? { ...queue, index: queue.index + 1 }
          : toRepeatedQueue(queue, random),
        ...nothingHeard,
      })),
      goToPrevious: assign(({ context: { queue, seconds } }) => ({
        queue: { ...queue, index: toPreviousIndex(queue, seconds) },
        ...nothingHeard,
      })),
      dropTrack: assign(({ context }) => {
        const queue = withoutCurrentTrack(context.queue);
        const isOver = isQueueOver(queue);
        return { queue: isOver ? toRepeatedQueue(queue, random) : queue, ...nothingHeard };
      }),
      clearQueue: assign(emptyMusic),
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
      recordPlaying: assign({ hasPlayed: true, isWanted: true, pausedBy: null }),
      holdForRun: assign(({ context: { run } }) => ({
        heldByRun: run?.phase === 'paused' ? (run.runIds.at(-1) ?? null) : null,
      })),
      releaseFromRun: assign({ heldByRun: null }),
      recordPlayWish: assign({ isWanted: true, pausedBy: null, heldByRun: null }),
      keepOwnMusicOff: assign(({ context }) => withOwnMusicOff(context)),
      recordPauseWish: assign({ isWanted: false, pausedBy: 'user', heldByRun: null }),
      pauseSound: sendTo('sound', { type: 'pause' }),
      resumeSound: sendTo('sound', { type: 'resume' }),
      seekSound: sendTo('sound', ({ event }) => {
        assertEvent(event, 'seekRequested');
        return { type: 'seek', seconds: event.seconds };
      }),
      recordVoice: assign(({ event }) => {
        assertEvent(event, 'voiceStarted');
        return { voice: event.music };
      }),
      forgetVoice: assign({ voice: null }),
      holdSound: enqueueActions(({ context, enqueue }) => {
        if (context.voice === 'pause') {
          enqueue.sendTo('sound', { type: 'hold' });
        }
      }),
      releaseSound: enqueueActions(({ context, event, enqueue }) => {
        assertEvent(event, 'voiceEnded');
        const { rewindSeconds } = event;

        if (context.voice === 'pause' || rewindSeconds > 0) {
          enqueue.sendTo('sound', { type: 'release', rewindSeconds });
        }
      }),
      releasePausedSound: enqueueActions(({ context, enqueue }) => {
        if (context.voice === 'pause') {
          enqueue.sendTo('sound', { type: 'release', rewindSeconds: 0 });
        }
      }),
      recordSavedTracks: assign(({ context }) => ({ savedTracks: context.queue.tracks })),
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
      showRunPlaying: assign({ message: 'runPlaying' }),
      closeMessage: assign({ message: null }),
      reset: assign(noMusic),
    },
  });
}
